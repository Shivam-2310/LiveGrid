package com.inboxkit.pixelboard.dto;

import com.inboxkit.pixelboard.entity.Cell;

import java.time.Instant;

public record CellDto(
        int x,
        int y,
        String ownerId,
        String ownerName,
        String ownerColor,
        Instant updatedAt,
        long version
) {
    public static CellDto from(Cell c) {
        return new CellDto(
                c.getX(),
                c.getY(),
                c.getOwnerId(),
                c.getOwnerName(),
                c.getOwnerColor(),
                c.getUpdatedAt(),
                c.getVersion() == null ? 0L : c.getVersion()
        );
    }
}
