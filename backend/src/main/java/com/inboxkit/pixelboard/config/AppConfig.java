package com.inboxkit.pixelboard.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(PixelBoardProperties.class)
public class AppConfig {
}
