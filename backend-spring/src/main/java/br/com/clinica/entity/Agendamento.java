package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "agendamentos")
public class Agendamento {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "paciente_id", nullable = false)
  private Paciente paciente;

  @ManyToOne(fetch = FetchType.LAZY, optional = false)
  @JoinColumn(name = "medico_id", nullable = false)
  private Medico medico;

  @Column(name = "data_agendamento", nullable = false)
  private String dataAgendamento; // ISO AAAA-MM-DD

  @Column(nullable = false)
  private String horario; // HH:MM

  @Column(nullable = false)
  private String periodo;

  @Column(nullable = false)
  private String motivo = "";

  @Column(nullable = false)
  private String status = "Agendado";

  @Version
  @Column(nullable = false)
  private Long version = 1L;

  @Column(name = "criado_em", nullable = false)
  private String criadoEm = Instant.now().toString();

  @Column(name = "atualizado_em", nullable = false)
  private String atualizadoEm = Instant.now().toString();

  public Long getId() { return id; }
  public Paciente getPaciente() { return paciente; }
  public void setPaciente(Paciente paciente) { this.paciente = paciente; }
  public Medico getMedico() { return medico; }
  public void setMedico(Medico medico) { this.medico = medico; }
  public String getDataAgendamento() { return dataAgendamento; }
  public void setDataAgendamento(String dataAgendamento) { this.dataAgendamento = dataAgendamento; }
  public String getHorario() { return horario; }
  public void setHorario(String horario) { this.horario = horario; }
  public String getPeriodo() { return periodo; }
  public void setPeriodo(String periodo) { this.periodo = periodo; }
  public String getMotivo() { return motivo; }
  public void setMotivo(String motivo) { this.motivo = motivo; }
  public String getStatus() { return status; }
  public void setStatus(String status) { this.status = status; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
