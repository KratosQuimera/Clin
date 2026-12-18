package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "audit_log_lgpd")
public class AuditLogLgpd {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "usuario_id")
  private Long usuarioId;

  @Column(name = "usuario_login", nullable = false)
  private String usuarioLogin;

  @Column(nullable = false)
  private String acao;

  @Column(nullable = false)
  private String entidade;

  @Column(name = "entidade_id")
  private Long entidadeId;

  @Column(nullable = false)
  private String detalhes = "";

  @Column(name = "criado_em", nullable = false)
  private String criadoEm = Instant.now().toString();

  public AuditLogLgpd() {}

  public AuditLogLgpd(Long usuarioId, String usuarioLogin, String acao, String entidade, Long entidadeId, String detalhes) {
    this.usuarioId = usuarioId;
    this.usuarioLogin = usuarioLogin;
    this.acao = acao;
    this.entidade = entidade;
    this.entidadeId = entidadeId;
    this.detalhes = detalhes == null ? "" : detalhes;
  }

  public Long getId() { return id; }
  public Long getUsuarioId() { return usuarioId; }
  public String getUsuarioLogin() { return usuarioLogin; }
  public String getAcao() { return acao; }
  public String getEntidade() { return entidade; }
  public Long getEntidadeId() { return entidadeId; }
  public String getDetalhes() { return detalhes; }
  public String getCriadoEm() { return criadoEm; }
}
