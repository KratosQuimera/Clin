package br.com.clinica.controller;

import br.com.clinica.dto.ClinicDto;
import br.com.clinica.entity.Agendamento;
import br.com.clinica.exception.ApiException;
import br.com.clinica.repository.AgendamentoRepository;
import br.com.clinica.repository.EnfermeiroRepository;
import br.com.clinica.repository.MedicoRepository;
import br.com.clinica.repository.PacienteRepository;
import br.com.clinica.service.AuditService;
import br.com.clinica.util.ClinicValidation;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

@RestController
@RequestMapping("/api")
public class DashboardRelatorioController {

  private final AgendamentoRepository agendamentoRepository;
  private final PacienteRepository pacienteRepository;
  private final MedicoRepository medicoRepository;
  private final EnfermeiroRepository enfermeiroRepository;
  private final AuditService auditService;
  private final RestClient restClient = RestClient.create();

  public DashboardRelatorioController(
      AgendamentoRepository agendamentoRepository,
      PacienteRepository pacienteRepository,
      MedicoRepository medicoRepository,
      EnfermeiroRepository enfermeiroRepository,
      AuditService auditService) {
    this.agendamentoRepository = agendamentoRepository;
    this.pacienteRepository = pacienteRepository;
    this.medicoRepository = medicoRepository;
    this.enfermeiroRepository = enfermeiroRepository;
    this.auditService = auditService;
  }

  @GetMapping("/dashboard")
  public Map<String, Object> dashboard() {
    String hoje = LocalDate.now().toString();
    List<Agendamento> hojeList = agendamentoRepository.findFiltered(hoje, hoje, null, null, null);
    List<Agendamento> proximos = agendamentoRepository.findFiltered(hoje, null, null, null, null).stream()
        .filter(a -> List.of("Agendado", "Confirmado", "Em Atendimento").contains(a.getStatus()))
        .limit(8)
        .toList();

    Map<String, Object> resumo = new LinkedHashMap<>();
    resumo.put("dataHoje", hoje);
    resumo.put("totalHoje", hojeList.stream().filter(c -> !"Cancelado".equals(c.getStatus())).count());
    resumo.put("agendadosHoje", hojeList.stream().filter(c -> "Agendado".equals(c.getStatus())).count());
    resumo.put("confirmadosHoje", hojeList.stream().filter(c -> "Confirmado".equals(c.getStatus())).count());
    resumo.put("emAtendimentoHoje", hojeList.stream().filter(c -> "Em Atendimento".equals(c.getStatus())).count());
    resumo.put("concluidosHoje", hojeList.stream().filter(c -> "Concluído".equals(c.getStatus())).count());
    resumo.put("canceladosHoje", hojeList.stream().filter(c -> "Cancelado".equals(c.getStatus())).count());
    resumo.put("totalPacientes", pacienteRepository.count());
    resumo.put("totalMedicos", medicoRepository.findAll().stream().filter(m -> m.isAtivo()).count());
    resumo.put("totalEnfermeiros", enfermeiroRepository.findAll().stream().filter(e -> e.isAtivo()).count());

    return Map.of(
        "resumoHoje", resumo,
        "consultasHoje", hojeList.stream().map(ClinicDto::agendamento).toList(),
        "proximosHorarios", proximos.stream().map(ClinicDto::agendamento).toList()
    );
  }

  @GetMapping("/busca")
  public Map<String, Object> globalSearch(@RequestParam(defaultValue = "") String q) {
    String term = ClinicValidation.safe(q).toLowerCase(Locale.ROOT);
    if (term.isEmpty()) {
      return Map.of("pacientes", List.of(), "medicos", List.of(), "agendamentos", List.of());
    }
    String digits = ClinicValidation.onlyDigits(term);
    var pacientes = pacienteRepository.findAll().stream()
        .filter(p -> p.getNome().toLowerCase(Locale.ROOT).contains(term)
            || (!digits.isEmpty() && p.getCpf().contains(digits)))
        .limit(5)
        .map(ClinicDto::paciente)
        .toList();

    var medicos = medicoRepository.findAll().stream()
        .filter(m -> m.getNome().toLowerCase(Locale.ROOT).contains(term)
            || m.getCrm().toLowerCase(Locale.ROOT).contains(term)
            || m.getEspecialidade().toLowerCase(Locale.ROOT).contains(term)
            || m.getAtendimento().toLowerCase(Locale.ROOT).contains(term))
        .limit(5)
        .map(ClinicDto::medico)
        .toList();

    var agendamentos = agendamentoRepository.findFiltered(null, null, null, null, null).stream()
        .filter(a -> a.getPaciente().getNome().toLowerCase(Locale.ROOT).contains(term)
            || a.getMedico().getNome().toLowerCase(Locale.ROOT).contains(term)
            || a.getMotivo().toLowerCase(Locale.ROOT).contains(term))
        .limit(5)
        .map(ClinicDto::agendamento)
        .toList();

    return Map.of("pacientes", pacientes, "medicos", medicos, "agendamentos", agendamentos);
  }

