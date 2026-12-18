package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "receitas_medicas")
public class ReceitaMedica {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "atendimento_id", nullable = false)
  private AtendimentoMedico atendimento;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "agendamento_id", nullable = false)
  private Agendamento agendamento;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "paciente_id", nullable = false)
  private Paciente paciente;

  @Column(name = "paciente_nome", nullable = false)
  private String pacienteNome = "";

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "medico_id", nullable = false)
  private Medico medico;

  @Column(name = "itens_json", nullable = false)
  private String itensJson = "[]";

  @Column(name = "orientacoes_gerais", nullable = false)
  private String orientacoesGerais = "";

  @Column(name = "validade_dias", nullable = false)
  private Integer validadeDias = 30;

  @Column(name = "enviado_whatsapp_em")
  private String enviadoWhatsappEm;

  @Column(name = "impresso_em")
  private String impressoEm;

  @Column(name = "criado_em", nullable = false)
  private String criadoEm = Instant.now().toString();

  @Column(name = "atualizado_em", nullable = false)
  private String atualizadoEm = Instant.now().toString();

  public Long getId() { return id; }
  public AtendimentoMedico getAtendimento() { return atendimento; }
  public void setAtendimento(AtendimentoMedico atendimento) { this.atendimento = atendimento; }
  public Agendamento getAgendamento() { return agendamento; }
  public void setAgendamento(Agendamento agendamento) { this.agendamento = agendamento; }
  public Paciente getPaciente() { return paciente; }
  public void setPaciente(Paciente paciente) { this.paciente = paciente; }
  public String getPacienteNome() { return pacienteNome; }
  public void setPacienteNome(String pacienteNome) { this.pacienteNome = pacienteNome; }
  public Medico getMedico() { return medico; }
  public void setMedico(Medico medico) { this.medico = medico; }
  public String getItensJson() { return itensJson; }
  public void setItensJson(String itensJson) { this.itensJson = itensJson; }
  public String getOrientacoesGerais() { return orientacoesGerais; }
  public void setOrientacoesGerais(String orientacoesGerais) { this.orientacoesGerais = orientacoesGerais; }
  public Integer getValidadeDias() { return validadeDias; }
  public void setValidadeDias(Integer validadeDias) { this.validadeDias = validadeDias; }
  public String getEnviadoWhatsappEm() { return enviadoWhatsappEm; }
  public void setEnviadoWhatsappEm(String enviadoWhatsappEm) { this.enviadoWhatsappEm = enviadoWhatsappEm; }
  public String getImpressoEm() { return impressoEm; }
  public void setImpressoEm(String impressoEm) { this.impressoEm = impressoEm; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
