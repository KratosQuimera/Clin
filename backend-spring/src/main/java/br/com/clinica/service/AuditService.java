package br.com.clinica.service;

import br.com.clinica.entity.AuditLogLgpd;
import br.com.clinica.repository.AuditLogRepository;
import br.com.clinica.security.AuthPrincipal;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class AuditService {

  private final AuditLogRepository auditLogRepository;

  public AuditService(AuditLogRepository auditLogRepository) {
    this.auditLogRepository = auditLogRepository;
  }

  public AuthPrincipal currentUserOrNull() {
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof AuthPrincipal principal) {
      return principal;
    }
    return null;
  }

  public void record(Long userId, String userLogin, String acao, String entidade, Long entidadeId, String detalhes) {
    auditLogRepository.save(new AuditLogLgpd(userId, userLogin, acao, entidade, entidadeId, detalhes));
  }

  public void recordCurrent(String acao, String entidade, Long entidadeId, String detalhes) {
    AuthPrincipal user = currentUserOrNull();
    if (user != null) {
      record(user.userId(), user.nomeUsuario(), acao, entidade, entidadeId, detalhes);
    } else {
      record(null, "sistema", acao, entidade, entidadeId, detalhes);
    }
  }
}
