package br.com.clinica.util;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.regex.Pattern;

public final class ClinicValidation {

  public static final List<String> PERFIS = List.of("Administrador", "Medico", "Enfermeiro", "Recepcionista");
  public static final List<String> ESPECIALIDADES = List.of(
      "Clínica Médica", "Pediatria", "Ginecologia", "Cardiologia", "Urologia", "Cirurgia Geral"
  );
  public static final List<String> SETORES = List.of(
      "Internação Adulto", "Internação Infantil",
      "Emergência Adulto", "Emergência Infantil",
      "Ambulatório Adulto", "Ambulatório Infantil",
      "Geriatria", "Psicologia", "Pediatria"
  );
  public static final List<String> TURNOS = List.of("Manhã", "Tarde", "Noite");
  public static final List<String> STATUS_AGENDAMENTO = List.of(
      "Agendado", "Confirmado", "Em Atendimento", "Concluído", "Cancelado", "Faltou"
  );
  public static final List<String> CLASSIFICACAO_RISCO = List.of(
      "Não Urgente", "Pouco Urgente", "Urgente", "Muito Urgente", "Emergência"
  );
  public static final List<String> CONTEXTO_GLICEMIA = List.of("Jejum", "Pós-prandial", "Aleatória");

  private static final Pattern ISO_DATE = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");
  private static final Pattern TIME_HHMM = Pattern.compile("^([01]\\d|2[0-3]):[0-5]\\d$");

  private ClinicValidation() {}

  public static String onlyDigits(String value) {
    return value == null ? "" : value.replaceAll("\\D", "");
  }

  public static String formatCpf(String value) {
    String d = onlyDigits(value);
    if (d.length() != 11) {
      return value == null ? "" : value;
    }
    return d.substring(0, 3) + "." + d.substring(3, 6) + "." + d.substring(6, 9) + "-" + d.substring(9, 11);
  }

  public static String formatCep(String value) {
    String d = onlyDigits(value);
    if (d.length() != 8) {
      return value == null ? "" : value.trim();
    }
    return d.substring(0, 5) + "-" + d.substring(5, 8);
  }

  public static boolean isValidCpf(String value) {
    String d = onlyDigits(value);
    if (d.length() != 11 || d.chars().distinct().count() == 1) {
      return false;
    }
    int sum = 0;
    for (int i = 0; i < 9; i++) {
      sum += (d.charAt(i) - '0') * (10 - i);
    }
    int r1 = (sum * 10) % 11;
    if (r1 == 10) r1 = 0;
    if (r1 != (d.charAt(9) - '0')) return false;

    sum = 0;
    for (int i = 0; i < 10; i++) {
      sum += (d.charAt(i) - '0') * (11 - i);
    }
    int r2 = (sum * 10) % 11;
    if (r2 == 10) r2 = 0;
    return r2 == (d.charAt(10) - '0');
  }

  public static boolean isValidIsoDate(String dateStr) {
    if (dateStr == null || !ISO_DATE.matcher(dateStr).matches()) {
      return false;
    }
    try {
      LocalDate.parse(dateStr, DateTimeFormatter.ISO_LOCAL_DATE);
      return true;
    } catch (DateTimeParseException ex) {
      return false;
    }
  }

  public static boolean isValidTime(String timeStr) {
    return timeStr != null && TIME_HHMM.matcher(timeStr).matches();
  }

  public static String inferPeriodoFromHorario(String horario) {
    if (!isValidTime(horario)) {
      return "Manhã";
    }
    int hour = Integer.parseInt(horario.substring(0, 2));
    if (hour < 12) return "Manhã";
    if (hour < 18) return "Tarde";
    return "Noite";
  }

  public static String formatIsoBr(String iso) {
    if (!isValidIsoDate(iso)) return iso == null ? "" : iso;
    String[] parts = iso.split("-");
    return parts[2] + "/" + parts[1] + "/" + parts[0];
  }

  public static String safe(String s) {
    return s == null ? "" : s.trim();
  }
}
