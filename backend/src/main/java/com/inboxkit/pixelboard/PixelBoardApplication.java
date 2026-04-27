package com.inboxkit.pixelboard;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

@SpringBootApplication
@EnableAsync
public class PixelBoardApplication {

    public static void main(String[] args) {
        SpringApplication.run(PixelBoardApplication.class, args);
    }
}
