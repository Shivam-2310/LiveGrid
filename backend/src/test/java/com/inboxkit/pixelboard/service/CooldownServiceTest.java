package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.config.PixelBoardProperties;
import com.inboxkit.pixelboard.exception.CooldownException;
import org.junit.jupiter.api.Test;

import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class CooldownServiceTest {

    private CooldownService withCooldown(long ms) {
        PixelBoardProperties props = new PixelBoardProperties(
                new PixelBoardProperties.Grid(10, 10),
                new PixelBoardProperties.Claim(ms),
                new PixelBoardProperties.Cors("http://localhost:5173")
        );
        return new CooldownService(props);
    }

    @Test
    void allows_first_claim() {
        CooldownService svc = withCooldown(500);
        svc.checkAndStamp("user-1");
    }

    @Test
    void blocks_rapid_repeat() {
        CooldownService svc = withCooldown(1_000);
        svc.checkAndStamp("user-1");
        assertThatThrownBy(() -> svc.checkAndStamp("user-1"))
                .isInstanceOf(CooldownException.class);
    }

    @Test
    void allows_after_cooldown_elapsed() throws Exception {
        CooldownService svc = withCooldown(50);
        svc.checkAndStamp("user-1");
        Thread.sleep(80);
        svc.checkAndStamp("user-1");
    }

    @Test
    void disabled_when_cooldown_zero() {
        CooldownService svc = withCooldown(0);
        for (int i = 0; i < 100; i++) {
            svc.checkAndStamp("user-1");
        }
    }

    /**
     * Two concurrent calls for the same user with non-zero cooldown:
     * one must succeed, exactly one must fail. This guards against a
     * read-modify-write race in the underlying implementation.
     */
    @Test
    void concurrent_calls_for_same_user_resolve_to_one_winner() throws Exception {
        CooldownService svc = withCooldown(2_000);
        ExecutorService pool = Executors.newFixedThreadPool(8);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger ok = new AtomicInteger();
        AtomicInteger blocked = new AtomicInteger();

        for (int i = 0; i < 8; i++) {
            pool.submit(() -> {
                try {
                    start.await();
                    svc.checkAndStamp("hot-user");
                    ok.incrementAndGet();
                } catch (CooldownException e) {
                    blocked.incrementAndGet();
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            });
        }

        start.countDown();
        pool.shutdown();
        assertThat(pool.awaitTermination(5, TimeUnit.SECONDS)).isTrue();
        assertThat(ok.get()).isEqualTo(1);
        assertThat(blocked.get()).isEqualTo(7);
    }
}
