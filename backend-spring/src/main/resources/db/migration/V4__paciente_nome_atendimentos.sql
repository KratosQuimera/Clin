-- V4: Persistir nome do paciente diretamente nos registros clínicos e criar índices de consulta médica

ALTER TABLE triagens_enfermagem ADD COLUMN paciente_nome TEXT NOT NULL DEFAULT '';
ALTER TABLE atendimentos_medicos ADD COLUMN paciente_nome TEXT NOT NULL DEFAULT '';
ALTER TABLE receitas_medicas ADD COLUMN paciente_nome TEXT NOT NULL DEFAULT '';
ALTER TABLE atestados_medicos ADD COLUMN paciente_nome TEXT NOT NULL DEFAULT '';

UPDATE triagens_enfermagem
SET paciente_nome = COALESCE((SELECT p.nome FROM pacientes p WHERE p.id = triagens_enfermagem.paciente_id), '')
WHERE paciente_nome = '';

UPDATE atendimentos_medicos
SET paciente_nome = COALESCE((SELECT p.nome FROM pacientes p WHERE p.id = atendimentos_medicos.paciente_id), '')
WHERE paciente_nome = '';

UPDATE receitas_medicas
SET paciente_nome = COALESCE((SELECT p.nome FROM pacientes p WHERE p.id = receitas_medicas.paciente_id), '')
WHERE paciente_nome = '';

UPDATE atestados_medicos
SET paciente_nome = COALESCE((SELECT p.nome FROM pacientes p WHERE p.id = atestados_medicos.paciente_id), '')
WHERE paciente_nome = '';

CREATE INDEX IF NOT EXISTS idx_atendimentos_paciente_nome ON atendimentos_medicos(paciente_nome);
CREATE INDEX IF NOT EXISTS idx_triagens_paciente_nome ON triagens_enfermagem(paciente_nome);
