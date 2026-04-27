package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.dto.CellDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Thin wrapper around {@link SimpMessagingTemplate} so the rest of the codebase
 * doesn't depend directly on Spring's messaging types. Makes services trivially
 * unit-testable by mocking this single collaborator.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class BroadcastService {

    public static final String TOPIC_CELL_UPDATES = "/topic/cell-updates";
    public static final String TOPIC_GRID = "/topic/grid";

    private final SimpMessagingTemplate messagingTemplate;

    public void broadcastCellUpdate(CellDto cell) {
        messagingTemplate.convertAndSend(TOPIC_CELL_UPDATES, cell);
        if (log.isDebugEnabled()) {
            log.debug("Broadcast cell update ({}, {}) -> {}", cell.x(), cell.y(), cell.ownerName());
        }
    }
}
