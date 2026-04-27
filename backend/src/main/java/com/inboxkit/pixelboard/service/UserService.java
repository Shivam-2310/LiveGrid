package com.inboxkit.pixelboard.service;

import com.inboxkit.pixelboard.dto.UserDto;
import com.inboxkit.pixelboard.dto.UserRegistrationRequest;
import com.inboxkit.pixelboard.entity.User;
import com.inboxkit.pixelboard.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;

    @Transactional
    public UserDto register(UserRegistrationRequest req) {
        User user = User.create(req.name().trim(), req.color());
        User saved = userRepository.save(user);
        return UserDto.from(saved);
    }
}
