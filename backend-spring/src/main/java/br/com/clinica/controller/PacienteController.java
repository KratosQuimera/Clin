package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Paciente;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AgendamentoRepository;
import br.com.clinica.repository.AtestadoMedicoRepository;
import br.com.clinica.repository.AtendimentoMedicoRepository;
import br.com.clinica.repository.PacienteRepository;
import br.com.clinica.repository.ReceitaMedicaRepository;
import br.com.clinica.repository.TriagemEnfermagemRepository;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import java.time.Instant;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pacientes")
public class PacienteController {

  private final PacienteRepository pacienteRepository;
  private final AgendamentoRepository agendamentoRepository;
  private final TriagemEnfermagemRepository triagemRepository;
  private final AtendimentoMedicoRepository atendimentoRepository;
  private final ReceitaMedicaRepository receitaRepository;
  private final AtestadoMedicoRepository atestadoRepository;
  private final AuditService auditService;

  public PacienteController(
      PacienteRepository pacienteRepository,
      AgendamentoRepository agendamentoRepository,
      TriagemEnfermagemRepository triagemRepository,
      AtendimentoMedicoRepository atendimentoRepository,
      ReceitaMedicaRepository receitaRepository,
      AtestadoMedicoRepository atestadoRepository,
      AuditService auditService) {
    this.pacienteRepository = pacienteRepository;
    this.agendamentoRepository = agendamentoRepository;
    this.triagemRepository = triagemRepository;
    this.atendimentoRepository = atendimentoRepository;
    this.receitaRepository = receitaRepository;
    this.atestadoRepository = atestadoRepository;
    this.auditService = auditService;
  }

  @GetMapping
  public Map<String, Object> list(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "10") int pageSize) {
    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    var pageable = PageRequest.of(safePage - 1, safeSize, Sort.by("nome").ascending());
    String trimmed = ClinicValidation.safe(q);
    Page<Paciente> result = trimmed.isEmpty()
        ? pacienteRepository.findAll(pageable)
        : pacienteRepository.findByNomeContainingIgnoreCaseOrCpfContaining(
            trimmed, ClinicValidation.onlyDigits(trimmed).isEmpty() ? trimmed : ClinicValidation.onlyDigits(trimmed), pageable);

    return Map.of(
        "items", result.getContent().stream().map(ClinicDto::paciente).toList(),
        "total", result.getTotalElements(),
        "page", safePage,
        "pageSize", safeSize
    );
  }

  @GetMapping("/{id}")
  public Map<String, Object> getById(@PathVariable Long id) {
    Paciente p = pacienteRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Paciente não encontrado."));
    auditService.recordCurrent("VIEW", "pacientes", id, "Visualização de dados pessoais do paciente (" + p.getNome() + ")");
    return Map.of("item", ClinicDto.paciente(p));
  }

  @PostMapping
  @Transactional
  public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body) {
    Paciente p = new Paciente();
    applyPayload(p, body, null);
    p.setAtualizadoEm(Instant.now().toString());
    Paciente saved = pacienteRepository.save(p);
    auditService.recordCurrent("CREATE", "pacientes", saved.getId(), "Cadastro de paciente (" + saved.getNome() + ")");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", ClinicDto.paciente(saved)));
  }

  @PutMapping("/{id}")
  @Transactional
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    Long version = parseVersion(body.get("version"));
    Paciente p = pacienteRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Paciente não encontrado."));

    if (!p.getVersion().equals(version)) {
      throw new ApiException(
          HttpStatus.CONFLICT,
          "CONFLICT",
          "Este paciente foi alterado por outro usuário enquanto você editava. Recarregue os dados atuais antes de salvar.",
          ClinicDto.paciente(p)
      );
    }

    applyPayload(p, body, id);
    p.setAtualizadoEm(Instant.now().toString());
    Paciente saved = pacienteRepository.saveAndFlush(p);
    triagemRepository.updatePacienteNomeByPacienteId(id, saved.getNome());
    atendimentoRepository.updatePacienteNomeByPacienteId(id, saved.getNome());
    receitaRepository.updatePacienteNomeByPacienteId(id, saved.getNome());
    atestadoRepository.updatePacienteNomeByPacienteId(id, saved.getNome());
    auditService.recordCurrent("UPDATE", "pacientes", id, "Alteração cadastral do paciente (" + saved.getNome() + ")");
    return Map.of("item", ClinicDto.paciente(saved));
  }

  @DeleteMapping("/{id}")
  @Transactional
  public ResponseEntity<Void> delete(@PathVariable Long id) {
    Paciente p = pacienteRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Paciente não encontrado."));
    if (agendamentoRepository.countByPacienteId(id) > 0) {
      throw new ApiException(HttpStatus.CONFLICT, "HAS_DEPENDENCIES",
          "Não é possível excluir paciente que possui agendamentos registrados.");
    }
    pacienteRepository.delete(p);
    auditService.recordCurrent("DELETE", "pacientes", id, "Exclusão de paciente (" + p.getNome() + ")");
    return ResponseEntity.noContent().build();
  }

  private void applyPayload(Paciente p, Map<String, Object> body, Long currentId) {
    String nome = ClinicValidation.safe((String) body.get("nome"));
    String nomeMae = ClinicValidation.safe((String) body.get("nomeMae"));
    String dataNasc = ClinicValidation.safe((String) body.get("dataNascimento"));
    String cpfDigits = ClinicValidation.onlyDigits((String) body.get("cpf"));

    if (nome.length() < 2) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nome do paciente é obrigatório.");
    }
    if (nomeMae.length() < 2) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Nome da mãe é obrigatório.");
    }
    if (!ClinicValidation.isValidIsoDate(dataNasc)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Data de nascimento inválida (use AAAA-MM-DD).");
    }
    if (!ClinicValidation.isValidCpf(cpfDigits)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "CPF inválido. Verifique os dígitos informados.");
    }

    pacienteRepository.findByCpf(cpfDigits).ifPresent(existing -> {
      if (currentId == null || !existing.getId().equals(currentId)) {
        throw new ApiException(HttpStatus.CONFLICT, "DUPLICATE_CPF", "Já existe um paciente cadastrado com este CPF.");
      }
    });

    String uf = ClinicValidation.safe((String) body.get("uf")).toUpperCase();
    if (uf.length() > 2) uf = uf.substring(0, 2);

    p.setNome(nome);
    p.setNomeMae(nomeMae);
    p.setNomePai(ClinicValidation.safe((String) body.get("nomePai")));
    p.setDataNascimento(dataNasc);
    p.setCpf(cpfDigits);
    p.setRg(ClinicValidation.safe((String) body.get("rg")));
    p.setTelResidencial(ClinicValidation.safe((String) body.get("telResidencial")));
    p.setTelCelular(ClinicValidation.safe((String) body.get("telCelular")));
    p.setCep(ClinicValidation.formatCep((String) body.get("cep")));
    p.setRua(ClinicValidation.safe((String) body.get("rua")));
    p.setNumero(ClinicValidation.safe((String) body.get("numero")));
    p.setComplemento(ClinicValidation.safe((String) body.get("complemento")));
    p.setBairro(ClinicValidation.safe((String) body.get("bairro")));
    p.setCidade(ClinicValidation.safe((String) body.get("cidade")));
    p.setUf(uf);
  }

  private static Long parseVersion(Object val) {
    if (val instanceof Number n) return n.longValue();
    throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do registro é obrigatória.");
  }
}
