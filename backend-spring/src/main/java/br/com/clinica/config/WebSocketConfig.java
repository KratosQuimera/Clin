package br.com.clinica.config;

import br.com.clinica.service.AgendaBroadcastService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

  private final AgendaBroadcastService broadcastService;
  private final String allowedOrigins;

  public WebSocketConfig(
      AgendaBroadcastService broadcastService,
      @Value("${clinica.security.cors-allowed-origins:http://localhost:3000}") String allowedOrigins) {
    this.broadcastService = broadcastService;
    this.allowedOrigins = allowedOrigins;
  }

  @Override
  public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
    registry.addHandler(broadcastService, "/ws/agenda")
        .setAllowedOrigins(allowedOrigins.split(","));
  }
}
