package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Usuario;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.UsuarioRepository;
import br.com.clinica.security.AuthPrincipal;
import br.com.clinica.security.TokenService;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import java.time.Instant;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AuthController {

  private final UsuarioRepository usuarioRepository;
  private final PasswordEncoder passwordEncoder;
  private final TokenService tokenService;
  private final AuditService auditService;
  private final String envAdminPasscode;

  public AuthController(
      UsuarioRepository usuarioRepository,
      PasswordEncoder passwordEncoder,
      TokenService tokenService,
      AuditService auditService,
      @Value("${clinica.security.admin-passcode:}") String envAdminPasscode) {
    this.usuarioRepository = usuarioRepository;
    this.passwordEncoder = passwordEncoder;
    this.tokenService = tokenService;
    this.auditService = auditService;
    this.envAdminPasscode = envAdminPasscode;
  }

  @GetMapping("/health")
  public Map<String, Object> health() {
    return Map.of("ok", true, "database", "sqlite-wal");
  }

  @GetMapping("/auth/status")
  public Map<String, Object> status() {
    boolean envConfigured = envAdminPasscode != null && !envAdminPasscode.isBlank();
    long admins = usuarioRepository.countByPerfilAndAtivoTrue("Administrador");
    return Map.of(
        "needsBootstrap", !envConfigured && admins == 0,
        "envAdminConfigured", envConfigured
    );
  }

  @PostMapping("/auth/bootstrap-admin")
  @Transactional
  public ResponseEntity<Map<String, Object>> bootstrapAdmin(@RequestBody Map<String, Object> body) {
    if (envAdminPasscode != null && !envAdminPasscode.isBlank()) {
      throw new ApiException(HttpStatus.FORBIDDEN, "BOOTSTRAP_LOCKED", "Administrador configurado via variável de ambiente.");
    }
    if (usuarioRepository.countByPerfil("Administrador") > 0) {
      throw new ApiException(HttpStatus.CONFLICT, "BOOTSTRAP_LOCKED", "O administrador inicial já foi configurado.");
    }

    String login = ClinicValidation.safe((String) body.get("nomeUsuario"));
    String nome = ClinicValidation.safe((String) body.get("nomeCompleto"));
    String senha = body.get("senha") == null ? "" : String.valueOf(body.get("senha"));
    String confirmar = body.get("confirmarSenha") == null ? "" : String.valueOf(body.get("confirmarSenha"));

    if (login.length() < 3) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe um usuário com pelo menos 3 caracteres.");
    }
    if (nome.length() < 3) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe o nome completo do administrador.");
    }
    if (senha.length() < 6) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "A senha deve ter no mínimo 6 caracteres.");
    }
    if (!senha.equals(confirmar)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "A confirmação da senha não confere.");
    }

    Usuario admin = new Usuario();
    admin.setNomeUsuario(login);
    admin.setNomeCompleto(nome);
    admin.setSenhaHash(passwordEncoder.encode(senha));
    admin.setPerfil("Administrador");
    admin.setAtivo(true);
    admin.setAtualizadoEm(Instant.now().toString());
    Usuario saved = usuarioRepository.save(admin);

    auditService.record(saved.getId(), saved.getNomeUsuario(), "CREATE", "usuarios", saved.getId(),
        "Configuração inicial do administrador do sistema");

    String token = tokenService.signToken(
        new AuthPrincipal(saved.getId(), saved.getNomeUsuario(), saved.getNomeCompleto(), saved.getPerfil()));

    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
        "token", token,
        "user", ClinicDto.usuario(saved)
    ));
  }

  @PostMapping("/auth/login")
  public Map<String, Object> login(@RequestBody Map<String, Object> body) {
    String login = ClinicValidation.safe((String) body.get("nomeUsuario"));
    String senha = body.get("senha") == null ? "" : String.valueOf(body.get("senha"));

    if (login.isEmpty() || senha.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe usuário e senha.");
    }

    Usuario usuario = usuarioRepository.findByNomeUsuarioIgnoreCase(login).orElse(null);
    if (usuario == null || !usuario.isAtivo() || !passwordEncoder.matches(senha, usuario.getSenhaHash())) {
      auditService.record(usuario != null ? usuario.getId() : null, login, "LOGIN_FAIL", "usuarios",
          usuario != null ? usuario.getId() : null, "Tentativa de autenticação recusada");
      throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Usuário ou senha inválidos.");
    }

    String token = tokenService.signToken(
        new AuthPrincipal(usuario.getId(), usuario.getNomeUsuario(), usuario.getNomeCompleto(), usuario.getPerfil()));

    auditService.record(usuario.getId(), usuario.getNomeUsuario(), "LOGIN", "usuarios", usuario.getId(),
        "Login efetuado com perfil " + usuario.getPerfil());

    return Map.of(
        "token", token,
        "user", ClinicDto.usuario(usuario)
    );
  }

  @GetMapping("/auth/me")
  public Map<String, Object> me(@AuthenticationPrincipal AuthPrincipal principal) {
    if (principal == null) {
      throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Sessão inválida.");
    }
    Usuario usuario = usuarioRepository.findById(principal.userId())
        .filter(Usuario::isAtivo)
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Usuário inativo ou removido."));
    return Map.of("user", ClinicDto.usuario(usuario));
  }
}
