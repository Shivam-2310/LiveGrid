package com.inboxkit.pixelboard.repository;

import com.inboxkit.pixelboard.dto.LeaderboardEntry;
import com.inboxkit.pixelboard.entity.Cell;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CellRepository extends JpaRepository<Cell, Long> {

    @Query("SELECT c FROM Cell c ORDER BY c.id ASC")
    List<Cell> findAllOrdered();

    @Query("""
           SELECT new com.inboxkit.pixelboard.dto.LeaderboardEntry(
                  c.ownerId, c.ownerName, c.ownerColor, COUNT(c))
           FROM   Cell c
           WHERE  c.ownerId IS NOT NULL
           GROUP  BY c.ownerId, c.ownerName, c.ownerColor
           ORDER  BY COUNT(c) DESC
           """)
    List<LeaderboardEntry> leaderboard();

    @Query("SELECT COUNT(c) FROM Cell c WHERE c.ownerId = :ownerId")
    long countByOwnerId(@Param("ownerId") String ownerId);
}
