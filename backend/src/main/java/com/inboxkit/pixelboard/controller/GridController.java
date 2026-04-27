package com.inboxkit.pixelboard.controller;

import com.inboxkit.pixelboard.dto.CellDto;
import com.inboxkit.pixelboard.dto.ClaimRequest;
import com.inboxkit.pixelboard.dto.ClaimResponse;
import com.inboxkit.pixelboard.dto.GridSnapshot;
import com.inboxkit.pixelboard.dto.LeaderboardEntry;
import com.inboxkit.pixelboard.service.GridService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GridController {

    private final GridService gridService;

    @GetMapping("/grid")
    public ResponseEntity<GridSnapshot> getGrid() {
        return ResponseEntity.ok(gridService.getSnapshot());
    }

    @PostMapping("/cell/claim")
    public ResponseEntity<ClaimResponse> claim(@Valid @RequestBody ClaimRequest request) {
        CellDto updated = gridService.claim(request);
        return ResponseEntity.ok(ClaimResponse.ok(updated));
    }

    @GetMapping("/leaderboard")
    public ResponseEntity<List<LeaderboardEntry>> leaderboard(
            @RequestParam(name = "limit", defaultValue = "10") int limit
    ) {
        int safeLimit = Math.max(1, Math.min(limit, 100));
        return ResponseEntity.ok(gridService.getLeaderboard(safeLimit));
    }
}
