package br.com.clinica.exception;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<Map<String, Object>> handleApiException(ApiException ex) {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("error", ex.getCode());
    body.put("message", ex.getMessage());
    if (ex.getCurrentRecord() != null) {
      body.put("currentRecord", ex.getCurrentRecord());
    }
    return ResponseEntity.status(ex.getStatus()).body(body);
  }

  @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
  public ResponseEntity<Map<String, Object>> handleOptimisticLock(ObjectOptimisticLockingFailureException ex) {
    return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
        "error", "CONFLICT",
        "message", "Este registro foi atualizado por outro usuário enquanto você editava. Recarregue antes de salvar."
    ));
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<Map<String, Object>> handleDataIntegrity(DataIntegrityViolationException ex) {
    String msg = ex.getMostSpecificCause() != null ? ex.getMostSpecificCause().getMessage() : "";
    if (msg != null && (msg.contains("uq_agenda_medico_slot") || msg.contains("agendamentos.medico_id"))) {
      return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
          "error", "SLOT_OCCUPIED",
          "message", "Conflito de agenda: este médico já possui uma consulta ativa nesta data e horário."
      ));
    }
    return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
        "error", "DATA_INTEGRITY",
        "message", "Registro duplicado ou vinculado a outro cadastro no sistema."
    ));
  }
}
