package com.inboxkit.pixelboard.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Strongly-typed configuration for grid sizing, cooldown and CORS.
 * Bound from {@code pixelboard.*} keys in application.yml.
 */
@ConfigurationProperties(prefix = "pixelboard")
public record PixelBoardProperties(
        Grid grid,
        Claim claim,
        Cors cors
) {
    public record Grid(int width, int height) {}
    public record Claim(long cooldownMs) {}
    public record Cors(String allowedOrigins) {}
}
