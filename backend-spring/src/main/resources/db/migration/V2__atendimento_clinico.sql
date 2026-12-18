-- V2: Campo atendimento para médicos e enfermeiros + perfil Enfermeiro + módulo de triagem, atendimento médico e receitas

ALTER TABLE medicos ADD COLUMN atendimento TEXT NOT NULL DEFAULT 'Ambulatório / Consultório';
ALTER TABLE enfermeiros ADD COLUMN atendimento TEXT NOT NULL DEFAULT 'Triagem e Classificação de Risco';

PRAGMA foreign_keys = OFF;

CREATE TABLE usuarios_v2 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome_usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nome_completo TEXT NOT NULL,
  senha_hash TEXT NOT NULL,
  perfil TEXT NOT NULL CHECK (perfil IN ('Administrador', 'Medico', 'Enfermeiro', 'Recepcionista')),
  ativo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

INSERT INTO usuarios_v2 (id, nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
SELECT id, nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em FROM usuarios;

DROP TABLE usuarios;
ALTER TABLE usuarios_v2 RENAME TO usuarios;

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS triagens_enfermagem (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agendamento_id INTEGER NOT NULL UNIQUE,
  paciente_id INTEGER NOT NULL,
  enfermeiro_nome TEXT NOT NULL,
  enfermeiro_coren TEXT NOT NULL DEFAULT '',
  pa_sistolica INTEGER,
  pa_diastolica INTEGER,
  temperatura REAL,
  glicemia INTEGER,
  glicemia_contexto TEXT NOT NULL DEFAULT 'Aleatória',
  frequencia_cardiaca INTEGER,
  frequencia_respiratoria INTEGER,
  saturacao_o2 INTEGER,
  peso_kg REAL,
  altura_cm REAL,
  escala_dor INTEGER,
  classificacao_risco TEXT NOT NULL DEFAULT 'Pouco Urgente'
    CHECK (classificacao_risco IN ('Não Urgente', 'Pouco Urgente', 'Urgente', 'Muito Urgente', 'Emergência')),
  sintomas_json TEXT NOT NULL DEFAULT '[]',
  outros_sintomas TEXT NOT NULL DEFAULT '',
  alergias_conhecidas TEXT NOT NULL DEFAULT '',
  anotacoes_enfermagem TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_triagens_paciente ON triagens_enfermagem(paciente_id, atualizado_em DESC);

CREATE TABLE IF NOT EXISTS atendimentos_medicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agendamento_id INTEGER NOT NULL UNIQUE,
  paciente_id INTEGER NOT NULL,
  medico_id INTEGER NOT NULL,
  anamnese TEXT NOT NULL DEFAULT '',
  exame_fisico TEXT NOT NULL DEFAULT '',
  hipotese_diagnostica TEXT NOT NULL DEFAULT '',
  cid10 TEXT NOT NULL DEFAULT '',
  conduta TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
  FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS receitas_medicas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  atendimento_id INTEGER NOT NULL,
  agendamento_id INTEGER NOT NULL,
  paciente_id INTEGER NOT NULL,
  medico_id INTEGER NOT NULL,
  itens_json TEXT NOT NULL DEFAULT '[]',
  orientacoes_gerais TEXT NOT NULL DEFAULT '',
  validade_dias INTEGER NOT NULL DEFAULT 30,
  enviado_whatsapp_em TEXT,
  impresso_em TEXT,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  FOREIGN KEY (atendimento_id) REFERENCES atendimentos_medicos(id) ON DELETE CASCADE,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
  FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_receitas_paciente ON receitas_medicas(paciente_id, id DESC);
