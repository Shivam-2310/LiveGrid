package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.config.PixelBoardProperties;
import com.inboxkit.pixelboard.dto.CellDto;
import com.inboxkit.pixelboard.dto.ClaimRequest;
import com.inboxkit.pixelboard.dto.GridSnapshot;
import com.inboxkit.pixelboard.dto.LeaderboardEntry;
import com.inboxkit.pixelboard.entity.Cell;
import com.inboxkit.pixelboard.exception.CellConflictException;
import com.inboxkit.pixelboard.exception.OutOfBoundsException;
import com.inboxkit.pixelboard.repository.CellRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Domain service for the shared grid.
 *
 * Concurrency model:
 *   - {@link Cell} carries a JPA {@code @Version}.
 *   - Two users racing the same cell will both load it with the same version,
 *     mutate it, and try to flush. Hibernate issues
 *     {@code UPDATE ... WHERE id = ? AND version = ?}. Exactly one row is
 *     affected; the loser sees {@link OptimisticLockingFailureException}
 *     which we translate to {@link CellConflictException} -> HTTP 409.
 *
 * Why not pessimistic SELECT FOR UPDATE?
 *   - Optimistic is faster on the hot path: claims are short-lived, and
 *     contention on any single cell is rare in a grid this size.
 *   - It also avoids long-held row locks across HTTP boundaries.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class GridService {

    private final CellRepository cellRepository;
    private final ClaimExecutor claimExecutor;
    private final BroadcastService broadcastService;
    private final CooldownService cooldownService;
    private final PixelBoardProperties props;

    @Transactional(readOnly = true)
    public GridSnapshot getSnapshot() {
        List<CellDto> cells = cellRepository.findAllOrdered().stream()
                .map(CellDto::from)
                .toList();
        return new GridSnapshot(props.grid().width(), props.grid().height(), cells);
    }

    @Transactional(readOnly = true)
    public List<LeaderboardEntry> getLeaderboard(int limit) {
        List<LeaderboardEntry> all = cellRepository.leaderboard();
        return all.size() > limit ? all.subList(0, limit) : all;
    }

    /**
     * Claim a single cell.
     *
     * Order of operations is intentional:
     *   1. Bounds check  - cheap, fail fast on obviously bad input.
     *   2. Cooldown      - in-memory, microsecond-level, short-circuits flooders
     *                       before they touch the DB.
     *   3. DB transaction (delegated to {@link ClaimExecutor}) - the only place
     *      we acquire a connection.
     *   4. Broadcast     - only after the transaction has committed, so
     *                       subscribers never observe a phantom write.
     */
    public CellDto claim(ClaimRequest req) {
        validateBounds(req.x(), req.y());
        cooldownService.checkAndStamp(req.userId());

        long cellId = toCellId(req.x(), req.y());

        CellDto updated;
        try {
            updated = claimExecutor.execute(cellId, req);
        } catch (OptimisticLockingFailureException e) {
            // Catches both org.springframework.dao.OptimisticLockingFailureException
            // and its Hibernate-specific subclass ObjectOptimisticLockingFailureException.
            log.debug("Optimistic lock conflict on cell ({}, {}) for user {}",
                    req.x(), req.y(), req.userId());
            throw new CellConflictException(
                    "Cell (" + req.x() + ", " + req.y() + ") was claimed by someone else. Try again.");
        }

        broadcastService.broadcastCellUpdate(updated);
        return updated;
    }

    private void validateBounds(int x, int y) {
        int w = props.grid().width();
        int h = props.grid().height();
        if (x < 0 || y < 0 || x >= w || y >= h) {
            throw new OutOfBoundsException(
                    "Coordinate (" + x + ", " + y + ") is outside grid " + w + "x" + h);
        }
    }

    private long toCellId(int x, int y) {
        return (long) y * props.grid().width() + x;
    }
}
