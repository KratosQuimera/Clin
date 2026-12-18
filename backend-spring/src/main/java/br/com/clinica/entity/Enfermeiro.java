package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "enfermeiros")
public class Enfermeiro {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String nome;

  @Column(nullable = false, unique = true)
  private String coren;

  @Column(nullable = false)
  private String setor;

  @Column(nullable = false)
  private String turno;

  @Column(nullable = false)
  private String atendimento = "Triagem e Classificação de Risco";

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
  public String getNome() { return nome; }
  public void setNome(String nome) { this.nome = nome; }
  public String getCoren() { return coren; }
  public void setCoren(String coren) { this.coren = coren; }
  public String getSetor() { return setor; }
  public void setSetor(String setor) { this.setor = setor; }
  public String getTurno() { return turno; }
  public void setTurno(String turno) { this.turno = turno; }
  public String getAtendimento() { return atendimento; }
  public void setAtendimento(String atendimento) { this.atendimento = atendimento; }
  public boolean isAtivo() { return ativo; }
  public void setAtivo(boolean ativo) { this.ativo = ativo; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
