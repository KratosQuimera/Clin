-- V3: Atestados médicos de afastamento com sigilo diagnóstico (Resolução CFM nº 1.658/2002)

CREATE TABLE IF NOT EXISTS atestados_medicos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  atendimento_id INTEGER NOT NULL,
  agendamento_id INTEGER NOT NULL,
  paciente_id INTEGER NOT NULL,
  medico_id INTEGER NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'Afastamento Laboral / Escolar'
    CHECK (tipo IN (
      'Afastamento Laboral / Escolar',
      'Repouso Domiciliar',
      'Declaração de Comparecimento',
      'Afastamento para Acompanhamento Familiar'
    )),
  data_inicio TEXT NOT NULL,
  dias_afastamento INTEGER NOT NULL DEFAULT 1,
  data_retorno TEXT NOT NULL,
  horario_inicio TEXT NOT NULL DEFAULT '',
  horario_fim TEXT NOT NULL DEFAULT '',
  cid10 TEXT NOT NULL DEFAULT '',
  incluir_cid INTEGER NOT NULL DEFAULT 0,
  autorizacao_paciente_cid INTEGER NOT NULL DEFAULT 0,
  texto_atestado TEXT NOT NULL,
  observacoes TEXT NOT NULL DEFAULT '',
  enviado_whatsapp_em TEXT,
  impresso_em TEXT,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  FOREIGN KEY (atendimento_id) REFERENCES atendimentos_medicos(id) ON DELETE CASCADE,
  FOREIGN KEY (agendamento_id) REFERENCES agendamentos(id) ON DELETE CASCADE,
  FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE CASCADE,
  FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_atestados_atendimento ON atestados_medicos(atendimento_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_atestados_paciente ON atestados_medicos(paciente_id, id DESC);
