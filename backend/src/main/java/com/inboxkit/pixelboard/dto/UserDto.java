package com.inboxkit.pixelboard.dto;

import com.inboxkit.pixelboard.entity.User;

public record UserDto(
        String id,
        String name,
        String color
) {
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getName(), u.getColor());
    }
}
