package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "atendimentos_medicos")
public class AtendimentoMedico {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "agendamento_id", nullable = false, unique = true)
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
  private String anamnese = "";

  @Column(name = "exame_fisico", nullable = false)
  private String exameFisico = "";

  @Column(name = "hipotese_diagnostica", nullable = false)
  private String hipoteseDiagnostica = "";

  @Column(nullable = false)
  private String cid10 = "";

  @Column(nullable = false)
  private String conduta = "";

  @Version
  @Column(nullable = false)
  private Long version = 1L;

  @Column(name = "criado_em", nullable = false)
  private String criadoEm = Instant.now().toString();

  @Column(name = "atualizado_em", nullable = false)
  private String atualizadoEm = Instant.now().toString();

  public Long getId() { return id; }
  public Agendamento getAgendamento() { return agendamento; }
  public void setAgendamento(Agendamento agendamento) { this.agendamento = agendamento; }
  public Paciente getPaciente() { return paciente; }
  public void setPaciente(Paciente paciente) { this.paciente = paciente; }
  public String getPacienteNome() { return pacienteNome; }
  public void setPacienteNome(String pacienteNome) { this.pacienteNome = pacienteNome; }
  public Medico getMedico() { return medico; }
  public void setMedico(Medico medico) { this.medico = medico; }
  public String getAnamnese() { return anamnese; }
  public void setAnamnese(String anamnese) { this.anamnese = anamnese; }
  public String getExameFisico() { return exameFisico; }
  public void setExameFisico(String exameFisico) { this.exameFisico = exameFisico; }
  public String getHipoteseDiagnostica() { return hipoteseDiagnostica; }
  public void setHipoteseDiagnostica(String hipoteseDiagnostica) { this.hipoteseDiagnostica = hipoteseDiagnostica; }
  public String getCid10() { return cid10; }
  public void setCid10(String cid10) { this.cid10 = cid10; }
  public String getConduta() { return conduta; }
  public void setConduta(String conduta) { this.conduta = conduta; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
