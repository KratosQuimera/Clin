package br.com.clinica.exception;

import org.springframework.http.HttpStatus;

public class ApiException extends RuntimeException {
  private final HttpStatus status;
  private final String code;
  private final Object currentRecord;

  public ApiException(HttpStatus status, String code, String message) {
    this(status, code, message, null);
  }

  public ApiException(HttpStatus status, String code, String message, Object currentRecord) {
    super(message);
    this.status = status;
    this.code = code;
    this.currentRecord = currentRecord;
  }

  public HttpStatus getStatus() { return status; }
  public String getCode() { return code; }
  public Object getCurrentRecord() { return currentRecord; }
}
