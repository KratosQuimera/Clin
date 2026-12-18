package br.com.clinica.dto;

import br.com.clinica.entity.*;
import br.com.clinica.util.ClinicValidation;
import java.util.LinkedHashMap;
import java.util.Map;

public final class ClinicDto {

  private ClinicDto() {}

  public static Map<String, Object> usuario(Usuario u) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", u.getId());
    map.put("nomeUsuario", u.getNomeUsuario());
    map.put("nomeCompleto", u.getNomeCompleto());
    map.put("perfil", u.getPerfil());
    map.put("ativo", u.isAtivo());
    map.put("version", u.getVersion());
    map.put("criadoEm", u.getCriadoEm());
    map.put("atualizadoEm", u.getAtualizadoEm());
    return map;
  }

  public static Map<String, Object> paciente(Paciente p) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", p.getId());
    map.put("nome", p.getNome());
    map.put("nomeMae", p.getNomeMae());
    map.put("nomePai", p.getNomePai());
    map.put("dataNascimento", p.getDataNascimento());
    map.put("cpf", ClinicValidation.formatCpf(p.getCpf()));
    map.put("rg", p.getRg());
    map.put("telResidencial", p.getTelResidencial());
    map.put("telCelular", p.getTelCelular());
    map.put("cep", p.getCep());
    map.put("rua", p.getRua());
    map.put("numero", p.getNumero());
    map.put("complemento", p.getComplemento());
    map.put("bairro", p.getBairro());
    map.put("cidade", p.getCidade());
    map.put("uf", p.getUf());
    map.put("version", p.getVersion());
    map.put("criadoEm", p.getCriadoEm());
    map.put("atualizadoEm", p.getAtualizadoEm());
    return map;
  }

  public static Map<String, Object> medico(Medico m) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", m.getId());
    map.put("nome", m.getNome());
    map.put("crm", m.getCrm());
    map.put("especialidade", m.getEspecialidade());
    map.put("atendimento", m.getAtendimento());
    map.put("ativo", m.isAtivo());
    map.put("version", m.getVersion());
    map.put("criadoEm", m.getCriadoEm());
    map.put("atualizadoEm", m.getAtualizadoEm());
    return map;
  }

  public static Map<String, Object> enfermeiro(Enfermeiro e) {
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", e.getId());
    map.put("nome", e.getNome());
    map.put("coren", e.getCoren());
    map.put("setor", e.getSetor());
    map.put("turno", e.getTurno());
    map.put("atendimento", e.getAtendimento());
    map.put("ativo", e.isAtivo());
    map.put("version", e.getVersion());
    map.put("criadoEm", e.getCriadoEm());
    map.put("atualizadoEm", e.getAtualizadoEm());
    return map;
  }

  public static Map<String, Object> agendamento(Agendamento a) {
    Paciente p = a.getPaciente();
    Medico m = a.getMedico();
    String tel = (p.getTelCelular() != null && !p.getTelCelular().isBlank())
        ? p.getTelCelular()
        : p.getTelResidencial();

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", a.getId());
    map.put("pacienteId", p.getId());
    map.put("pacienteNome", p.getNome());
    map.put("pacienteCpf", ClinicValidation.formatCpf(p.getCpf()));
    map.put("pacienteTelefone", tel == null ? "" : tel);
    map.put("pacienteCelular", p.getTelCelular() == null ? "" : p.getTelCelular());
    map.put("medicoId", m.getId());
    map.put("medicoNome", m.getNome());
    map.put("medicoEspecialidade", m.getEspecialidade());
    map.put("medicoCrm", m.getCrm());
    map.put("dataAgendamento", a.getDataAgendamento());
    map.put("horario", a.getHorario());
    map.put("periodo", a.getPeriodo());
    map.put("motivo", a.getMotivo());
    map.put("status", a.getStatus());
    map.put("version", a.getVersion());
    map.put("criadoEm", a.getCriadoEm());
    map.put("atualizadoEm", a.getAtualizadoEm());
    return map;
  }
}