  @GetMapping("/cep/{cep}")
  public Map<String, Object> lookupCep(@PathVariable String cep) {
    String digits = ClinicValidation.onlyDigits(cep);
    if (!digits.matches("\\d{8}")) {
      throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION", "CEP inválido. Informe 8 dígitos.");
    }
    try {
      @SuppressWarnings("unchecked")
      Map<String, Object> data = restClient.get()
          .uri("https://viacep.com.br/ws/" + digits + "/json/")
          .retrieve()
          .body(Map.class);
      if (data == null || Boolean.TRUE.equals(data.get("erro"))) {
        throw new ApiException(HttpStatus.NOT_FOUND, "CEP_NOT_FOUND", "CEP não encontrado.");
      }
      return Map.of(
          "cep", ClinicValidation.formatCep(digits),
          "rua", String.valueOf(data.getOrDefault("logradouro", "")),
          "complemento", String.valueOf(data.getOrDefault("complemento", "")),
          "bairro", String.valueOf(data.getOrDefault("bairro", "")),
          "cidade", String.valueOf(data.getOrDefault("localidade", "")),
          "uf", String.valueOf(data.getOrDefault("uf", ""))
      );
    } catch (ApiException ex) {
      throw ex;
    } catch (Exception ex) {
      throw new ApiException(HttpStatus.GATEWAY_TIMEOUT, "VIACEP_TIMEOUT",
          "Não foi possível consultar o CEP automaticamente. Preencha o endereço manualmente.");
    }
  }

  @GetMapping("/relatorios/agendamentos")
  public Map<String, Object> report(
      @RequestParam(required = false) String dataInicio,
      @RequestParam(required = false) String dataFim,
      @RequestParam(required = false) Long medicoId,
      @RequestParam(required = false) Long pacienteId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String especialidade) {
    List<Agendamento> list = queryReport(dataInicio, dataFim, medicoId, pacienteId, status, especialidade);
    Map<String, Long> porStatus = new LinkedHashMap<>();
    for (String st : ClinicValidation.STATUS_AGENDAMENTO) {
      porStatus.put(st, list.stream().filter(a -> st.equals(a.getStatus())).count());
    }
    return Map.of(
        "items", list.stream().map(ClinicDto::agendamento).toList(),
        "resumo", Map.of("total", list.size(), "porStatus", porStatus)
    );
  }

