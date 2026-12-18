package br.com.clinica.config;

import br.com.clinica.security.BearerTokenFilter;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

  @Value("${clinica.security.cors-allowed-origins:http://localhost:3000}")
  private String allowedOrigins;

  @Bean
  public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder(10);
  }

  @Bean
  public SecurityFilterChain securityFilterChain(HttpSecurity http, BearerTokenFilter tokenFilter)
      throws Exception {
    return http
        .csrf(csrf -> csrf.disable())
        .cors(cors -> cors.configurationSource(corsConfigurationSource()))
        .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(auth -> auth
            .requestMatchers("/api/health", "/api/auth/status", "/api/auth/login", "/api/auth/bootstrap-admin", "/ws/**")
            .permitAll()
            .requestMatchers("/api/usuarios/**", "/api/auditoria/**")
            .hasRole("ADMINISTRADOR")
            .requestMatchers(HttpMethod.GET, "/api/triagens/**")
            .hasAnyRole("ADMINISTRADOR", "MEDICO", "ENFERMEIRO")
            .requestMatchers(HttpMethod.PUT, "/api/triagens/**")
            .hasAnyRole("ADMINISTRADOR", "ENFERMEIRO")
            .requestMatchers("/api/atendimentos/**", "/api/receitas/**", "/api/atestados/**")
            .hasAnyRole("ADMINISTRADOR", "MEDICO")
            .requestMatchers(HttpMethod.POST, "/api/medicos/**", "/api/enfermeiros/**")
            .hasRole("ADMINISTRADOR")
            .requestMatchers(HttpMethod.PUT, "/api/medicos/**", "/api/enfermeiros/**")
            .hasRole("ADMINISTRADOR")
            .requestMatchers(HttpMethod.DELETE, "/api/medicos/**", "/api/enfermeiros/**")
            .hasRole("ADMINISTRADOR")
            .anyRequest()
            .authenticated())
        .addFilterBefore(tokenFilter, UsernamePasswordAuthenticationFilter.class)
        .build();
  }

  @Bean
  public CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    List<String> origins = Arrays.stream(allowedOrigins.split(","))
        .map(String::trim)
        .filter(s -> !s.isEmpty())
        .toList();
    config.setAllowedOrigins(origins);
    config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
    config.setAllowedHeaders(List.of("Authorization", "Content-Type"));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/api/**", config);
    return source;
  }
}
