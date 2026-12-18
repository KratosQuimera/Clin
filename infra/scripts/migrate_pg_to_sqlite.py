#!/usr/bin/env python3
"""
Script de migração única: PostgreSQL legado (Java Swing) -> SQLite moderno (Clínica Integrada).

Uso:
  export LEGACY_PG_HOST=127.0.0.1
  export LEGACY_PG_PORT=5432
  export LEGACY_PG_DB=projetoclinica
  export LEGACY_PG_USER=postgres
  export LEGACY_PG_PASSWORD=...
  export SQLITE_TARGET_PATH=/var/lib/clinica-data/clinica.db
  python3 infra/scripts/migrate_pg_to_sqlite.py

Dependências Python:
  pip install psycopg[binary] bcrypt
"""

from __future__ import annotations

import os
import re
import sqlite3
import sys
from datetime import datetime, timezone

import bcrypt
import psycopg

ESPECIALIDADE_MAP = {
    "clinica medica": "Clínica Médica",
    "clínica médica": "Clínica Médica",
    "pediatria": "Pediatria",
    "genecologia": "Ginecologia",  # corrige erro ortográfico do FormMedico legado
    "ginecologia": "Ginecologia",
    "cardiologia": "Cardiologia",
    "urologia": "Urologia",
    "cirurgia geral": "Cirurgia Geral",
}

SETOR_MAP = {
    "internacao adulto": "Internação Adulto",
    "internação adulto": "Internação Adulto",
    "internacao infantil": "Internação Infantil",
    "internação infantil": "Internação Infantil",
    "emergencia adulto": "Emergência Adulto",
    "emergência adulto": "Emergência Adulto",
    "emergencia infantil": "Emergência Infantil",
    "emergência infantil": "Emergência Infantil",
    "ambulatorio adulto": "Ambulatório Adulto",
    "ambulatório adulto": "Ambulatório Adulto",
    "ambulatorio infantil": "Ambulatório Infantil",
    "ambulatório infantil": "Ambulatório Infantil",
    "gereatria": "Geriatria",  # corrige erro ortográfico do FormEnferemeiro legado
    "geriatria": "Geriatria",
    "psicologia": "Psicologia",
    "pediatria": "Pediatria",
}

PERFIL_MAP = {
    "administrador": "Administrador",
    "medico": "Medico",
    "médico": "Medico",
    "recepcionista": "Recepcionista",
}

TURNO_MAP = {
    "manha": "Manhã",
    "manhã": "Manhã",
    "tarde": "Tarde",
    "noite": "Noite",
}


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def only_digits(val: str | None) -> str:
    return re.sub(r"\D", "", val or "")


def to_iso_date(raw: object) -> str:
    if raw is None:
        return "1900-01-01"
    s = str(raw).strip()
    if re.match(r"^\d{4}-\d{2}-\d{2}$", s):
        return s
    m = re.match(r"^(\d{2})/(\d{2})/(\d{4})$", s)
    if m:
        return f"{m.group(3)}-{m.group(2)}-{m.group(1)}"
    m_dash = re.match(r"^(\d{2})-(\d{2})-(\d{4})$", s)
    if m_dash:
        return f"{m_dash.group(3)}-{m_dash.group(2)}-{m_dash.group(1)}"
    return "1900-01-01"


def normalize_cep(raw: str | None) -> str:
    d = only_digits(raw)
    return f"{d[:5]}-{d[5:]}" if len(d) == 8 else (raw or "").strip()


