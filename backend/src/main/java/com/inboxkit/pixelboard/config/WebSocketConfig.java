package com.inboxkit.pixelboard.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * STOMP-over-WebSocket configuration with SockJS fallback.
 *
 * Topics:
 *   /topic/grid          -> initial / bulk grid events (rare)
 *   /topic/cell-updates  -> per-cell delta updates (hot path)
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final PixelBoardProperties props;

    public WebSocketConfig(PixelBoardProperties props) {
        this.props = props;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // In-memory broker is fine for a single node.
        // For horizontal scaling, swap in an external broker (RabbitMQ/ActiveMQ)
        // or front-load with Redis pub/sub on top of /topic/* (see README).
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = props.cors().allowedOrigins().split("\\s*,\\s*");

        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns(origins)
                .withSockJS();
    }
}
