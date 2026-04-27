package com.inboxkit.pixelboard.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ClaimRequest(
        @NotBlank @Size(max = 36) String userId,
        @NotBlank @Size(max = 32) String userName,
        @NotBlank @Pattern(regexp = "^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{8})$",
                message = "color must be a hex like #RRGGBB or #RRGGBBAA") String userColor,
        @Min(0) int x,
        @Min(0) int y
) {}
