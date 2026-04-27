package com.inboxkit.pixelboard.dto;

public record ClaimResponse(
        boolean success,
        String message,
        CellDto cell
) {
    public static ClaimResponse ok(CellDto cell) {
        return new ClaimResponse(true, "Cell claimed", cell);
    }
}