  @GetMapping(value = "/relatorios/agendamentos/csv", produces = "text/csv; charset=UTF-8")
  public ResponseEntity<byte[]> exportCsv(
      @RequestParam(required = false) String dataInicio,
      @RequestParam(required = false) String dataFim,
      @RequestParam(required = false) Long medicoId,
      @RequestParam(required = false) Long pacienteId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String especialidade) {
    List<Agendamento> list = queryReport(dataInicio, dataFim, medicoId, pacienteId, status, especialidade);
    auditService.recordCurrent("EXPORT", "relatorios_agendamentos", null,
        "Exportação CSV de " + list.size() + " agendamentos");

    StringBuilder sb = new StringBuilder("\uFEFF");
    sb.append("ID;Data;Horário;Período;Paciente;CPF;Telefone;Médico;CRM;Especialidade;Status;Motivo\r\n");
    for (Agendamento a : list) {
      String tel = a.getPaciente().getTelCelular().isBlank()
          ? a.getPaciente().getTelResidencial()
          : a.getPaciente().getTelCelular();
      sb.append(csvCell(a.getId())).append(';')
          .append(csvCell(ClinicValidation.formatIsoBr(a.getDataAgendamento()))).append(';')
          .append(csvCell(a.getHorario())).append(';')
          .append(csvCell(a.getPeriodo())).append(';')
          .append(csvCell(a.getPaciente().getNome())).append(';')
          .append(csvCell(ClinicValidation.formatCpf(a.getPaciente().getCpf()))).append(';')
          .append(csvCell(tel)).append(';')
          .append(csvCell(a.getMedico().getNome())).append(';')
          .append(csvCell(a.getMedico().getCrm())).append(';')
          .append(csvCell(a.getMedico().getEspecialidade())).append(';')
          .append(csvCell(a.getStatus())).append(';')
          .append(csvCell(a.getMotivo())).append("\r\n");
    }

    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION,
            "attachment; filename=\"relatorio-agendamentos-" + LocalDate.now() + ".csv\"")
        .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
        .body(sb.toString().getBytes(StandardCharsets.UTF_8));
  }

  @GetMapping(value = "/relatorios/agendamentos/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
  public ResponseEntity<byte[]> exportPdf(
      @RequestParam(required = false) String dataInicio,
      @RequestParam(required = false) String dataFim,
      @RequestParam(required = false) Long medicoId,
      @RequestParam(required = false) Long pacienteId,
      @RequestParam(required = false) String status,
      @RequestParam(required = false) String especialidade) throws Exception {
    List<Agendamento> list = queryReport(dataInicio, dataFim, medicoId, pacienteId, status, especialidade);
    auditService.recordCurrent("EXPORT", "relatorios_agendamentos", null,
        "Exportação PDF (servidor) de " + list.size() + " agendamentos");

    ByteArrayOutputStream out = new ByteArrayOutputStream();
    Document doc = new Document(PageSize.A4.rotate(), 24, 24, 24, 24);
    PdfWriter.getInstance(doc, out);
    doc.open();

    Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, new Color(15, 23, 42));
    Font metaFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(71, 85, 105));
    Font headFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Color.WHITE);
    Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 8, new Color(15, 23, 42));

    doc.add(new Paragraph("Clínica Integrada — Relatório de Agendamentos", titleFont));
    doc.add(new Paragraph("Total de registros: " + list.size() + " | Emissão: " + ClinicValidation.formatIsoBr(LocalDate.now().toString()), metaFont));
    doc.add(new Paragraph(" "));

    PdfPTable table = new PdfPTable(new float[]{1.2f, 0.9f, 2.3f, 1.5f, 2.1f, 1.5f, 1.2f, 2.3f});
    table.setWidthPercentage(100);
    String[] headers = {"Data", "Horário", "Paciente", "CPF", "Médico", "Especialidade", "Status", "Motivo"};
    for (String h : headers) {
      PdfPCell cell = new PdfPCell(new Phrase(h, headFont));
      cell.setBackgroundColor(new Color(13, 148, 136));
      cell.setPadding(5);
      table.addCell(cell);
    }
    for (Agendamento a : list) {
      table.addCell(new Phrase(ClinicValidation.formatIsoBr(a.getDataAgendamento()), cellFont));
      table.addCell(new Phrase(a.getHorario(), cellFont));
      table.addCell(new Phrase(a.getPaciente().getNome(), cellFont));
      table.addCell(new Phrase(ClinicValidation.formatCpf(a.getPaciente().getCpf()), cellFont));
      table.addCell(new Phrase(a.getMedico().getNome(), cellFont));
      table.addCell(new Phrase(a.getMedico().getEspecialidade(), cellFont));
      table.addCell(new Phrase(a.getStatus(), cellFont));
      table.addCell(new Phrase(a.getMotivo(), cellFont));
    }
    doc.add(table);
    doc.close();

    return ResponseEntity.ok()
        .header(HttpHeaders.CONTENT_DISPOSITION,
            "attachment; filename=\"relatorio-agendamentos-" + LocalDate.now() + ".pdf\"")
        .contentType(MediaType.APPLICATION_PDF)
        .body(out.toByteArray());
  }

  @PostMapping("/relatorios/agendamentos/audit-pdf")
  public ResponseEntity<Void> auditClientPdf(@RequestBody(required = false) Map<String, Object> body) {
    int total = body != null && body.get("total") instanceof Number n ? n.intValue() : 0;
    auditService.recordCurrent("EXPORT", "relatorios_agendamentos", null,
        "Exportação PDF de " + total + " agendamentos");
    return ResponseEntity.noContent().build();
  }

  private List<Agendamento> queryReport(
      String dataInicio, String dataFim, Long medicoId, Long pacienteId, String status, String especialidade) {
    String ini = ClinicValidation.isValidIsoDate(dataInicio) ? dataInicio : null;
    String fim = ClinicValidation.isValidIsoDate(dataFim) ? dataFim : null;
    String st = (status != null && !status.isBlank()) ? status.trim() : null;
    String esp = (especialidade != null && !especialidade.isBlank()) ? especialidade.trim() : null;

    return agendamentoRepository.findFiltered(ini, fim, medicoId, pacienteId, st).stream()
        .filter(a -> esp == null || a.getMedico().getEspecialidade().equals(esp))
        .toList();
  }

  private static String csvCell(Object val) {
    String raw = val == null ? "" : String.valueOf(val);
    if (!raw.isEmpty() && "=+-@\t\r".indexOf(raw.charAt(0)) >= 0) {
      raw = "'" + raw;
    }
    return "\"" + raw.replace("\"", "\"\"") + "\"";
  }
}
