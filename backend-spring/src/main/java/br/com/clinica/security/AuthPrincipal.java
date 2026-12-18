package br.com.clinica.security;

public record AuthPrincipal(
    Long userId,
    String nomeUsuario,
    String nomeCompleto,
    String perfil
) {}
