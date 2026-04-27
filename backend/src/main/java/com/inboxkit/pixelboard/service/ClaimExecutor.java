package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.dto.CellDto;
import com.inboxkit.pixelboard.dto.ClaimRequest;
import com.inboxkit.pixelboard.entity.Cell;
import com.inboxkit.pixelboard.exception.ResourceNotFoundException;
import com.inboxkit.pixelboard.repository.CellRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * The single transactional boundary for a claim.
 *
 * Lives in its own bean so the {@code @Transactional} proxy is honoured
 * when called from {@link GridService} (Spring AOP doesn't intercept
 * self-invocations on the same bean instance).
 *
 * {@code saveAndFlush} forces Hibernate to issue the
 * {@code UPDATE ... WHERE id = ? AND version = ?} immediately, so any
 * optimistic-lock failure surfaces here (and is rethrown) rather than
 * silently at commit time.
 */
@Component
@RequiredArgsConstructor
public class ClaimExecutor {

    private final CellRepository cellRepository;

    @Transactional
    public CellDto execute(long cellId, ClaimRequest req) {
        Cell cell = cellRepository.findById(cellId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Cell (" + req.x() + ", " + req.y() + ") not found"));

        // Idempotent re-claim of your own cell.
        if (req.userId().equals(cell.getOwnerId())) {
            return CellDto.from(cell);
        }

        cell.setOwnerId(req.userId());
        cell.setOwnerName(req.userName());
        cell.setOwnerColor(req.userColor());
        cell.setUpdatedAt(Instant.now());

        Cell saved = cellRepository.saveAndFlush(cell);
        return CellDto.from(saved);
    }
}
