package br.com.clinica.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class TokenService {

  private static final long TTL_SECONDS = 12L * 60L * 60L;
  private final byte[] secretKeyBytes;
  private final ObjectMapper objectMapper;

  public TokenService(
      @Value("${clinica.security.session-secret:}") String configuredSecret,
      ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
    if (configuredSecret != null && !configuredSecret.isBlank()) {
      this.secretKeyBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
    } else {
      byte[] random = new byte[48];
      new SecureRandom().nextBytes(random);
      this.secretKeyBytes = random;
    }
  }

  public String signToken(AuthPrincipal principal) {
    try {
      long exp = Instant.now().getEpochSecond() + TTL_SECONDS;
      Map<String, Object> payload = Map.of(
          "sub", principal.userId(),
          "nomeUsuario", principal.nomeUsuario(),
          "nomeCompleto", principal.nomeCompleto(),
          "perfil", principal.perfil(),
          "exp", exp
      );
      String encodedPayload = Base64.getUrlEncoder()
          .withoutPadding()
          .encodeToString(objectMapper.writeValueAsBytes(payload));
      String signature = signHmac(encodedPayload);
      return encodedPayload + "." + signature;
    } catch (Exception ex) {
      throw new IllegalStateException("Falha ao assinar token de sessão", ex);
    }
  }

  public AuthPrincipal verifyToken(String token) {
    try {
      if (token == null || token.isBlank()) {
        return null;
      }
      String[] parts = token.split("\\.");
      if (parts.length != 2) {
        return null;
      }
      String expectedSig = signHmac(parts[0]);
      if (!MessageDigest.isEqual(
          parts[1].getBytes(StandardCharsets.UTF_8),
          expectedSig.getBytes(StandardCharsets.UTF_8))) {
        return null;
      }
      byte[] decoded = Base64.getUrlDecoder().decode(parts[0]);
      @SuppressWarnings("unchecked")
      Map<String, Object> payload = objectMapper.readValue(decoded, Map.class);
      long exp = ((Number) payload.get("exp")).longValue();
      if (Instant.now().getEpochSecond() >= exp) {
        return null;
      }
      return new AuthPrincipal(
          ((Number) payload.get("sub")).longValue(),
          String.valueOf(payload.get("nomeUsuario")),
          String.valueOf(payload.get("nomeCompleto")),
          String.valueOf(payload.get("perfil"))
      );
    } catch (Exception ex) {
      return null;
    }
  }

  private String signHmac(String data) throws Exception {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secretKeyBytes, "HmacSHA256"));
    byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
  }
}
