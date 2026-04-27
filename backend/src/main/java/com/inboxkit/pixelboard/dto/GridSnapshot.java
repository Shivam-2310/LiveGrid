package com.inboxkit.pixelboard.dto;

import java.util.List;

/**
 * Snapshot of the full grid. Returned by GET /api/grid and used by clients
 * to bootstrap their local state before subscribing to live updates.
 */
public record GridSnapshot(
        int width,
        int height,
        List<CellDto> cells
) {}
