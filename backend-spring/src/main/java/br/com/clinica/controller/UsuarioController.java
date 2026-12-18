package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.AuditLogLgpd;
import br.com.clinica.entity.Usuario;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AuditLogRepository;
import br.com.clinica.repository.UsuarioRepository;
import br.com.clinica.security.AuthPrincipal;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class UsuarioController {

  private final UsuarioRepository usuarioRepository;
  private final AuditLogRepository auditLogRepository;
  private final PasswordEncoder passwordEncoder;
  private final AuditService auditService;

  public UsuarioController(
      UsuarioRepository usuarioRepository,
      AuditLogRepository auditLogRepository,
      PasswordEncoder passwordEncoder,
      AuditService auditService) {
    this.usuarioRepository = usuarioRepository;
    this.auditLogRepository = auditLogRepository;
    this.passwordEncoder = passwordEncoder;
    this.auditService = auditService;
  }

  @GetMapping("/usuarios")
  public Map<String, Object> list(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String perfil,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "20") int pageSize) {
    String term = ClinicValidation.safe(q).toLowerCase(Locale.ROOT);
    String perfilFilter = ClinicValidation.safe(perfil);

    List<Usuario> filtered = usuarioRepository.findAll(Sort.by("nomeCompleto").ascending()).stream()
        .filter(u -> term.isEmpty()
            || u.getNomeCompleto().toLowerCase(Locale.ROOT).contains(term)
            || u.getNomeUsuario().toLowerCase(Locale.ROOT).contains(term))
        .filter(u -> perfilFilter.isEmpty() || u.getPerfil().equals(perfilFilter))
        .toList();

    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    int from = Math.min((safePage - 1) * safeSize, filtered.size());
    int to = Math.min(from + safeSize, filtered.size());

    return Map.of(
        "items", filtered.subList(from, to).stream().map(ClinicDto::usuario).toList(),
        "total", filtered.size(),
        "page", safePage,
        "pageSize", safeSize
    );
  }

  @PostMapping("/usuarios")
  @Transactional
  public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body) {
    String nomeUsuario = ClinicValidation.safe((String) body.get("nomeUsuario"));
    String nomeCompleto = ClinicValidation.safe((String) body.get("nomeCompleto"));
    String perfil = ClinicValidation.safe((String) body.get("perfil"));
    String senha = body.get("senha") == null ? "" : String.valueOf(body.get("senha"));
    String confirmar = body.get("confirmarSenha") == null ? "" : String.valueOf(body.get("confirmarSenha"));
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    if (nomeUsuario.length() < 3 || nomeCompleto.length() < 3) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nome completo e nome de usuário (mín. 3 caracteres) são obrigatórios.");
    }
    if (!ClinicValidation.PERFIS.contains(perfil)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Perfil inválido.");
    }
    if (senha.length() < 6 || !senha.equals(confirmar)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Senha inválida ou confirmação divergente (mín. 6 caracteres).");
    }
    if (usuarioRepository.findByNomeUsuarioIgnoreCase(nomeUsuario).isPresent()) {
      throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_USERNAME", "Nome de usuário já está em uso.");
    }

    Usuario u = new Usuario();
    u.setNomeUsuario(nomeUsuario);
    u.setNomeCompleto(nomeCompleto);
    u.setPerfil(perfil);
    u.setSenhaHash(passwordEncoder.encode(senha));
    u.setAtivo(ativo);
    u.setAtualizadoEm(Instant.now().toString());
    Usuario saved = usuarioRepository.save(u);

    auditService.recordCurrent("CREATE", "usuarios", saved.getId(), "Criação de usuário (" + nomeUsuario + " - " + perfil + ")");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", ClinicDto.usuario(saved)));
  }

  @PutMapping("/usuarios/{id}")
  @Transactional
  public Map<String, Object> update(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    if (!(body.get("version") instanceof Number versionNum)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do registro é obrigatória.");
    }
    String nomeUsuario = ClinicValidation.safe((String) body.get("nomeUsuario"));
    String nomeCompleto = ClinicValidation.safe((String) body.get("nomeCompleto"));
    String perfil = ClinicValidation.safe((String) body.get("perfil"));
    String senha = body.get("senha") == null ? "" : String.valueOf(body.get("senha"));
    String confirmar = body.get("confirmarSenha") == null ? "" : String.valueOf(body.get("confirmarSenha"));
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    if (nomeUsuario.length() < 3 || nomeCompleto.length() < 3) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Dados inválidos para alteração de usuário.");
    }
    if (!ClinicValidation.PERFIS.contains(perfil)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Perfil inválido.");
    }
    if (!senha.isEmpty() && (senha.length() < 6 || !senha.equals(confirmar))) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "A nova senha e a confirmação não conferem.");
    }
    if (actor != null && actor.userId().equals(id) && (!ativo || !"Administrador".equals(perfil))) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_LOCKOUT",
          "Você não pode desativar ou remover seu próprio acesso de Administrador.");
    }

    Usuario u = usuarioRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Usuário não encontrado."));
    if (!u.getVersion().equals(versionNum.longValue())) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este usuário foi alterado por outro administrador. Recarregue antes de salvar.", ClinicDto.usuario(u));
    }

    usuarioRepository.findByNomeUsuarioIgnoreCase(nomeUsuario).ifPresent(existing -> {
      if (!existing.getId().equals(id)) {
        throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_USERNAME", "Outro usuário já utiliza este login.");
      }
    });

    // Separação explícita de nomeUsuario e nomeCompleto (corrige bug legado de inversão)
    u.setNomeUsuario(nomeUsuario);
    u.setNomeCompleto(nomeCompleto);
    u.setPerfil(perfil);
    u.setAtivo(ativo);
    if (!senha.isEmpty()) {
      u.setSenhaHash(passwordEncoder.encode(senha));
    }
    u.setAtualizadoEm(Instant.now().toString());
    Usuario saved = usuarioRepository.saveAndFlush(u);

    auditService.recordCurrent("UPDATE", "usuarios", id, "Alteração de usuário (" + nomeUsuario + " - " + perfil + ")");
    return Map.of("item", ClinicDto.usuario(saved));
  }

  @DeleteMapping("/usuarios/{id}")
  @Transactional
  public ResponseEntity<Void> delete(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal actor) {
    if (actor != null && actor.userId().equals(id)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "SELF_DELETE",
          "Você não pode excluir seu próprio usuário conectado.");
    }
    Usuario u = usuarioRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Usuário não encontrado."));
    usuarioRepository.delete(u);
    auditService.recordCurrent("DELETE", "usuarios", id, "Exclusão de usuário (" + u.getNomeUsuario() + ")");
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/auditoria")
  public Map<String, Object> audit(
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "25") int pageSize) {
    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    Page<AuditLogLgpd> result = auditLogRepository.findAllByOrderByIdDesc(PageRequest.of(safePage - 1, safeSize));
    return Map.of(
        "items", result.getContent(),
        "total", result.getTotalElements(),
        "page", safePage,
        "pageSize", safeSize
    );
  }
}
