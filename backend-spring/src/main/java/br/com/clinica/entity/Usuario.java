package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "usuarios")
public class Usuario {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "nome_usuario", nullable = false, unique = true)
  private String nomeUsuario;

  @Column(name = "nome_completo", nullable = false)
  private String nomeCompleto;

  @Column(name = "senha_hash", nullable = false)
  private String senhaHash;

  @Column(nullable = false)
  private String perfil;

  @Column(nullable = false)
  private boolean ativo = true;

  @Version
  @Column(nullable = false)
  private Long version = 1L;

  @Column(name = "criado_em", nullable = false)
  private String criadoEm = Instant.now().toString();

  @Column(name = "atualizado_em", nullable = false)
  private String atualizadoEm = Instant.now().toString();

  public Long getId() { return id; }
  public String getNomeUsuario() { return nomeUsuario; }
  public void setNomeUsuario(String nomeUsuario) { this.nomeUsuario = nomeUsuario; }
  public String getNomeCompleto() { return nomeCompleto; }
  public void setNomeCompleto(String nomeCompleto) { this.nomeCompleto = nomeCompleto; }
  public String getSenhaHash() { return senhaHash; }
  public void setSenhaHash(String senhaHash) { this.senhaHash = senhaHash; }
  public String getPerfil() { return perfil; }
  public void setPerfil(String perfil) { this.perfil = perfil; }
  public boolean isAtivo() { return ativo; }
  public void setAtivo(boolean ativo) { this.ativo = ativo; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
