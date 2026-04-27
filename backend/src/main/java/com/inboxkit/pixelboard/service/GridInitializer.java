package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.config.PixelBoardProperties;
import com.inboxkit.pixelboard.entity.Cell;
import com.inboxkit.pixelboard.repository.CellRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * Pre-seeds the cells table on first boot so the grid is always
 * width * height rows. Idempotent: only inserts when the table is empty.
 *
 * The deterministic id {@code y * width + x} makes lookups O(1) and
 * keeps row count predictable, which simplifies indexing & cache sizing.
 */
@Component
@Slf4j
public class GridInitializer {

    private final CellRepository cellRepository;
    private final PixelBoardProperties props;

    public GridInitializer(CellRepository cellRepository, PixelBoardProperties props) {
        this.cellRepository = cellRepository;
        this.props = props;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void initialize() {
        long existing = cellRepository.count();
        int width = props.grid().width();
        int height = props.grid().height();
        long expected = (long) width * height;

        if (existing >= expected) {
            log.info("Grid already initialised ({} cells, expected {}). Skipping.", existing, expected);
            return;
        }

        log.info("Initialising grid {}x{} ({} cells)...", width, height, expected);

        List<Cell> batch = new ArrayList<>(1024);
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                long id = (long) y * width + x;
                if (cellRepository.existsById(id)) {
                    continue;
                }
                // Leave @Version null so Spring Data's isNew() returns true and
                // Hibernate skips the SELECT-before-INSERT round trip. The
                // version is automatically initialised to 0 on first INSERT.
                batch.add(Cell.builder()
                        .id(id)
                        .x(x)
                        .y(y)
                        .build());

                if (batch.size() >= 1024) {
                    cellRepository.saveAll(batch);
                    batch.clear();
                }
            }
        }
        if (!batch.isEmpty()) {
            cellRepository.saveAll(batch);
        }

        log.info("Grid initialised.");
    }
}
