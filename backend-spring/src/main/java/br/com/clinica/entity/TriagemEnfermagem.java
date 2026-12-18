package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "triagens_enfermagem")
public class TriagemEnfermagem {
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

  @Column(name = "enfermeiro_nome", nullable = false)
  private String enfermeiroNome;

  @Column(name = "enfermeiro_coren", nullable = false)
  private String enfermeiroCoren = "";

  @Column(name = "pa_sistolica")
  private Integer paSistolica;

  @Column(name = "pa_diastolica")
  private Integer paDiastolica;

  private Double temperatura;
  private Integer glicemia;

  @Column(name = "glicemia_contexto", nullable = false)
  private String glicemiaContexto = "Aleatória";

  @Column(name = "frequencia_cardiaca")
  private Integer frequenciaCardiaca;

  @Column(name = "frequencia_respiratoria")
  private Integer frequenciaRespiratoria;

  @Column(name = "saturacao_o2")
  private Integer saturacaoO2;

  @Column(name = "peso_kg")
  private Double pesoKg;

  @Column(name = "altura_cm")
  private Double alturaCm;

  @Column(name = "escala_dor")
  private Integer escalaDor;

  @Column(name = "classificacao_risco", nullable = false)
  private String classificacaoRisco = "Pouco Urgente";

  @Column(name = "sintomas_json", nullable = false)
  private String sintomasJson = "[]";

  @Column(name = "outros_sintomas", nullable = false)
  private String outrosSintomas = "";

  @Column(name = "alergias_conhecidas", nullable = false)
  private String alergiasConhecidas = "";

  @Column(name = "anotacoes_enfermagem", nullable = false)
  private String anotacoesEnfermagem = "";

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
  public String getEnfermeiroNome() { return enfermeiroNome; }
  public void setEnfermeiroNome(String enfermeiroNome) { this.enfermeiroNome = enfermeiroNome; }
  public String getEnfermeiroCoren() { return enfermeiroCoren; }
  public void setEnfermeiroCoren(String enfermeiroCoren) { this.enfermeiroCoren = enfermeiroCoren; }
  public Integer getPaSistolica() { return paSistolica; }
  public void setPaSistolica(Integer paSistolica) { this.paSistolica = paSistolica; }
  public Integer getPaDiastolica() { return paDiastolica; }
  public void setPaDiastolica(Integer paDiastolica) { this.paDiastolica = paDiastolica; }
  public Double getTemperatura() { return temperatura; }
  public void setTemperatura(Double temperatura) { this.temperatura = temperatura; }
  public Integer getGlicemia() { return glicemia; }
  public void setGlicemia(Integer glicemia) { this.glicemia = glicemia; }
  public String getGlicemiaContexto() { return glicemiaContexto; }
  public void setGlicemiaContexto(String glicemiaContexto) { this.glicemiaContexto = glicemiaContexto; }
  public Integer getFrequenciaCardiaca() { return frequenciaCardiaca; }
  public void setFrequenciaCardiaca(Integer frequenciaCardiaca) { this.frequenciaCardiaca = frequenciaCardiaca; }
  public Integer getFrequenciaRespiratoria() { return frequenciaRespiratoria; }
  public void setFrequenciaRespiratoria(Integer frequenciaRespiratoria) { this.frequenciaRespiratoria = frequenciaRespiratoria; }
  public Integer getSaturacaoO2() { return saturacaoO2; }
  public void setSaturacaoO2(Integer saturacaoO2) { this.saturacaoO2 = saturacaoO2; }
  public Double getPesoKg() { return pesoKg; }
  public void setPesoKg(Double pesoKg) { this.pesoKg = pesoKg; }
  public Double getAlturaCm() { return alturaCm; }
  public void setAlturaCm(Double alturaCm) { this.alturaCm = alturaCm; }
  public Integer getEscalaDor() { return escalaDor; }
  public void setEscalaDor(Integer escalaDor) { this.escalaDor = escalaDor; }
  public String getClassificacaoRisco() { return classificacaoRisco; }
  public void setClassificacaoRisco(String classificacaoRisco) { this.classificacaoRisco = classificacaoRisco; }
  public String getSintomasJson() { return sintomasJson; }
  public void setSintomasJson(String sintomasJson) { this.sintomasJson = sintomasJson; }
  public String getOutrosSintomas() { return outrosSintomas; }
  public void setOutrosSintomas(String outrosSintomas) { this.outrosSintomas = outrosSintomas; }
  public String getAlergiasConhecidas() { return alergiasConhecidas; }
  public void setAlergiasConhecidas(String alergiasConhecidas) { this.alergiasConhecidas = alergiasConhecidas; }
  public String getAnotacoesEnfermagem() { return anotacoesEnfermagem; }
  public void setAnotacoesEnfermagem(String anotacoesEnfermagem) { this.anotacoesEnfermagem = anotacoesEnfermagem; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
