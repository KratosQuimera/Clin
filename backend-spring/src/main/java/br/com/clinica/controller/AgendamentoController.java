package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Agendamento;
import br.com.clinica.entity.Medico;
import br.com.clinica.entity.Paciente;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AgendamentoRepository;
import br.com.clinica.repository.MedicoRepository;
import br.com.clinica.repository.PacienteRepository;
import br.com.clinica.security.AuthPrincipal;
import br.com.clinica.service.AgendaBroadcastService;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/agendamentos")
public class AgendamentoController {

  private final AgendamentoRepository agendamentoRepository;
  private final PacienteRepository pacienteRepository;
  private final MedicoRepository medicoRepository;
  private final AgendaBroadcastService broadcastService;
  private final AuditService auditService;

  public AgendamentoController(
      AgendamentoRepository agendamentoRepository,
      PacienteRepository pacienteRepository,
      MedicoRepository medicoRepository,
      AgendaBroadcastService broadcastService,
      AuditService auditService) {
    this.agendamentoRepository = agendamentoRepository;
    this.pacienteRepository = pacienteRepository;
    this.medicoRepository = medicoRepository;
    this.broadcastService = broadcastService;
    this.auditService = auditService;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(required = false) String dataInicio,
      @RequestParam(required = false) String dataFim,
      @RequestParam(required = false) Long medicoId,
      @RequestParam(required = false) Long pacienteId,
      @RequestParam(required = false) String status,
      @RequestParam(defaultValue = "") String q) {
    String ini = ClinicValidation.isValidIsoDate(dataInicio) ? dataInicio : null;
    String fim = ClinicValidation.isValidIsoDate(dataFim) ? dataFim : null;
    String st = (status != null && !status.isBlank()) ? status.trim() : null;
    String term = ClinicValidation.safe(q).toLowerCase(Locale.ROOT);

    List<Map<String, Object>> items = agendamentoRepository.findFiltered(ini, fim, medicoId, pacienteId, st).stream()
        .filter(a -> term.isEmpty()
            || a.getPaciente().getNome().toLowerCase(Locale.ROOT).contains(term)
            || a.getMedico().getNome().toLowerCase(Locale.ROOT).contains(term)
            || a.getMotivo().toLowerCase(Locale.ROOT).contains(term)
            || a.getPaciente().getCpf().contains(ClinicValidation.onlyDigits(term).isEmpty() ? term : ClinicValidation.onlyDigits(term)))
        .map(ClinicDto::agendamento)
        .toList();

    return Map.of("items", items);
  }

  @GetMapping("/{id}")
  public Map<String, Object> getById(@PathVariable Long id) {
    Agendamento a = agendamentoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    return Map.of("item", ClinicDto.agendamento(a));
  }