def normalize_turno(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    return TURNO_MAP.get(key, "Manhã")


def normalize_especialidade(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    return ESPECIALIDADE_MAP.get(key, "Clínica Médica")


def normalize_setor(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    return SETOR_MAP.get(key, "Ambulatório Adulto")


def normalize_perfil(raw: str | None) -> str:
    key = (raw or "").strip().lower()
    return PERFIL_MAP.get(key, "Recepcionista")


def hash_legacy_password(raw: str | None) -> str:
    pwd = (raw or "").strip()
    if not pwd:
        raise ValueError("Usuário legado sem senha definida; defina antes de migrar.")
    if pwd.startswith("$2a$") or pwd.startswith("$2b$") or pwd.startswith("$2y$"):
        return pwd
    return bcrypt.hashpw(pwd.encode("utf-8"), bcrypt.gensalt(rounds=10)).decode("utf-8")


def main() -> int:
    pg_host = os.environ.get("LEGACY_PG_HOST", "127.0.0.1")
    pg_port = int(os.environ.get("LEGACY_PG_PORT", "5432"))
    pg_db = os.environ.get("LEGACY_PG_DB", "projetoclinica")
    pg_user = os.environ.get("LEGACY_PG_USER", "postgres")
    pg_pass = os.environ.get("LEGACY_PG_PASSWORD")
    sqlite_path = os.environ.get("SQLITE_TARGET_PATH", "./data/clinica.db")

    if not pg_pass:
        print("ERRO: Defina LEGACY_PG_PASSWORD nas variáveis de ambiente.", file=sys.stderr)
        return 1

    os.makedirs(os.path.dirname(os.path.abspath(sqlite_path)), exist_ok=True)
    ts = now_iso()

    pg_conn = psycopg.connect(
        host=pg_host, port=pg_port, dbname=pg_db, user=pg_user, password=pg_pass
    )
    sq_conn = sqlite3.connect(sqlite_path)
    sq_conn.execute("PRAGMA journal_mode = WAL")
    sq_conn.execute("PRAGMA foreign_keys = ON")
    sq_conn.execute("PRAGMA busy_timeout = 5000")

    try:
        with pg_conn.cursor() as cur, sq_conn:
            # 1. Usuários (converte senha texto puro -> BCrypt)
            cur.execute("SELECT usu_cod, usu_nome, usu_nomeusu, usu_senha, usu_tipo FROM usuario")
            usu_rows = cur.fetchall()
            for _, nome_comp, login, senha_raw, tipo in usu_rows:
                sq_conn.execute(
                    """
                    INSERT OR IGNORE INTO usuarios
                      (nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
                    VALUES (?, ?, ?, ?, 1, 1, ?, ?)
                    """,
                    (
                        (login or "").strip(),
                        (nome_comp or login or "").strip(),
                        hash_legacy_password(senha_raw),
                        normalize_perfil(tipo),
                        ts,
                        ts,
                    ),
                )

            # 2. Pacientes (data ISO AAAA-MM-DD, CPF apenas dígitos)
            cur.execute(
                """
                SELECT cod_paci, nome_paci, nomemae_paci, nomepai_paci, nasc_paci, cpf_paci, rg_paci,
                       telres_paci, telcel_paci, cep_paci, rua_paci, numero_paci, comp_paci,
                       bairro_paci, cidade_paci, estado_paci
                FROM pacientes
                """
            )
            pac_map: dict[int, int] = {}
            pac_name_map: dict[str, int] = {}
            for row in cur.fetchall():
                (old_id, nome, mae, pai, nasc, cpf, rg, telr, telc, cep, rua, num, comp, bairro, cid, uf) = row
                cpf_digits = only_digits(cpf) or f"00000000{old_id:03d}"[:11]
                cur_sq = sq_conn.execute(
                    """
                    INSERT OR IGNORE INTO pacientes
                      (nome, nome_mae, nome_pai, data_nascimento, cpf, rg, tel_residencial, tel_celular,
                       cep, rua, numero, complemento, bairro, cidade, uf, version, criado_em, atualizado_em)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
                    """,
                    (
                        (nome or "").strip(),
                        (mae or "Não informado").strip(),
                        (pai or "").strip(),
                        to_iso_date(nasc),
                        cpf_digits,
                        (rg or "").strip(),
                        (telr or "").strip(),
                        (telc or "").strip(),
                        normalize_cep(cep),
                        (rua or "").strip(),
                        (num or "").strip(),
                        (comp or "").strip(),
                        (bairro or "").strip(),
                        (cid or "").strip(),
                        (uf or "").strip().upper()[:2],
                        ts,
                        ts,
                    ),
                )
                row_id = sq_conn.execute(
                    "SELECT id FROM pacientes WHERE cpf = ?", (cpf_digits,)
                ).fetchone()[0]
                pac_map[old_id] = row_id
                pac_name_map[(nome or "").strip().lower()] = row_id

            # 3. Médicos (corrige grafia Genecologia -> Ginecologia)
            cur.execute("SELECT cod_medico, nome_medico, crm_medico, esp_medico FROM medico")
            med_map: dict[int, int] = {}
            med_name_map: dict[str, int] = {}
            for old_id, nome, crm, esp in cur.fetchall():
                crm_norm = (crm or f"CRM-{old_id}").strip()
                sq_conn.execute(
                    """
                    INSERT OR IGNORE INTO medicos
                      (nome, crm, especialidade, ativo, version, criado_em, atualizado_em)
                    VALUES (?, ?, ?, 1, 1, ?, ?)
                    """,
                    ((nome or "").strip(), crm_norm, normalize_especialidade(esp), ts, ts),
                )
                row_id = sq_conn.execute(
                    "SELECT id FROM medicos WHERE crm = ? COLLATE NOCASE", (crm_norm,)
                ).fetchone()[0]
                med_map[old_id] = row_id
                med_name_map[(nome or "").strip().lower()] = row_id

            # 4. Enfermeiros (corrige grafia Gereatria -> Geriatria)
            cur.execute("SELECT cod_enf, nome_enf, coren_enf, setor_enf, turno_enf FROM enfermeiro")
            for old_id, nome, coren, setor, turno in cur.fetchall():
                coren_norm = (coren or f"COREN-{old_id}").strip()
                sq_conn.execute(
                    """
                    INSERT OR IGNORE INTO enfermeiros
                      (nome, coren, setor, turno, ativo, version, criado_em, atualizado_em)
                    VALUES (?, ?, ?, ?, 1, 1, ?, ?)
                    """,
                    (
                        (nome or "").strip(),
                        coren_norm,
                        normalize_setor(setor),
                        normalize_turno(turno),
                        ts,
                        ts,
                    ),
                )

            # 5. Agenda (resolve IDs relacionais e atribui horários sequenciais quando nulos no legado)
            cur.execute(
                """
                SELECT agenda_cod, agenda_codpac, agenda_codmedico, agenda_turno, agenda_data, agenda_motivo, agenda_status
                FROM agenda
                ORDER BY agenda_data ASC, agenda_cod ASC
                """
            )
            slot_counter: dict[tuple[int, str, str], int] = {}
            skipped_agenda = 0
            for _, pac_ref, med_ref, turno_raw, data_raw, motivo, status_raw in cur.fetchall():
                pac_id = pac_map.get(pac_ref) if isinstance(pac_ref, int) else pac_name_map.get(str(pac_ref).strip().lower())
                med_id = med_map.get(med_ref) if isinstance(med_ref, int) else med_name_map.get(str(med_ref).strip().lower())
                if not pac_id or not med_id:
                    skipped_agenda += 1
                    continue

                data_iso = to_iso_date(data_raw)
                periodo = normalize_turno(turno_raw)
                base_hour = 8 if periodo == "Manhã" else (13 if periodo == "Tarde" else 19)
                key = (med_id, data_iso, periodo)
                idx = slot_counter.get(key, 0)
                slot_counter[key] = idx + 1
                total_minutes = base_hour * 60 + idx * 30
                horario = f"{(total_minutes // 60) % 24:02d}:{total_minutes % 60:02d}"

                status = (status_raw or "Agendado").strip()
                if status not in ("Agendado", "Confirmado", "Em Atendimento", "Concluído", "Cancelado", "Faltou"):
                    status = "Agendado"

                sq_conn.execute(
                    """
                    INSERT OR IGNORE INTO agendamentos
                      (paciente_id, medico_id, data_agendamento, horario, periodo, motivo, status, version, criado_em, atualizado_em)
                    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
                    """,
                    (pac_id, med_id, data_iso, horario, periodo, (motivo or "").strip(), status, ts, ts),
                )

            print(f"Migração concluída com sucesso para: {sqlite_path}")
            if skipped_agenda:
                print(f"Aviso: {skipped_agenda} registros órfãos da tabela agenda não possuíam paciente/médico correspondente.")
    finally:
        pg_conn.close()
        sq_conn.close()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
