#!/usr/bin/env bash
set -euo pipefail

# Backup diário seguro do SQLite em modo WAL com teste automático de restauração e cópia fora do servidor.
DB_PATH="${SQLITE_DB_PATH:-/var/lib/clinica-data/clinica.db}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/clinica}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-30}"
REMOTE_TARGET="${BACKUP_REMOTE_TARGET:-}" # Ex.: usuario@backup.clinica.local:/backups/clinica/ ou s3://bucket/clinica/

TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${BACKUP_DIR}/clinica_${TIMESTAMP}.db"
ARCHIVE_FILE="${BACKUP_FILE}.gz"
SHA_FILE="${ARCHIVE_FILE}.sha256"
RESTORE_TEST_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "${RESTORE_TEST_DIR}"
}
trap cleanup EXIT

if [[ ! -f "${DB_PATH}" ]]; then
  echo "ERRO: Banco SQLite não encontrado em ${DB_PATH}" >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"

echo "[1/5] Executando backup online seguro (.backup)..."
sqlite3 "${DB_PATH}" ".timeout 5000" ".backup '${BACKUP_FILE}'"

echo "[2/5] Compactando e gerando hash SHA-256..."
gzip -f "${BACKUP_FILE}"
sha256sum "${ARCHIVE_FILE}" > "${SHA_FILE}"

echo "[3/5] Executando teste automático de restauração e integridade..."
gunzip -c "${ARCHIVE_FILE}" > "${RESTORE_TEST_DIR}/restore_test.db"
INTEGRITY="$(sqlite3 "${RESTORE_TEST_DIR}/restore_test.db" "PRAGMA integrity_check;")"
if [[ "${INTEGRITY}" != "ok" ]]; then
  echo "FALHA NO TESTE DE RESTAURAÇÃO: integrity_check retornou '${INTEGRITY}'" >&2
  exit 1
fi

FK_ISSUES="$(sqlite3 "${RESTORE_TEST_DIR}/restore_test.db" "PRAGMA foreign_keys = ON; PRAGMA foreign_key_check;")"
if [[ -n "${FK_ISSUES}" ]]; then
  echo "FALHA NO TESTE DE RESTAURAÇÃO: inconsistências de chave estrangeira detectadas:" >&2
  echo "${FK_ISSUES}" >&2
  exit 1
fi

ROWS_PAC="$(sqlite3 "${RESTORE_TEST_DIR}/restore_test.db" "SELECT COUNT(*) FROM pacientes;")"
ROWS_AG="$(sqlite3 "${RESTORE_TEST_DIR}/restore_test.db" "SELECT COUNT(*) FROM agendamentos;")"
echo "Teste de restauração OK (pacientes=${ROWS_PAC}, agendamentos=${ROWS_AG})."

echo "[4/5] Enviando cópia fora do servidor..."
if [[ -n "${REMOTE_TARGET}" ]]; then
  if [[ "${REMOTE_TARGET}" == s3://* ]] && command -v aws >/dev/null 2>&1; then
    aws s3 cp "${ARCHIVE_FILE}" "${REMOTE_TARGET}"
    aws s3 cp "${SHA_FILE}" "${REMOTE_TARGET}"
  elif command -v rsync >/dev/null 2>&1; then
    rsync -az "${ARCHIVE_FILE}" "${SHA_FILE}" "${REMOTE_TARGET}"
  else
    echo "AVISO: Configure rsync ou aws-cli para envio remoto (${REMOTE_TARGET})." >&2
  fi
else
  echo "AVISO: BACKUP_REMOTE_TARGET não definido; cópia mantida apenas localmente em ${BACKUP_DIR}."
fi

echo "[5/5] Aplicando retenção local de ${RETENTION_DAYS} dias..."
find "${BACKUP_DIR}" -name 'clinica_*.db.gz*' -type f -mtime +"${RETENTION_DAYS}" -delete

echo "Backup finalizado com sucesso: ${ARCHIVE_FILE}"
