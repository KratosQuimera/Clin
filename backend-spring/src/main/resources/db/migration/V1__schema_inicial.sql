CREATE TABLE IF NOT EXISTS usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome_usuario TEXT NOT NULL UNIQUE COLLATE NOCASE,
  nome_completo TEXT NOT NULL,
  senha_hash TEXT NOT NULL,
  perfil TEXT NOT NULL CHECK (perfil IN ('Administrador', 'Medico', 'Recepcionista')),
  ativo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pacientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  nome_mae TEXT NOT NULL,
  nome_pai TEXT NOT NULL DEFAULT '',
  data_nascimento TEXT NOT NULL,
  cpf TEXT NOT NULL UNIQUE,
  rg TEXT NOT NULL DEFAULT '',
  tel_residencial TEXT NOT NULL DEFAULT '',
  tel_celular TEXT NOT NULL DEFAULT '',
  cep TEXT NOT NULL DEFAULT '',
  rua TEXT NOT NULL DEFAULT '',
  numero TEXT NOT NULL DEFAULT '',
  complemento TEXT NOT NULL DEFAULT '',
  bairro TEXT NOT NULL DEFAULT '',
  cidade TEXT NOT NULL DEFAULT '',
  uf TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_pacientes_nome ON pacientes(nome);
CREATE INDEX IF NOT EXISTS idx_pacientes_cpf ON pacientes(cpf);

CREATE TABLE IF NOT EXISTS medicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  crm TEXT NOT NULL UNIQUE,
  especialidade TEXT NOT NULL CHECK (
    especialidade IN ('Clínica Médica', 'Pediatria', 'Ginecologia', 'Cardiologia', 'Urologia', 'Cirurgia Geral')
  ),
  ativo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS enfermeiros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  coren TEXT NOT NULL UNIQUE,
  setor TEXT NOT NULL CHECK (
    setor IN (
      'Internação Adulto', 'Internação Infantil',
      'Emergência Adulto', 'Emergência Infantil',
      'Ambulatório Adulto', 'Ambulatório Infantil',
      'Geriatria', 'Psicologia', 'Pediatria'
    )
  ),
  turno TEXT NOT NULL CHECK (turno IN ('Manhã', 'Tarde', 'Noite')),
  ativo INTEGER NOT NULL DEFAULT 1,
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  paciente_id INTEGER NOT NULL,
  medico_id INTEGER NOT NULL,
  data_agendamento TEXT NOT NULL,
  horario TEXT NOT NULL,
  periodo TEXT NOT NULL CHECK (periodo IN ('Manhã', 'Tarde', 'Noite')),
  motivo TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (
    status IN ('Agendado', 'Confirmado', 'Em Atendimento', 'Concluído', 'Cancelado', 'Faltou')
  ),
  version INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
  FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_agenda_medico_slot
  ON agendamentos(medico_id, data_agendamento, horario)
  WHERE status <> 'Cancelado';

CREATE INDEX IF NOT EXISTS idx_agendamentos_data ON agendamentos(data_agendamento, horario);

CREATE TABLE IF NOT EXISTS audit_log_lgpd (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER,
  usuario_login TEXT NOT NULL,
  acao TEXT NOT NULL CHECK (acao IN ('VIEW', 'CREATE', 'UPDATE', 'DELETE', 'EXPORT', 'LOGIN', 'LOGIN_FAIL')),
  entidade TEXT NOT NULL,
  entidade_id INTEGER,
  detalhes TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);
