package br.com.clinica.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "pacientes")
public class Paciente {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(nullable = false)
  private String nome;

  @Column(name = "nome_mae", nullable = false)
  private String nomeMae;

  @Column(name = "nome_pai", nullable = false)
  private String nomePai = "";

  @Column(name = "data_nascimento", nullable = false)
  private String dataNascimento; // ISO AAAA-MM-DD

  @Column(nullable = false, unique = true)
  private String cpf;

  @Column(nullable = false)
  private String rg = "";

  @Column(name = "tel_residencial", nullable = false)
  private String telResidencial = "";

  @Column(name = "tel_celular", nullable = false)
  private String telCelular = "";

  @Column(nullable = false)
  private String cep = "";

  @Column(nullable = false)
  private String rua = "";

  @Column(nullable = false)
  private String numero = "";

  @Column(nullable = false)
  private String complemento = "";

  @Column(nullable = false)
  private String bairro = "";

  @Column(nullable = false)
  private String cidade = "";

  @Column(nullable = false)
  private String uf = "";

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
  public String getNomeMae() { return nomeMae; }
  public void setNomeMae(String nomeMae) { this.nomeMae = nomeMae; }
  public String getNomePai() { return nomePai; }
  public void setNomePai(String nomePai) { this.nomePai = nomePai; }
  public String getDataNascimento() { return dataNascimento; }
  public void setDataNascimento(String dataNascimento) { this.dataNascimento = dataNascimento; }
  public String getCpf() { return cpf; }
  public void setCpf(String cpf) { this.cpf = cpf; }
  public String getRg() { return rg; }
  public void setRg(String rg) { this.rg = rg; }
  public String getTelResidencial() { return telResidencial; }
  public void setTelResidencial(String telResidencial) { this.telResidencial = telResidencial; }
  public String getTelCelular() { return telCelular; }
  public void setTelCelular(String telCelular) { this.telCelular = telCelular; }
  public String getCep() { return cep; }
  public void setCep(String cep) { this.cep = cep; }
  public String getRua() { return rua; }
  public void setRua(String rua) { this.rua = rua; }
  public String getNumero() { return numero; }
  public void setNumero(String numero) { this.numero = numero; }
  public String getComplemento() { return complemento; }
  public void setComplemento(String complemento) { this.complemento = complemento; }
  public String getBairro() { return bairro; }
  public void setBairro(String bairro) { this.bairro = bairro; }
  public String getCidade() { return cidade; }
  public void setCidade(String cidade) { this.cidade = cidade; }
  public String getUf() { return uf; }
  public void setUf(String uf) { this.uf = uf; }
  public Long getVersion() { return version; }
  public void setVersion(Long version) { this.version = version; }
  public String getCriadoEm() { return criadoEm; }
  public String getAtualizadoEm() { return atualizadoEm; }
  public void setAtualizadoEm(String atualizadoEm) { this.atualizadoEm = atualizadoEm; }
}