  @PostMapping
  @Transactional
  public ResponseEntity<Map<String, Object>> create(
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long pacienteId = parseLong(body.get("pacienteId"));
    Long medicoId = parseLong(body.get("medicoId"));
    String data = ClinicValidation.safe((String) body.get("dataAgendamento"));
    String horario = ClinicValidation.safe((String) body.get("horario"));
    String periodoReq = ClinicValidation.safe((String) body.get("periodo"));
    String motivo = ClinicValidation.safe((String) body.get("motivo"));
    String statusReq = ClinicValidation.safe((String) body.get("status"));

    if (pacienteId == null || medicoId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Selecione um paciente e um médico válidos.");
    }
    if (!ClinicValidation.isValidIsoDate(data)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Data do agendamento inválida (use AAAA-MM-DD).");
    }
    if (!ClinicValidation.isValidTime(horario)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Horário inválido (use HH:MM).");
    }

    Paciente paciente = pacienteRepository.findById(pacienteId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Paciente selecionado não encontrado."));
    Medico medico = medicoRepository.findById(medicoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Médico selecionado não encontrado."));
    if (!medico.isAtivo()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Médico selecionado não está disponível para agendamentos.");
    }

    String periodo = ClinicValidation.TURNOS.contains(periodoReq)
        ? periodoReq
        : ClinicValidation.inferPeriodoFromHorario(horario);
    String status = ClinicValidation.STATUS_AGENDAMENTO.contains(statusReq) ? statusReq : "Agendado";

    Agendamento ag = new Agendamento();
    ag.setPaciente(paciente);
    ag.setMedico(medico);
    ag.setDataAgendamento(data);
    ag.setHorario(horario);
    ag.setPeriodo(periodo);
    ag.setMotivo(motivo);
    ag.setStatus(status);
    ag.setAtualizadoEm(Instant.now().toString());

    Agendamento saved = agendamentoRepository.saveAndFlush(ag);
    auditService.recordCurrent("CREATE", "agendamentos", saved.getId(),
        "Agendamento criado: " + paciente.getNome() + " com " + medico.getNome() + " em " + data + " às " + horario);
    broadcastService.broadcast("created", saved.getId(), actor != null ? actor.nomeCompleto() : "Sistema");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", ClinicDto.agendamento(saved)));
  }

  @PutMapping("/{id}")
  @Transactional
  public Map<String, Object> update(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long version = parseLong(body.get("version"));
    Long pacienteId = parseLong(body.get("pacienteId"));
    Long medicoId = parseLong(body.get("medicoId"));
    String data = ClinicValidation.safe((String) body.get("dataAgendamento"));
    String horario = ClinicValidation.safe((String) body.get("horario"));
    String periodoReq = ClinicValidation.safe((String) body.get("periodo"));
    String motivo = ClinicValidation.safe((String) body.get("motivo"));
    String status = ClinicValidation.safe((String) body.get("status"));

    if (version == null || pacienteId == null || medicoId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Identificadores ou versão inválidos.");
    }
    if (!ClinicValidation.isValidIsoDate(data) || !ClinicValidation.isValidTime(horario)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Data ou horário inválidos.");
    }
    if (!ClinicValidation.STATUS_AGENDAMENTO.contains(status)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Status de agendamento inválido.");
    }

    Agendamento ag = agendamentoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    if (!ag.getVersion().equals(version)) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este agendamento foi alterado por outro usuário enquanto você editava. Recarregue os dados atuais.",
          ClinicDto.agendamento(ag));
    }

    Paciente paciente = pacienteRepository.findById(pacienteId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Paciente não encontrado."));
    Medico medico = medicoRepository.findById(medicoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Médico não encontrado."));

    ag.setPaciente(paciente);
    ag.setMedico(medico);
    ag.setDataAgendamento(data);
    ag.setHorario(horario);
    ag.setPeriodo(ClinicValidation.TURNOS.contains(periodoReq) ? periodoReq : ClinicValidation.inferPeriodoFromHorario(horario));
    ag.setMotivo(motivo);
    ag.setStatus(status);
    ag.setAtualizadoEm(Instant.now().toString());

    Agendamento saved = agendamentoRepository.saveAndFlush(ag);
    auditService.recordCurrent("UPDATE", "agendamentos", id,
        "Agendamento #" + id + " atualizado (" + data + " " + horario + " - " + status + ")");
    broadcastService.broadcast("Cancelado".equals(status) ? "cancelled" : "updated", id,
        actor != null ? actor.nomeCompleto() : "Sistema");
    return Map.of("item", ClinicDto.agendamento(saved));
  }

  @PatchMapping("/{id}/cancelar")
  @Transactional
  public Map<String, Object> cancel(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long version = parseLong(body.get("version"));
    if (version == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do registro é obrigatória.");
    }
    Agendamento ag = agendamentoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    if (!ag.getVersion().equals(version)) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este agendamento foi modificado por outro usuário. Recarregue antes de cancelar.",
          ClinicDto.agendamento(ag));
    }

    ag.setStatus("Cancelado");
    ag.setAtualizadoEm(Instant.now().toString());
    Agendamento saved = agendamentoRepository.saveAndFlush(ag);
    auditService.recordCurrent("UPDATE", "agendamentos", id, "Agendamento #" + id + " cancelado");
    broadcastService.broadcast("cancelled", id, actor != null ? actor.nomeCompleto() : "Sistema");
    return Map.of("item", ClinicDto.agendamento(saved));
  }

  @PatchMapping("/{id}/status")
  @Transactional
  public Map<String, Object> changeStatus(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long version = parseLong(body.get("version"));
    String status = ClinicValidation.safe((String) body.get("status"));
    if (version == null || !ClinicValidation.STATUS_AGENDAMENTO.contains(status)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Dados inválidos para mudança de status.");
    }
    Agendamento ag = agendamentoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    if (!ag.getVersion().equals(version)) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este agendamento foi atualizado por outro usuário. Recarregue antes de alterar o status.",
          ClinicDto.agendamento(ag));
    }

    ag.setStatus(status);
    ag.setAtualizadoEm(Instant.now().toString());
    Agendamento saved = agendamentoRepository.saveAndFlush(ag);
    auditService.recordCurrent("UPDATE", "agendamentos", id, "Status do agendamento #" + id + " alterado para " + status);
    broadcastService.broadcast("status_changed", id, actor != null ? actor.nomeCompleto() : "Sistema");
    return Map.of("item", ClinicDto.agendamento(saved));
  }

  private static Long parseLong(Object val) {
    if (val instanceof Number n && n.longValue() > 0) return n.longValue();
    return null;
  }
}
