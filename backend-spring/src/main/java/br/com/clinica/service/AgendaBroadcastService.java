package br.com.clinica.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Service;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Service
public class AgendaBroadcastService extends TextWebSocketHandler {

  private final Set<WebSocketSession> sessions = ConcurrentHashMap.newKeySet();
  private final ObjectMapper objectMapper;

  public AgendaBroadcastService(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  @Override
  public void afterConnectionEstablished(WebSocketSession session) {
    sessions.add(session);
  }

  @Override
  public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
    sessions.remove(session);
  }

  @Override
  public void handleTransportError(WebSocketSession session, Throwable exception) {
    sessions.remove(session);
  }

  public void broadcast(String action, Long appointmentId, String actorName) {
    try {
      String payload = objectMapper.writeValueAsString(Map.of(
          "type", "agenda:changed",
          "action", action,
          "appointmentId", appointmentId,
          "actorName", actorName,
          "timestamp", Instant.now().toString()
      ));
      TextMessage message = new TextMessage(payload);
      for (WebSocketSession session : sessions) {
        if (session.isOpen()) {
          synchronized (session) {
            session.sendMessage(message);
          }
        }
      }
    } catch (IOException ignored) {
      // Sessão desconectada durante transmissão simultânea
    }
  }
}
