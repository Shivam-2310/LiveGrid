package com.inboxkit.pixelboard.dto;

public record LeaderboardEntry(
        String userId,
        String userName,
        String userColor,
        long ownedCells
) {}
