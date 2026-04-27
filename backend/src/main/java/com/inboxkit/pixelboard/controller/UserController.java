package com.inboxkit.pixelboard.controller;

import com.inboxkit.pixelboard.dto.UserDto;
import com.inboxkit.pixelboard.dto.UserRegistrationRequest;
import com.inboxkit.pixelboard.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping
    public ResponseEntity<UserDto> register(@Valid @RequestBody UserRegistrationRequest req) {
        return ResponseEntity.ok(userService.register(req));
    }
}
