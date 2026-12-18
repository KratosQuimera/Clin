package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "medicos")
public class Medico {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String nome;

  @Column(nullable = false, unique = true)
  private String crm;

  @Column(nullable = false)
  private String especialidade;

  @Column(nullable = false)
  private String atendimento = "Ambulatório / Consultório";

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
  public String getCrm() { return crm; }
  public void setCrm(String crm) { this.crm = crm; }
  public String getEspecialidade() { return especialidade; }
  public void setEspecialidade(String especialidade) { this.especialidade = especialidade; }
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
