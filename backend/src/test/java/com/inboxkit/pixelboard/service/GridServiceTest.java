package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.dto.CellDto;
import com.inboxkit.pixelboard.dto.ClaimRequest;
import com.inboxkit.pixelboard.dto.GridSnapshot;
import com.inboxkit.pixelboard.exception.CellConflictException;
import com.inboxkit.pixelboard.exception.CooldownException;
import com.inboxkit.pixelboard.exception.OutOfBoundsException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.SpyBean;
import org.springframework.test.context.ActiveProfiles;

import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Integration tests against an embedded H2 (test profile).
 *
 * Covers:
 *   - Happy-path claim
 *   - Bounds validation
 *   - Idempotent re-claim by the same owner
 *   - Optimistic-locking conflict resolution under concurrent claims
 */
@SpringBootTest
@ActiveProfiles("test")
class GridServiceTest {

    @Autowired
    private GridService gridService;

    @SpyBean
    private BroadcastService broadcastService;

    @BeforeEach
    void setUp() {
        // Quietly absorb broadcasts; we only assert call counts in some tests.
        org.mockito.Mockito.reset(broadcastService);
        org.mockito.Mockito.doNothing().when(broadcastService).broadcastCellUpdate(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void getSnapshot_returns_initialised_grid() {
        GridSnapshot snap = gridService.getSnapshot();
        assertThat(snap.width()).isEqualTo(10);
        assertThat(snap.height()).isEqualTo(10);
        assertThat(snap.cells()).hasSize(100);
        assertThat(snap.cells()).allMatch(c -> c.ownerId() == null);
    }

    @Test
    void claim_updates_cell_and_broadcasts() {
        ClaimRequest req = new ClaimRequest(uid(), "alice", "#3B82F6", 1, 2);

        CellDto result = gridService.claim(req);

        assertThat(result.ownerId()).isEqualTo(req.userId());
        assertThat(result.ownerName()).isEqualTo("alice");
        assertThat(result.ownerColor()).isEqualTo("#3B82F6");
        assertThat(result.x()).isEqualTo(1);
        assertThat(result.y()).isEqualTo(2);
        org.mockito.Mockito.verify(broadcastService).broadcastCellUpdate(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void claim_rejects_out_of_bounds() {
        ClaimRequest tooFar = new ClaimRequest(uid(), "alice", "#3B82F6", 99, 99);
        assertThatThrownBy(() -> gridService.claim(tooFar))
                .isInstanceOf(OutOfBoundsException.class);
    }

    @Test
    void claim_idempotent_for_same_owner() {
        String userId = uid();
        ClaimRequest req = new ClaimRequest(userId, "alice", "#3B82F6", 5, 5);

        CellDto first = gridService.claim(req);
        CellDto second = gridService.claim(req);

        assertThat(second.ownerId()).isEqualTo(userId);
        assertThat(second.version()).isEqualTo(first.version()); // no version bump
    }

    @Test
    void competing_claim_overwrites_when_no_concurrency() {
        ClaimRequest a = new ClaimRequest(uid(), "alice", "#FF0000", 7, 7);
        ClaimRequest b = new ClaimRequest(uid(), "bob",   "#00FF00", 7, 7);

        gridService.claim(a);
        CellDto after = gridService.claim(b);

        assertThat(after.ownerName()).isEqualTo("bob");
    }

    /**
     * The core concurrency guarantee: when N threads race the same cell,
     * the optimistic-lock layer must surface conflicts rather than silently
     * losing updates. We assert:
     *   - no unexpected exception type leaked,
     *   - every request was accounted for as either success or conflict,
     *   - at least one succeeded (forward progress),
     *   - at least one conflict was observed (locking actually engaged).
     *
     * (We can't strictly require successes == 1 because under MVCC, threads
     *  whose read happened AFTER another's commit will legitimately see the
     *  newer version and succeed in sequence. Both outcomes are correct.)
     */
    @Test
    void concurrent_claims_on_same_cell_surface_conflicts() throws Exception {
        final int threads = 32;
        final int x = 3;
        final int y = 4;

        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger();
        AtomicInteger conflicts = new AtomicInteger();
        AtomicInteger other = new AtomicInteger();

        for (int i = 0; i < threads; i++) {
            final String userId = uid();
            final String name = "user-" + i;
            pool.submit(() -> {
                try {
                    start.await();
                    gridService.claim(new ClaimRequest(userId, name, "#123456", x, y));
                    successes.incrementAndGet();
                } catch (CellConflictException e) {
                    conflicts.incrementAndGet();
                } catch (Exception e) {
                    other.incrementAndGet();
                }
            });
        }

        start.countDown();
        pool.shutdown();
        boolean done = pool.awaitTermination(15, TimeUnit.SECONDS);

        assertThat(done).isTrue();
        assertThat(other.get()).isZero();
        assertThat(successes.get() + conflicts.get()).isEqualTo(threads);
        assertThat(successes.get()).isGreaterThanOrEqualTo(1);
        assertThat(conflicts.get()).isGreaterThanOrEqualTo(1);
    }

    /**
     * Cooldown is disabled in the {@code test} profile (cooldown-ms: 0),
     * so this test verifies the no-op path explicitly. Cooldown is exercised
     * directly in {@link CooldownServiceTest}.
     */
    @Test
    void cooldown_is_disabled_in_test_profile() {
        String userId = uid();
        for (int i = 0; i < 5; i++) {
            assertThat(gridService.claim(new ClaimRequest(userId, "spammer", "#000000", i, 0)))
                    .isNotNull();
        }
    }

    @SuppressWarnings("unused")
    private void unusedReferenceToCooldownException() {
        // Prevent IDE auto-removal of import when behaviour is profile-gated.
        new CooldownException(1);
    }

    private static String uid() {
        return UUID.randomUUID().toString();
    }
}
