package com.inboxkit.pixelboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

import java.time.Instant;

/**
 * A single cell on the shared grid.
 *
 * Identified by its (x, y) coordinates which are encoded into a deterministic
 * primary key {@code y * width + x}. This lets us:
 *   - pre-seed the grid in O(width * height)
 *   - look up by coordinate without an extra index roundtrip
 *   - keep the row count small and predictable
 *
 * Concurrency is handled via JPA optimistic locking ({@link Version}). When
 * two users race to claim the same cell, only one transaction commits; the
 * loser receives an {@link org.springframework.orm.ObjectOptimisticLockingFailureException}
 * which is translated into a 409 by the global exception handler.
 */
@Entity
@Table(
        name = "cells",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_cells_xy", columnNames = {"x", "y"})
        },
        indexes = {
                @Index(name = "idx_cells_owner", columnList = "owner_id"),
                @Index(name = "idx_cells_xy", columnList = "x,y")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class Cell {

    @Id
    @Column(name = "id", nullable = false, updatable = false)
    private Long id;

    @Column(name = "x", nullable = false, updatable = false)
    private int x;

    @Column(name = "y", nullable = false, updatable = false)
    private int y;

    /** Denormalised owner id (FK-like, but kept loose for speed). Null if unclaimed. */
    @Column(name = "owner_id", length = 36)
    private String ownerId;

    @Column(name = "owner_name", length = 32)
    private String ownerName;

    @Column(name = "owner_color", length = 9)
    private String ownerColor;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    public boolean isClaimed() {
        return ownerId != null;
    }
}
