package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Medico;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AgendamentoRepository;
import br.com.clinica.repository.MedicoRepository;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/medicos")
public class MedicoController {

  private final MedicoRepository medicoRepository;
  private final AgendamentoRepository agendamentoRepository;
  private final AuditService auditService;

  public MedicoController(
      MedicoRepository medicoRepository,
      AgendamentoRepository agendamentoRepository,
      AuditService auditService) {
    this.medicoRepository = medicoRepository;
    this.agendamentoRepository = agendamentoRepository;
    this.auditService = auditService;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String especialidade,
      @RequestParam(required = false) Boolean ativo,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "20") int pageSize) {
    String term = ClinicValidation.safe(q).toLowerCase(Locale.ROOT);
    String espFilter = ClinicValidation.safe(especialidade);

    List<Medico> filtered = medicoRepository.findAll(Sort.by("nome").ascending()).stream()
        .filter(m -> term.isEmpty()
            || m.getNome().toLowerCase(Locale.ROOT).contains(term)
            || m.getCrm().toLowerCase(Locale.ROOT).contains(term)
            || m.getAtendimento().toLowerCase(Locale.ROOT).contains(term))
        .filter(m -> espFilter.isEmpty() || m.getEspecialidade().equals(espFilter))
        .filter(m -> ativo == null || !ativo || m.isAtivo())
        .toList();

    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    int from = Math.min((safePage - 1) * safeSize, filtered.size());
    int to = Math.min(from + safeSize, filtered.size());

    return Map.of(
        "items", filtered.subList(from, to).stream().map(ClinicDto::medico).toList(),
        "total", filtered.size(),
        "page", safePage,
        "pageSize", safeSize
    );
  }

  @PostMapping
  @Transactional
  public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body) {
    String nome = ClinicValidation.safe((String) body.get("nome"));
    String crm = ClinicValidation.safe((String) body.get("crm"));
    String esp = ClinicValidation.safe((String) body.get("especialidade"));
    String atendimento = ClinicValidation.safe((String) body.get("atendimento"));
    if (atendimento.isEmpty()) {
      atendimento = "Ambulatório / Consultório";
    }
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    validate(nome, crm, esp, null);

    Medico m = new Medico();
    m.setNome(nome);
    m.setCrm(crm);
    m.setEspecialidade(esp);
    m.setAtendimento(atendimento);
    m.setAtivo(ativo);
    m.setAtualizadoEm(Instant.now().toString());
    Medico saved = medicoRepository.save(m);

    auditService.recordCurrent("CREATE", "medicos", saved.getId(), "Cadastro de médico (" + nome + " - " + crm + ")");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", ClinicDto.medico(saved)));
  }

  @PutMapping("/{id}")
  @Transactional
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    if (!(body.get("version") instanceof Number versionNum)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do registro é obrigatória.");
    }
    String nome = ClinicValidation.safe((String) body.get("nome"));
    String crm = ClinicValidation.safe((String) body.get("crm"));
    String esp = ClinicValidation.safe((String) body.get("especialidade"));
    String atendimento = ClinicValidation.safe((String) body.get("atendimento"));
    if (atendimento.isEmpty()) {
      atendimento = "Ambulatório / Consultório";
    }
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    Medico m = medicoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Médico não encontrado."));
    if (!m.getVersion().equals(versionNum.longValue())) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este médico foi alterado por outro usuário. Recarregue antes de salvar.", ClinicDto.medico(m));
    }

    validate(nome, crm, esp, id);

    m.setNome(nome);
    m.setCrm(crm);
    m.setEspecialidade(esp);
    m.setAtendimento(atendimento);
    m.setAtivo(ativo);
    m.setAtualizadoEm(Instant.now().toString());
    Medico saved = medicoRepository.saveAndFlush(m);

    auditService.recordCurrent("UPDATE", "medicos", id, "Alteração de médico (" + nome + ")");
    return Map.of("item", ClinicDto.medico(saved));
  }

  @DeleteMapping("/{id}")
  @Transactional
  public ResponseEntity<Void> delete(@PathVariable Long id) {
    Medico m = medicoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Médico não encontrado."));
    if (agendamentoRepository.countByMedicoId(id) > 0) {
      throw new ApiException(HttpStatus.CONFLICT, "HAS_DEPENDENCIES",
          "Não é possível excluir médico com agendamentos vinculados. Inative o cadastro se necessário.");
    }
    medicoRepository.delete(m);
    auditService.recordCurrent("DELETE", "medicos", id, "Exclusão de médico (" + m.getNome() + ")");
    return ResponseEntity.noContent().build();
  }

  private void validate(String nome, String crm, String esp, Long currentId) {
    if (nome.length() < 3 || crm.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nome e CRM são obrigatórios.");
    }
    if (!ClinicValidation.ESPECIALIDADES.contains(esp)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Especialidade médica inválida.");
    }
    medicoRepository.findByCrmIgnoreCase(crm).ifPresent(existing -> {
      if (currentId == null || !existing.getId().equals(currentId)) {
        throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_CRM", "Já existe um médico cadastrado com este CRM.");
      }
    });
  }
}
