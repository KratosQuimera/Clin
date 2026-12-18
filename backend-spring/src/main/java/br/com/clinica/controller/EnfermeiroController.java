package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Enfermeiro;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.EnfermeiroRepository;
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
@RequestMapping("/api/enfermeiros")
public class EnfermeiroController {

  private final EnfermeiroRepository enfermeiroRepository;
  private final AuditService auditService;

  public EnfermeiroController(EnfermeiroRepository enfermeiroRepository, AuditService auditService) {
    this.enfermeiroRepository = enfermeiroRepository;
    this.auditService = auditService;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "") String setor,
      @RequestParam(defaultValue = "") String turno,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "20") int pageSize) {
    String term = ClinicValidation.safe(q).toLowerCase(Locale.ROOT);
    String setorFilter = ClinicValidation.safe(setor);
    String turnoFilter = ClinicValidation.safe(turno);

    List<Enfermeiro> filtered = enfermeiroRepository.findAll(Sort.by("nome").ascending()).stream()
        .filter(e -> term.isEmpty()
            || e.getNome().toLowerCase(Locale.ROOT).contains(term)
            || e.getCoren().toLowerCase(Locale.ROOT).contains(term)
            || e.getAtendimento().toLowerCase(Locale.ROOT).contains(term))
        .filter(e -> setorFilter.isEmpty() || e.getSetor().equals(setorFilter))
        .filter(e -> turnoFilter.isEmpty() || e.getTurno().equals(turnoFilter))
        .toList();

    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    int from = Math.min((safePage - 1) * safeSize, filtered.size());
    int to = Math.min(from + safeSize, filtered.size());

    return Map.of(
        "items", filtered.subList(from, to).stream().map(ClinicDto::enfermeiro).toList(),
        "total", filtered.size(),
        "page", safePage,
        "pageSize", safeSize
    );
  }

  @PostMapping
  @Transactional
  public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body) {
    String nome = ClinicValidation.safe((String) body.get("nome"));
    String coren = ClinicValidation.safe((String) body.get("coren"));
    String setor = ClinicValidation.safe((String) body.get("setor"));
    String turno = ClinicValidation.safe((String) body.get("turno"));
    String atendimento = ClinicValidation.safe((String) body.get("atendimento"));
    if (atendimento.isEmpty()) {
      atendimento = "Triagem e Classificação de Risco";
    }
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    validate(nome, coren, setor, turno, null);

    Enfermeiro e = new Enfermeiro();
    e.setNome(nome);
    e.setCoren(coren);
    e.setSetor(setor);
    e.setTurno(turno);
    e.setAtendimento(atendimento);
    e.setAtivo(ativo);
    e.setAtualizadoEm(Instant.now().toString());
    Enfermeiro saved = enfermeiroRepository.save(e);

    auditService.recordCurrent("CREATE", "enfermeiros", saved.getId(), "Cadastro de enfermeiro (" + nome + " - " + coren + ")");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", ClinicDto.enfermeiro(saved)));
  }

  @PutMapping("/{id}")
  @Transactional
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    if (!(body.get("version") instanceof Number versionNum)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do registro é obrigatória.");
    }
    String nome = ClinicValidation.safe((String) body.get("nome"));
    String coren = ClinicValidation.safe((String) body.get("coren"));
    String setor = ClinicValidation.safe((String) body.get("setor"));
    String turno = ClinicValidation.safe((String) body.get("turno"));
    String atendimento = ClinicValidation.safe((String) body.get("atendimento"));
    if (atendimento.isEmpty()) {
      atendimento = "Triagem e Classificação de Risco";
    }
    boolean ativo = body.get("ativo") == null || Boolean.TRUE.equals(body.get("ativo"));

    Enfermeiro e = enfermeiroRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Enfermeiro não encontrado."));
    if (!e.getVersion().equals(versionNum.longValue())) {
      throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
          "Este enfermeiro foi alterado por outro usuário. Recarregue antes de salvar.", ClinicDto.enfermeiro(e));
    }

    validate(nome, coren, setor, turno, id);

    // Mapeamento explícito nome/coren/setor/turno/atendimento (corrige bug legado de parâmetros trocados)
    e.setNome(nome);
    e.setCoren(coren);
    e.setSetor(setor);
    e.setTurno(turno);
    e.setAtendimento(atendimento);
    e.setAtivo(ativo);
    e.setAtualizadoEm(Instant.now().toString());
    Enfermeiro saved = enfermeiroRepository.saveAndFlush(e);

    auditService.recordCurrent("UPDATE", "enfermeiros", id, "Alteração de enfermeiro (" + nome + " - " + setor + "/" + turno + ")");
    return Map.of("item", ClinicDto.enfermeiro(saved));
  }

  @DeleteMapping("/{id}")
  @Transactional
  public ResponseEntity<Void> delete(@PathVariable Long id) {
    Enfermeiro e = enfermeiroRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Enfermeiro não encontrado."));
    enfermeiroRepository.delete(e);
    auditService.recordCurrent("DELETE", "enfermeiros", id, "Exclusão de enfermeiro (" + e.getNome() + ")");
    return ResponseEntity.noContent().build();
  }

  private void validate(String nome, String coren, String setor, String turno, Long currentId) {
    if (nome.length() < 3 || coren.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nome e COREN são obrigatórios.");
    }
    if (!ClinicValidation.SETORES.contains(setor)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Setor inválido.");
    }
    if (!ClinicValidation.TURNOS.contains(turno)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Turno inválido.");
    }
    enfermeiroRepository.findByCorenIgnoreCase(coren).ifPresent(existing -> {
      if (currentId == null || !existing.getId().equals(currentId)) {
        throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_COREN", "Já existe um enfermeiro cadastrado com este COREN.");
      }
    });
  }
}
