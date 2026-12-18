package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "atestados_medicos")
public class AtestadoMedico {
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

  @Column(nullable = false)
  private String tipo = "Afastamento Laboral / Escolar";

  @Column(name = "data_inicio", nullable = false)
  private String dataInicio;

  @Column(name = "dias_afastamento", nullable = false)
  private Integer diasAfastamento = 1;

  @Column(name = "data_retorno", nullable = false)
  private String dataRetorno;

  @Column(name = "horario_inicio", nullable = false)
  private String horarioInicio = "";

  @Column(name = "horario_fim", nullable = false)
  private String horarioFim = "";

  @Column(nullable = false)
  private String cid10 = "";

  @Column(name = "incluir_cid", nullable = false)
  private Boolean incluirCid = false;

  @Column(name = "autorizacao_paciente_cid", nullable = false)
  private Boolean autorizacaoPacienteCid = false;

  @Column(name = "texto_atestado", nullable = false)
  private String textoAtestado;

  @Column(nullable = false)
  private String observacoes = "";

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
  public String getTipo() { return tipo; }
  public void setTipo(String tipo) { this.tipo = tipo; }
  public String getDataInicio() { return dataInicio; }
  public void setDataInicio(String dataInicio) { this.dataInicio = dataInicio; }
  public Integer getDiasAfastamento() { return diasAfastamento; }
  public void setDiasAfastamento(Integer diasAfastamento) { this.diasAfastamento = diasAfastamento; }
  public String getDataRetorno() { return dataRetorno; }
  public void setDataRetorno(String dataRetorno) { this.dataRetorno = dataRetorno; }
  public String getHorarioInicio() { return horarioInicio; }
  public void setHorarioInicio(String horarioInicio) { this.horarioInicio = horarioInicio; }
  public String getHorarioFim() { return horarioFim; }
  public void setHorarioFim(String horarioFim) { this.horarioFim = horarioFim; }
  public String getCid10() { return cid10; }
  public void setCid10(String cid10) { this.cid10 = cid10; }
  public Boolean getIncluirCid() { return incluirCid; }
  public void setIncluirCid(Boolean incluirCid) { this.incluirCid = incluirCid; }
  public Boolean getAutorizacaoPacienteCid() { return autorizacaoPacienteCid; }
  public void setAutorizacaoPacienteCid(Boolean autorizacaoPacienteCid) { this.autorizacaoPacienteCid = autorizacaoPacienteCid; }
  public String getTextoAtestado() { return textoAtestado; }
  public void setTextoAtestado(String textoAtestado) { this.textoAtestado = textoAtestado; }
  public String getObservacoes() { return observacoes; }
  public void setObservacoes(String observacoes) { this.observacoes = observacoes; }
  public String getEnviadoWhatsappEm() { return enviadoWhatsappEm; }
  public void setEnviadoWhatsappEm(String enviadoWhatsappEm) { this.enviadoWhatsappEm = enviadoWhatsappEm; }
  public String getImpressoEm() { return impressoEm; }
  public void setImpressoEm(String impressoEm) { this.impressoEm = impressoEm; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
