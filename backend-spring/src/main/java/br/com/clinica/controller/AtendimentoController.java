package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Agendamento;
import br.com.clinica.entity.AtestadoMedico;
import br.com.clinica.entity.AtendimentoMedico;
import br.com.clinica.entity.ReceitaMedica;
import br.com.clinica.entity.TriagemEnfermagem;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AgendamentoRepository;
import br.com.clinica.repository.AtestadoMedicoRepository;
import br.com.clinica.repository.AtendimentoMedicoRepository;
import br.com.clinica.repository.ReceitaMedicaRepository;
import br.com.clinica.repository.TriagemEnfermagemRepository;
import br.com.clinica.security.AuthPrincipal;
import br.com.clinica.service.AgendaBroadcastService;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class AtendimentoController {

  private static final Set<String> TIPOS_ATESTADO = Set.of(
      "Afastamento Laboral / Escolar",
      "Repouso Domiciliar",
      "Declaração de Comparecimento",
      "Afastamento para Acompanhamento Familiar");

  private final AgendamentoRepository agendamentoRepository;
  private final TriagemEnfermagemRepository triagemRepository;
  private final AtendimentoMedicoRepository atendimentoRepository;
  private final ReceitaMedicaRepository receitaRepository;
  private final AtestadoMedicoRepository atestadoRepository;
  private final AgendaBroadcastService broadcastService;
  private final AuditService auditService;
  private final ObjectMapper objectMapper;

  public AtendimentoController(
      AgendamentoRepository agendamentoRepository,
      TriagemEnfermagemRepository triagemRepository,
      AtendimentoMedicoRepository atendimentoRepository,
      ReceitaMedicaRepository receitaRepository,
      AtestadoMedicoRepository atestadoRepository,
      AgendaBroadcastService broadcastService,
      AuditService auditService,
      ObjectMapper objectMapper) {
    this.agendamentoRepository = agendamentoRepository;
    this.triagemRepository = triagemRepository;
    this.atendimentoRepository = atendimentoRepository;
    this.receitaRepository = receitaRepository;
    this.atestadoRepository = atestadoRepository;
    this.broadcastService = broadcastService;
    this.auditService = auditService;
    this.objectMapper = objectMapper;
  }

  @GetMapping("/triagens/agendamento/{agendamentoId}")
  public Map<String, Object> getTriagem(@PathVariable Long agendamentoId) {
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    TriagemEnfermagem triagem = triagemRepository.findByAgendamentoId(agendamentoId).orElse(null);
    if (triagem != null) {
      auditService.recordCurrent("VIEW", "triagens_enfermagem", triagem.getId(),
          "Leitura de triagem da enfermagem (" + ag.getPaciente().getNome() + ")");
    }
    Map<String, Object> res = new LinkedHashMap<>();
    res.put("agendamento", ClinicDto.agendamento(ag));
    res.put("triagem", triagem != null ? mapTriagem(triagem) : null);
    return res;
  }

  @GetMapping("/triagens/paciente/{pacienteId}")
  public Map<String, Object> getHistoricoTriagem(@PathVariable Long pacienteId) {
    List<Map<String, Object>> items = triagemRepository
        .findTop10ByPacienteIdOrderByAtualizadoEmDesc(pacienteId)
        .stream()
        .map(this::mapTriagem)
        .toList();
    return Map.of("items", items);
  }

  @PutMapping("/triagens/agendamento/{agendamentoId}")
  @Transactional
  public ResponseEntity<Map<String, Object>> upsertTriagem(
      @PathVariable Long agendamentoId,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));

    String enfNome = ClinicValidation.safe((String) body.get("enfermeiroNome"));
    if (enfNome.isEmpty() && actor != null) {
      enfNome = actor.nomeCompleto();
    }
    if (enfNome.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe o nome do profissional de enfermagem.");
    }

    Integer paSis = parseInteger(body.get("paSistolica"));
    Integer paDia = parseInteger(body.get("paDiastolica"));
    Double temp = parseDouble(body.get("temperatura"));
    Integer glicemia = parseInteger(body.get("glicemia"));
    String glicemiaCtx = ClinicValidation.safe((String) body.get("glicemiaContexto"));
    if (!ClinicValidation.CONTEXTO_GLICEMIA.contains(glicemiaCtx)) {
      glicemiaCtx = "Aleatória";
    }
    Integer fc = parseInteger(body.get("frequenciaCardiaca"));
    Integer fr = parseInteger(body.get("frequenciaRespiratoria"));
    Integer spo2 = parseInteger(body.get("saturacaoO2"));
    if (spo2 != null && (spo2 < 30 || spo2 > 100)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "A saturação de O₂ deve estar entre 30% e 100%.");
    }
    Double peso = parseDouble(body.get("pesoKg"));
    Double altura = parseDouble(body.get("alturaCm"));
    Integer dor = parseInteger(body.get("escalaDor"));
    if (dor != null && (dor < 0 || dor > 10)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "A escala de dor (EVA) deve estar entre 0 e 10.");
    }
    String risco = ClinicValidation.safe((String) body.get("classificacaoRisco"));
    if (!ClinicValidation.CLASSIFICACAO_RISCO.contains(risco)) {
      risco = "Pouco Urgente";
    }

    List<String> sintomas = new ArrayList<>();
    if (body.get("sintomas") instanceof List<?> rawList) {
      for (Object s : rawList) {
        String str = ClinicValidation.safe(s == null ? "" : String.valueOf(s));
        if (!str.isEmpty()) sintomas.add(str);
      }
    }

    String ts = Instant.now().toString();
    TriagemEnfermagem existing = triagemRepository.findByAgendamentoId(agendamentoId).orElse(null);
    boolean isNew = existing == null;
    TriagemEnfermagem t;
    if (isNew) {
      t = new TriagemEnfermagem();
      t.setAgendamento(ag);
      t.setPaciente(ag.getPaciente());
    } else {
      Long version = parseLong(body.get("version"));
      if (version == null) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão da triagem é obrigatória.");
      }
      if (!existing.getVersion().equals(version)) {
        throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
            "Esta triagem foi alterada por outro profissional. Recarregue os dados atuais antes de salvar.",
            mapTriagem(existing));
      }
      t = existing;
    }

    t.setPacienteNome(ag.getPaciente().getNome());
    t.setEnfermeiroNome(enfNome);
    t.setEnfermeiroCoren(ClinicValidation.safe((String) body.get("enfermeiroCoren")));
    t.setPaSistolica(paSis);
    t.setPaDiastolica(paDia);
    t.setTemperatura(temp);
    t.setGlicemia(glicemia);
    t.setGlicemiaContexto(glicemiaCtx);
    t.setFrequenciaCardiaca(fc);
    t.setFrequenciaRespiratoria(fr);
    t.setSaturacaoO2(spo2);
    t.setPesoKg(peso);
    t.setAlturaCm(altura);
    t.setEscalaDor(dor);
    t.setClassificacaoRisco(risco);
    t.setSintomasJson(writeJson(sintomas));
    t.setOutrosSintomas(ClinicValidation.safe((String) body.get("outrosSintomas")));
    t.setAlergiasConhecidas(ClinicValidation.safe((String) body.get("alergiasConhecidas")));
    t.setAnotacoesEnfermagem(ClinicValidation.safe((String) body.get("anotacoesEnfermagem")));
    t.setAtualizadoEm(ts);

    TriagemEnfermagem saved = triagemRepository.saveAndFlush(t);

    boolean iniciar = Boolean.TRUE.equals(body.get("iniciarAtendimento"));
    if (iniciar && ("Agendado".equals(ag.getStatus()) || "Confirmado".equals(ag.getStatus()))) {
      ag.setStatus("Em Atendimento");
      ag.setAtualizadoEm(ts);
      agendamentoRepository.saveAndFlush(ag);
    }

    auditService.recordCurrent(isNew ? "CREATE" : "UPDATE", "triagens_enfermagem", saved.getId(),
        "Triagem registrada para " + ag.getPaciente().getNome() + " (" + risco + ")");
    broadcastService.broadcast(iniciar ? "status_changed" : "updated", agendamentoId,
        actor != null ? actor.nomeCompleto() : "Sistema");

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("item", mapTriagem(saved));
    out.put("agendamento", ClinicDto.agendamento(ag));
    return ResponseEntity.status(isNew ? HttpStatus.CREATED : HttpStatus.OK).body(out);
  }

  @GetMapping("/atendimentos")
  public Map<String, Object> listAtendimentos(
      @RequestParam(defaultValue = "") String q,
      @RequestParam(required = false) Long pacienteId,
      @RequestParam(required = false) Long medicoId,
      @RequestParam(defaultValue = "") String dataInicio,
      @RequestParam(defaultValue = "") String dataFim,
      @RequestParam(defaultValue = "1") int page,
      @RequestParam(defaultValue = "30") int pageSize) {
    int safePage = Math.max(1, page);
    int safeSize = Math.min(100, Math.max(1, pageSize));
    String trimmedQ = ClinicValidation.safe(q);
    String digits = ClinicValidation.onlyDigits(trimmedQ);
    String safeDataInicio = ClinicValidation.isValidIsoDate(ClinicValidation.safe(dataInicio))
        ? ClinicValidation.safe(dataInicio) : null;
    String safeDataFim = ClinicValidation.isValidIsoDate(ClinicValidation.safe(dataFim))
        ? ClinicValidation.safe(dataFim) : null;

    Page<AtendimentoMedico> result = atendimentoRepository.searchAtendimentos(
        trimmedQ,
        digits,
        pacienteId,
        medicoId,
        safeDataInicio,
        safeDataFim,
        PageRequest.of(safePage - 1, safeSize));

    auditService.recordCurrent("VIEW", "atendimentos_medicos", null,
        trimmedQ.isEmpty()
            ? "Consulta à lista geral de atendimentos médicos"
            : "Pesquisa de atendimentos médicos (" + trimmedQ + ")");

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("items", result.getContent().stream().map(this::mapAtendimento).toList());
    res.put("total", result.getTotalElements());
    res.put("page", safePage);
    res.put("pageSize", safeSize);
    return res;
  }

  @GetMapping("/atendimentos/agendamento/{agendamentoId}")
  public Map<String, Object> getAtendimento(@PathVariable Long agendamentoId) {
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));
    TriagemEnfermagem triagem = triagemRepository.findByAgendamentoId(agendamentoId).orElse(null);
    AtendimentoMedico atendimento = atendimentoRepository.findByAgendamentoId(agendamentoId).orElse(null);

    List<Map<String, Object>> historicoReceitas = receitaRepository
        .findTop5ByPacienteIdAndAgendamentoIdNotOrderByIdDesc(ag.getPaciente().getId(), agendamentoId)
        .stream()
        .map(this::mapReceita)
        .toList();

    List<Map<String, Object>> historicoAtendimentos = atendimentoRepository
        .findTop25ByPacienteIdAndAgendamentoIdNotOrderByIdDesc(ag.getPaciente().getId(), agendamentoId)
        .stream()
        .map(this::mapAtendimento)
        .toList();

    auditService.recordCurrent("VIEW", "atendimentos_medicos", atendimento != null ? atendimento.getId() : null,
        "Acesso ao caso clínico do paciente (" + ag.getPaciente().getNome() + ")");

    Map<String, Object> res = new LinkedHashMap<>();
    res.put("agendamento", ClinicDto.agendamento(ag));
    res.put("triagem", triagem != null ? mapTriagem(triagem) : null);
    res.put("atendimento", atendimento != null ? mapAtendimento(atendimento) : null);
    res.put("historicoReceitas", historicoReceitas);
    res.put("historicoAtendimentos", historicoAtendimentos);
    return res;
  }

  @PutMapping("/atendimentos/agendamento/{agendamentoId}")
  @Transactional
  public ResponseEntity<Map<String, Object>> upsertAtendimento(
      @PathVariable Long agendamentoId,
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));

    String anamnese = ClinicValidation.safe((String) body.get("anamnese"));
    String exameFisico = ClinicValidation.safe((String) body.get("exameFisico"));
    String hipotese = ClinicValidation.safe((String) body.get("hipoteseDiagnostica"));
    String cid10 = ClinicValidation.safe((String) body.get("cid10")).toUpperCase(Locale.ROOT);
    if (cid10.length() > 12) cid10 = cid10.substring(0, 12);
    String conduta = ClinicValidation.safe((String) body.get("conduta"));
    boolean finalizar = Boolean.TRUE.equals(body.get("finalizarConsulta"));

    if (anamnese.isEmpty() && conduta.isEmpty() && hipotese.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION",
          "Preencha ao menos a anamnese, hipótese diagnóstica ou conduta médica.");
    }

    String ts = Instant.now().toString();
    AtendimentoMedico existing = atendimentoRepository.findByAgendamentoId(agendamentoId).orElse(null);
    boolean isNew = existing == null;
    AtendimentoMedico am;
    if (isNew) {
      am = new AtendimentoMedico();
      am.setAgendamento(ag);
      am.setPaciente(ag.getPaciente());
      am.setMedico(ag.getMedico());
    } else {
      Long version = parseLong(body.get("version"));
      if (version == null) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Versão do atendimento é obrigatória.");
      }
      if (!existing.getVersion().equals(version)) {
        throw new ApiException(HttpStatus.CONFLICT, "CONFLICT",
            "Este atendimento médico foi atualizado em outra aba/dispositivo. Recarregue antes de salvar.",
            mapAtendimento(existing));
      }
      am = existing;
    }

    am.setPacienteNome(ag.getPaciente().getNome());
    am.setAnamnese(anamnese);
    am.setExameFisico(exameFisico);
    am.setHipoteseDiagnostica(hipotese);
    am.setCid10(cid10);
    am.setConduta(conduta);
    am.setAtualizadoEm(ts);
    AtendimentoMedico saved = atendimentoRepository.saveAndFlush(am);

    if (finalizar) {
      ag.setStatus("Concluído");
      ag.setAtualizadoEm(ts);
      agendamentoRepository.saveAndFlush(ag);
    } else if (isNew && ("Agendado".equals(ag.getStatus()) || "Confirmado".equals(ag.getStatus()))) {
      ag.setStatus("Em Atendimento");
      ag.setAtualizadoEm(ts);
      agendamentoRepository.saveAndFlush(ag);
    }

    auditService.recordCurrent(isNew ? "CREATE" : "UPDATE", "atendimentos_medicos", saved.getId(),
        "Atendimento médico registrado (" + ag.getPaciente().getNome() + ")");
    broadcastService.broadcast(finalizar ? "status_changed" : "updated", agendamentoId,
        actor != null ? actor.nomeCompleto() : "Sistema");

    Map<String, Object> out = new LinkedHashMap<>();
    out.put("item", mapAtendimento(saved));
    out.put("agendamento", ClinicDto.agendamento(ag));
    return ResponseEntity.status(isNew ? HttpStatus.CREATED : HttpStatus.OK).body(out);
  }

  @PostMapping("/receitas")
  @Transactional
  public ResponseEntity<Map<String, Object>> createReceita(
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long agendamentoId = parseLong(body.get("agendamentoId"));
    if (agendamentoId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Agendamento inválido para emissão da receita.");
    }
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));

    List<Map<String, String>> itens = new ArrayList<>();
    if (body.get("itens") instanceof List<?> rawItens) {
      for (Object obj : rawItens) {
        if (obj instanceof Map<?, ?> m) {
          String med = ClinicValidation.safe(str(m.get("medicamento")));
          if (!med.isEmpty()) {
            Map<String, String> item = new LinkedHashMap<>();
            item.put("medicamento", med);
            item.put("dosagem", ClinicValidation.safe(str(m.get("dosagem"))));
            String via = ClinicValidation.safe(str(m.get("via")));
            item.put("via", via.isEmpty() ? "Oral" : via);
            item.put("frequencia", ClinicValidation.safe(str(m.get("frequencia"))));
            item.put("duracao", ClinicValidation.safe(str(m.get("duracao"))));
            item.put("observacoes", ClinicValidation.safe(str(m.get("observacoes"))));
            itens.add(item);
          }
        }
      }
    }
    if (itens.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Inclua pelo menos um medicamento na receita.");
    }

    String ts = Instant.now().toString();
    AtendimentoMedico am = atendimentoRepository.findByAgendamentoId(agendamentoId).orElseGet(() -> {
      AtendimentoMedico created = new AtendimentoMedico();
      created.setAgendamento(ag);
      created.setPaciente(ag.getPaciente());
      created.setPacienteNome(ag.getPaciente().getNome());
      created.setMedico(ag.getMedico());
      created.setAnamnese(ag.getMotivo());
      created.setConduta("Prescrição emitida em atendimento");
      created.setAtualizadoEm(ts);
      return atendimentoRepository.saveAndFlush(created);
    });

    int validade = 30;
    Integer valParsed = parseInteger(body.get("validadeDias"));
    if (valParsed != null) {
      validade = Math.min(180, Math.max(1, valParsed));
    }

    ReceitaMedica rec = new ReceitaMedica();
    rec.setAtendimento(am);
    rec.setAgendamento(ag);
    rec.setPaciente(ag.getPaciente());
    rec.setPacienteNome(ag.getPaciente().getNome());
    rec.setMedico(ag.getMedico());
    rec.setItensJson(writeJson(itens));
    rec.setOrientacoesGerais(ClinicValidation.safe((String) body.get("orientacoesGerais")));
    rec.setValidadeDias(validade);
    rec.setAtualizadoEm(ts);
    ReceitaMedica saved = receitaRepository.saveAndFlush(rec);

    auditService.recordCurrent("CREATE", "receitas_medicas", saved.getId(),
        "Receita emitida para " + ag.getPaciente().getNome() + " (" + itens.size() + " medicamento(s))");
    broadcastService.broadcast("updated", agendamentoId, actor != null ? actor.nomeCompleto() : "Sistema");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", mapReceita(saved)));
  }

  @PostMapping("/receitas/{id}/registrar-acao")
  @Transactional
  public Map<String, Object> registerReceitaAction(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body) {
    String tipo = ClinicValidation.safe((String) body.get("tipo")).toUpperCase(Locale.ROOT);
    if (!"IMPRESSAO".equals(tipo) && !"WHATSAPP".equals(tipo)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Ação de receita inválida.");
    }
    ReceitaMedica rec = receitaRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Receita médica não encontrada."));

    String ts = Instant.now().toString();
    if ("IMPRESSAO".equals(tipo)) {
      rec.setImpressoEm(ts);
    } else {
      rec.setEnviadoWhatsappEm(ts);
    }
    rec.setAtualizadoEm(ts);
    ReceitaMedica saved = receitaRepository.saveAndFlush(rec);

    auditService.recordCurrent("EXPORT", "receitas_medicas", id,
        "IMPRESSAO".equals(tipo)
            ? "Impressão / PDF de receita médica #" + id + " (" + rec.getPaciente().getNome() + ")"
            : "Envio de receita médica #" + id + " via WhatsApp (" + rec.getPaciente().getNome() + ")");
    return Map.of("item", mapReceita(saved));
  }

  @PostMapping("/atestados")
  @Transactional
  public ResponseEntity<Map<String, Object>> createAtestado(
      @RequestBody Map<String, Object> body,
      @AuthenticationPrincipal AuthPrincipal actor) {
    Long agendamentoId = parseLong(body.get("agendamentoId"));
    if (agendamentoId == null) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Agendamento inválido para emissão do atestado.");
    }
    Agendamento ag = agendamentoRepository.findById(agendamentoId)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Agendamento não encontrado."));

    String tipo = ClinicValidation.safe((String) body.get("tipo"));
    if (!TIPOS_ATESTADO.contains(tipo)) {
      tipo = "Afastamento Laboral / Escolar";
    }
    String dataInicio = ClinicValidation.safe((String) body.get("dataInicio"));
    if (!ClinicValidation.isValidIsoDate(dataInicio)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe uma data inicial válida para o atestado.");
    }
    String textoAtestado = ClinicValidation.safe((String) body.get("textoAtestado"));
    if (textoAtestado.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Informe o texto do atestado médico.");
    }

    int diasAfastamento = 1;
    if (!"Declaração de Comparecimento".equals(tipo)) {
      Integer diasParsed = parseInteger(body.get("diasAfastamento"));
      if (diasParsed == null || diasParsed < 1 || diasParsed > 180) {
        throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Os dias de afastamento devem estar entre 1 e 180 dias.");
      }
      diasAfastamento = diasParsed;
    }

    boolean incluirCid = Boolean.TRUE.equals(body.get("incluirCid"));
    boolean autorizacaoPacienteCid = Boolean.TRUE.equals(body.get("autorizacaoPacienteCid"));
    String cid10 = ClinicValidation.safe((String) body.get("cid10")).toUpperCase(Locale.ROOT);
    if (cid10.length() > 12) cid10 = cid10.substring(0, 12);

    if (incluirCid && !autorizacaoPacienteCid) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION",
          "Conforme Resolução CFM nº 1.658/2002, o CID-10 só pode constar no atestado mediante autorização expressa do paciente.");
    }
    if (incluirCid && cid10.isEmpty()) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION",
          "Informe o código CID-10 para incluí-lo no atestado médico.");
    }

    String dataRetorno = "Declaração de Comparecimento".equals(tipo)
        ? dataInicio
        : LocalDate.parse(dataInicio).plusDays(diasAfastamento).toString();
    String ts = Instant.now().toString();

    AtendimentoMedico am = atendimentoRepository.findByAgendamentoId(agendamentoId).orElseGet(() -> {
      AtendimentoMedico created = new AtendimentoMedico();
      created.setAgendamento(ag);
      created.setPaciente(ag.getPaciente());
      created.setPacienteNome(ag.getPaciente().getNome());
      created.setMedico(ag.getMedico());
      created.setAnamnese(ag.getMotivo());
      created.setConduta("Atestado médico emitido em atendimento");
      created.setAtualizadoEm(ts);
      return atendimentoRepository.saveAndFlush(created);
    });

    AtestadoMedico atest = new AtestadoMedico();
    atest.setAtendimento(am);
    atest.setAgendamento(ag);
    atest.setPaciente(ag.getPaciente());
    atest.setPacienteNome(ag.getPaciente().getNome());
    atest.setMedico(ag.getMedico());
    atest.setTipo(tipo);
    atest.setDataInicio(dataInicio);
    atest.setDiasAfastamento(diasAfastamento);
    atest.setDataRetorno(dataRetorno);
    atest.setHorarioInicio(ClinicValidation.safe((String) body.get("horarioInicio")));
    atest.setHorarioFim(ClinicValidation.safe((String) body.get("horarioFim")));
    atest.setCid10(cid10);
    atest.setIncluirCid(incluirCid);
    atest.setAutorizacaoPacienteCid(autorizacaoPacienteCid);
    atest.setTextoAtestado(textoAtestado);
    atest.setObservacoes(ClinicValidation.safe((String) body.get("observacoes")));
    atest.setAtualizadoEm(ts);
    AtestadoMedico saved = atestadoRepository.saveAndFlush(atest);

    auditService.recordCurrent("CREATE", "atestados_medicos", saved.getId(),
        tipo + " emitido para " + ag.getPaciente().getNome() + " (" + diasAfastamento + " dia(s))");
    broadcastService.broadcast("updated", agendamentoId, actor != null ? actor.nomeCompleto() : "Sistema");
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("item", mapAtestado(saved)));
  }

  @PostMapping("/atestados/{id}/registrar-acao")
  @Transactional
  public Map<String, Object> registerAtestadoAction(
      @PathVariable Long id,
      @RequestBody Map<String, Object> body) {
    String tipo = ClinicValidation.safe((String) body.get("tipo")).toUpperCase(Locale.ROOT);
    if (!"IMPRESSAO".equals(tipo) && !"WHATSAPP".equals(tipo)) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Ação de atestado inválida.");
    }
    AtestadoMedico atest = atestadoRepository.findById(id)
        .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Atestado médico não encontrado."));

    String ts = Instant.now().toString();
    if ("IMPRESSAO".equals(tipo)) {
      atest.setImpressoEm(ts);
    } else {
      atest.setEnviadoWhatsappEm(ts);
    }
    atest.setAtualizadoEm(ts);
    AtestadoMedico saved = atestadoRepository.saveAndFlush(atest);

    auditService.recordCurrent("EXPORT", "atestados_medicos", id,
        "IMPRESSAO".equals(tipo)
            ? "Impressão / PDF de atestado médico #" + id + " (" + atest.getPaciente().getNome() + ")"
            : "Envio de atestado médico #" + id + " via WhatsApp (" + atest.getPaciente().getNome() + ")");
    return Map.of("item", mapAtestado(saved));
  }

  private Map<String, Object> mapTriagem(TriagemEnfermagem t) {
    String pacienteNome = (t.getPacienteNome() != null && !t.getPacienteNome().isBlank())
        ? t.getPacienteNome()
        : t.getPaciente().getNome();

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", t.getId());
    map.put("agendamentoId", t.getAgendamento().getId());
    map.put("pacienteId", t.getPaciente().getId());
    map.put("pacienteNome", pacienteNome);
    map.put("enfermeiroNome", t.getEnfermeiroNome());
    map.put("enfermeiroCoren", t.getEnfermeiroCoren());
    map.put("paSistolica", t.getPaSistolica());
    map.put("paDiastolica", t.getPaDiastolica());
    map.put("temperatura", t.getTemperatura());
    map.put("glicemia", t.getGlicemia());
    map.put("glicemiaContexto", t.getGlicemiaContexto());
    map.put("frequenciaCardiaca", t.getFrequenciaCardiaca());
    map.put("frequenciaRespiratoria", t.getFrequenciaRespiratoria());
    map.put("saturacaoO2", t.getSaturacaoO2());
    map.put("pesoKg", t.getPesoKg());
    map.put("alturaCm", t.getAlturaCm());
    map.put("escalaDor", t.getEscalaDor());
    map.put("classificacaoRisco", t.getClassificacaoRisco());
    map.put("sintomas", readJsonList(t.getSintomasJson(), new TypeReference<List<String>>() {}));
    map.put("outrosSintomas", t.getOutrosSintomas());
    map.put("alergiasConhecidas", t.getAlergiasConhecidas());
    map.put("anotacoesEnfermagem", t.getAnotacoesEnfermagem());
    map.put("version", t.getVersion());
    map.put("criadoEm", t.getCriadoEm());
    map.put("atualizadoEm", t.getAtualizadoEm());
    return map;
  }

  private Map<String, Object> mapAtendimento(AtendimentoMedico am) {
    String pacienteNome = (am.getPacienteNome() != null && !am.getPacienteNome().isBlank())
        ? am.getPacienteNome()
        : am.getPaciente().getNome();
    String classificacaoRisco = triagemRepository.findByAgendamentoId(am.getAgendamento().getId())
        .map(TriagemEnfermagem::getClassificacaoRisco)
        .orElse(null);

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", am.getId());
    map.put("agendamentoId", am.getAgendamento().getId());
    map.put("pacienteId", am.getPaciente().getId());
    map.put("pacienteNome", pacienteNome);
    map.put("pacienteCpf", ClinicValidation.formatCpf(am.getPaciente().getCpf()));
    map.put("pacienteCelular", am.getPaciente().getTelCelular() == null ? "" : am.getPaciente().getTelCelular());
    map.put("medicoId", am.getMedico().getId());
    map.put("medicoNome", am.getMedico().getNome());
    map.put("medicoCrm", am.getMedico().getCrm());
    map.put("medicoEspecialidade", am.getMedico().getEspecialidade());
    map.put("dataAgendamento", am.getAgendamento().getDataAgendamento());
    map.put("horario", am.getAgendamento().getHorario());
    map.put("statusAgendamento", am.getAgendamento().getStatus());
    map.put("classificacaoRisco", classificacaoRisco);
    map.put("anamnese", am.getAnamnese());
    map.put("exameFisico", am.getExameFisico());
    map.put("hipoteseDiagnostica", am.getHipoteseDiagnostica());
    map.put("cid10", am.getCid10());
    map.put("conduta", am.getConduta());
    map.put("version", am.getVersion());
    map.put("criadoEm", am.getCriadoEm());
    map.put("atualizadoEm", am.getAtualizadoEm());
    map.put("receitas", receitaRepository.findByAtendimentoIdOrderByIdDesc(am.getId()).stream()
        .map(this::mapReceita).toList());
    map.put("atestados", atestadoRepository.findByAtendimentoIdOrderByIdDesc(am.getId()).stream()
        .map(this::mapAtestado).toList());
    return map;
  }

  private Map<String, Object> mapReceita(ReceitaMedica r) {
    String pacienteNome = (r.getPacienteNome() != null && !r.getPacienteNome().isBlank())
        ? r.getPacienteNome()
        : r.getPaciente().getNome();
    String celular = r.getPaciente().getTelCelular() == null ? "" : r.getPaciente().getTelCelular();
    String tel = !celular.isBlank() ? celular : r.getPaciente().getTelResidencial();

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", r.getId());
    map.put("atendimentoId", r.getAtendimento().getId());
    map.put("agendamentoId", r.getAgendamento().getId());
    map.put("pacienteId", r.getPaciente().getId());
    map.put("pacienteNome", pacienteNome);
    map.put("pacienteCpf", ClinicValidation.formatCpf(r.getPaciente().getCpf()));
    map.put("pacienteTelefone", tel == null ? "" : tel);
    map.put("pacienteCelular", celular);
    map.put("medicoId", r.getMedico().getId());
    map.put("medicoNome", r.getMedico().getNome());
    map.put("medicoCrm", r.getMedico().getCrm());
    map.put("medicoEspecialidade", r.getMedico().getEspecialidade());
    map.put("itens", readJsonList(r.getItensJson(), new TypeReference<List<Map<String, String>>>() {}));
    map.put("orientacoesGerais", r.getOrientacoesGerais());
    map.put("validadeDias", r.getValidadeDias());
    map.put("enviadoWhatsappEm", r.getEnviadoWhatsappEm());
    map.put("impressoEm", r.getImpressoEm());
    map.put("criadoEm", r.getCriadoEm());
    map.put("atualizadoEm", r.getAtualizadoEm());
    return map;
  }

  private Map<String, Object> mapAtestado(AtestadoMedico a) {
    String pacienteNome = (a.getPacienteNome() != null && !a.getPacienteNome().isBlank())
        ? a.getPacienteNome()
        : a.getPaciente().getNome();
    String celular = a.getPaciente().getTelCelular() == null ? "" : a.getPaciente().getTelCelular();
    String tel = !celular.isBlank() ? celular : a.getPaciente().getTelResidencial();

    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", a.getId());
    map.put("atendimentoId", a.getAtendimento().getId());
    map.put("agendamentoId", a.getAgendamento().getId());
    map.put("pacienteId", a.getPaciente().getId());
    map.put("pacienteNome", pacienteNome);
    map.put("pacienteCpf", ClinicValidation.formatCpf(a.getPaciente().getCpf()));
    map.put("pacienteTelefone", tel == null ? "" : tel);
    map.put("pacienteCelular", celular);
    map.put("medicoId", a.getMedico().getId());
    map.put("medicoNome", a.getMedico().getNome());
    map.put("medicoCrm", a.getMedico().getCrm());
    map.put("medicoEspecialidade", a.getMedico().getEspecialidade());
    map.put("tipo", a.getTipo());
    map.put("dataInicio", a.getDataInicio());
    map.put("diasAfastamento", a.getDiasAfastamento());
    map.put("dataRetorno", a.getDataRetorno());
    map.put("horarioInicio", a.getHorarioInicio());
    map.put("horarioFim", a.getHorarioFim());
    map.put("cid10", a.getCid10());
    map.put("incluirCid", Boolean.TRUE.equals(a.getIncluirCid()));
    map.put("autorizacaoPacienteCid", Boolean.TRUE.equals(a.getAutorizacaoPacienteCid()));
    map.put("textoAtestado", a.getTextoAtestado());
    map.put("observacoes", a.getObservacoes());
    map.put("enviadoWhatsappEm", a.getEnviadoWhatsappEm());
    map.put("impressoEm", a.getImpressoEm());
    map.put("criadoEm", a.getCriadoEm());
    map.put("atualizadoEm", a.getAtualizadoEm());
    return map;
  }

  private String writeJson(Object val) {
    try {
      return objectMapper.writeValueAsString(val);
    } catch (Exception ex) {
      return "[]";
    }
  }

  private <T> List<T> readJsonList(String raw, TypeReference<List<T>> typeRef) {
    try {
      return objectMapper.readValue(raw == null ? "[]" : raw, typeRef);
    } catch (Exception ex) {
      return List.of();
    }
  }

  private static String str(Object o) {
    return o == null ? "" : String.valueOf(o);
  }

  private static Long parseLong(Object val) {
    if (val instanceof Number n && n.longValue() > 0) return n.longValue();
    return null;
  }

  private static Integer parseInteger(Object val) {
    if (val == null) return null;
    if (val instanceof Number n) return (int) Math.round(n.doubleValue());
    String s = String.valueOf(val).trim().replace(",", ".");
    if (s.isEmpty()) return null;
    try {
      return (int) Math.round(Double.parseDouble(s));
    } catch (NumberFormatException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Há valores numéricos inválidos nas aferições.");
    }
  }

  private static Double parseDouble(Object val) {
    if (val == null) return null;
    if (val instanceof Number n) return Math.round(n.doubleValue() * 10.0) / 10.0;
    String s = String.valueOf(val).trim().replace(",", ".");
    if (s.isEmpty()) return null;
    try {
      return Math.round(Double.parseDouble(s) * 10.0) / 10.0;
    } catch (NumberFormatException ex) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "Há valores numéricos inválidos nas aferições.");
    }
  }
}
