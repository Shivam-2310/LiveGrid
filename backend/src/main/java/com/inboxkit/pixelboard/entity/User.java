package com.inboxkit.pixelboard.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "users",
        indexes = {
                @Index(name = "idx_users_name", columnList = "name")
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@ToString
public class User {

    /** Client-generated UUID. We never trust the user but the id itself is opaque. */
    @Id
    @Column(name = "id", nullable = false, updatable = false, length = 36)
    private String id;

    @Column(name = "name", nullable = false, length = 32)
    private String name;

    /** Hex color including the leading '#', e.g. "#3B82F6". */
    @Column(name = "color", nullable = false, length = 9)
    private String color;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "last_claim_at")
    private Instant lastClaimAt;

    public static User create(String name, String color) {
        return User.builder()
                .id(UUID.randomUUID().toString())
                .name(name)
                .color(color)
                .createdAt(Instant.now())
                .build();
    }
}
