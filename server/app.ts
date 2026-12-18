import bcrypt from 'bcryptjs';
import type Database from 'better-sqlite3';
import express, { type Express, type Response } from 'express';
import {
  CLASSIFICACAO_RISCO,
  CONTEXTO_GLICEMIA,
  ESPECIALIDADES_MEDICAS,
  PERFIS_USUARIO,
  SETORES_ENFERMAGEM,
  STATUS_AGENDAMENTO,
  TIPOS_ATESTADO,
  TURNOS_TRABALHO,
  addDaysToIso,
  formatCep,
  formatCpf,
  formatIsoDateBr,
  getTodayIsoLocal,
  inferPeriodoFromHorario,
  isValidCpf,
  isValidIsoDate,
  isValidPhone,
  isValidTime,
  onlyDigits,
  type AgendamentoDTO,
  type AtendimentoMedicoDTO,
  type AtestadoMedicoDTO,
  type AuditLogDTO,
  type ClassificacaoRisco,
  type ContextoGlicemia,
  type EnfermeiroDTO,
  type MedicoDTO,
  type PacienteDTO,
  type PerfilUsuario,
  type PrescricaoItemDTO,
  type ReceitaMedicaDTO,
  type StatusAgendamento,
  type TipoAtestado,
  type TriagemEnfermagemDTO,
  type UsuarioDTO,
} from '../src/shared/clinic.ts';
import {
  requireAuth,
  requireRoles,
  signAuthToken,
  type AuthenticatedRequest,
} from './auth.ts';
import { logAuditLgpd } from './db.ts';

export type AgendaBroadcastFn = (event: {
  type: 'agenda:changed';
  action: 'created' | 'updated' | 'cancelled' | 'status_changed';
  appointmentId: number;
  actorName: string;
  timestamp: string;
}) => void;

function nowIso(): string {
  return new Date().toISOString();
}

function mapUsuarioRow(row: Record<string, unknown>): UsuarioDTO {
  return {
    id: Number(row.id),
    nomeUsuario: String(row.nome_usuario),
    nomeCompleto: String(row.nome_completo),
    perfil: String(row.perfil) as PerfilUsuario,
    ativo: Boolean(row.ativo),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function mapPacienteRow(row: Record<string, unknown>): PacienteDTO {
  return {
    id: Number(row.id),
    nome: String(row.nome),
    nomeMae: String(row.nome_mae),
    nomePai: String(row.nome_pai ?? ''),
    dataNascimento: String(row.data_nascimento),
    cpf: formatCpf(String(row.cpf)),
    rg: String(row.rg ?? ''),
    telResidencial: String(row.tel_residencial ?? ''),
    telCelular: String(row.tel_celular ?? ''),
    cep: String(row.cep ?? ''),
    rua: String(row.rua ?? ''),
    numero: String(row.numero ?? ''),
    complemento: String(row.complemento ?? ''),
    bairro: String(row.bairro ?? ''),
    cidade: String(row.cidade ?? ''),
    uf: String(row.uf ?? ''),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function mapMedicoRow(row: Record<string, unknown>): MedicoDTO {
  return {
    id: Number(row.id),
    nome: String(row.nome),
    crm: String(row.crm),
    especialidade: String(row.especialidade) as MedicoDTO['especialidade'],
    atendimento: String(row.atendimento ?? 'Ambulatório / Consultório'),
    ativo: Boolean(row.ativo),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function mapEnfermeiroRow(row: Record<string, unknown>): EnfermeiroDTO {
  return {
    id: Number(row.id),
    nome: String(row.nome),
    coren: String(row.coren),
    setor: String(row.setor) as EnfermeiroDTO['setor'],
    turno: String(row.turno) as EnfermeiroDTO['turno'],
    atendimento: String(row.atendimento ?? 'Triagem e Classificação de Risco'),
    ativo: Boolean(row.ativo),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function mapAgendamentoRow(row: Record<string, unknown>): AgendamentoDTO {
  return {
    id: Number(row.id),
    pacienteId: Number(row.paciente_id),
    pacienteNome: String(row.paciente_nome),
    pacienteCpf: formatCpf(String(row.paciente_cpf ?? '')),
    pacienteTelefone: String(row.paciente_telefone ?? ''),
    pacienteCelular: String(row.paciente_celular ?? ''),
    medicoId: Number(row.medico_id),
    medicoNome: String(row.medico_nome),
    medicoEspecialidade: String(row.medico_especialidade),
    medicoCrm: String(row.medico_crm),
    dataAgendamento: String(row.data_agendamento),
    horario: String(row.horario),
    periodo: String(row.periodo) as AgendamentoDTO['periodo'],
    motivo: String(row.motivo ?? ''),
    status: String(row.status) as StatusAgendamento,
    hasTriagem: Boolean(row.has_triagem),
    hasAtendimento: Boolean(row.has_atendimento),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function parseJsonArray<T>(raw: unknown): T[] {
  try {
    const parsed = JSON.parse(String(raw ?? '[]'));
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function mapTriagemRow(row: Record<string, unknown>): TriagemEnfermagemDTO {
  return {
    id: Number(row.id),
    agendamentoId: Number(row.agendamento_id),
    pacienteId: Number(row.paciente_id),
    pacienteNome: String(row.paciente_nome ?? ''),
    enfermeiroNome: String(row.enfermeiro_nome),
    enfermeiroCoren: String(row.enfermeiro_coren ?? ''),
    paSistolica: row.pa_sistolica === null || row.pa_sistolica === undefined ? null : Number(row.pa_sistolica),
    paDiastolica: row.pa_diastolica === null || row.pa_diastolica === undefined ? null : Number(row.pa_diastolica),
    temperatura: row.temperatura === null || row.temperatura === undefined ? null : Number(row.temperatura),
    glicemia: row.glicemia === null || row.glicemia === undefined ? null : Number(row.glicemia),
    glicemiaContexto: String(row.glicemia_contexto || 'Aleatória') as ContextoGlicemia,
    frequenciaCardiaca:
      row.frequencia_cardiaca === null || row.frequencia_cardiaca === undefined
        ? null
        : Number(row.frequencia_cardiaca),
    frequenciaRespiratoria:
      row.frequencia_respiratoria === null || row.frequencia_respiratoria === undefined
        ? null
        : Number(row.frequencia_respiratoria),
    saturacaoO2: row.saturacao_o2 === null || row.saturacao_o2 === undefined ? null : Number(row.saturacao_o2),
    pesoKg: row.peso_kg === null || row.peso_kg === undefined ? null : Number(row.peso_kg),
    alturaCm: row.altura_cm === null || row.altura_cm === undefined ? null : Number(row.altura_cm),
    escalaDor: row.escala_dor === null || row.escala_dor === undefined ? null : Number(row.escala_dor),
    classificacaoRisco: String(row.classificacao_risco || 'Pouco Urgente') as ClassificacaoRisco,
    sintomas: parseJsonArray<string>(row.sintomas_json),
    outrosSintomas: String(row.outros_sintomas ?? ''),
    alergiasConhecidas: String(row.alergias_conhecidas ?? ''),
    anotacoesEnfermagem: String(row.anotacoes_enfermagem ?? ''),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function mapReceitaRow(row: Record<string, unknown>): ReceitaMedicaDTO {
  return {
    id: Number(row.id),
    atendimentoId: Number(row.atendimento_id),
    agendamentoId: Number(row.agendamento_id),
    pacienteId: Number(row.paciente_id),
    pacienteNome: String(row.paciente_nome ?? ''),
    pacienteCpf: formatCpf(String(row.paciente_cpf ?? '')),
    pacienteTelefone: String(row.paciente_telefone ?? ''),
    pacienteCelular: String(row.paciente_celular ?? ''),
    medicoId: Number(row.medico_id),
    medicoNome: String(row.medico_nome ?? ''),
    medicoCrm: String(row.medico_crm ?? ''),
    medicoEspecialidade: String(row.medico_especialidade ?? ''),
    itens: parseJsonArray<PrescricaoItemDTO>(row.itens_json),
    orientacoesGerais: String(row.orientacoes_gerais ?? ''),
    validadeDias: Number(row.validade_dias ?? 30),
    enviadoWhatsappEm: row.enviado_whatsapp_em ? String(row.enviado_whatsapp_em) : null,
    impressoEm: row.impresso_em ? String(row.impresso_em) : null,
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function fetchReceitasByAtendimento(db: Database.Database, atendimentoId: number): ReceitaMedicaDTO[] {
  const rows = db
    .prepare(
      `SELECT r.*,
              COALESCE(NULLIF(r.paciente_nome, ''), p.nome) AS paciente_nome, p.cpf AS paciente_cpf,
              COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
              p.tel_celular AS paciente_celular,
              m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade
       FROM receitas_medicas r
       INNER JOIN pacientes p ON p.id = r.paciente_id
       INNER JOIN medicos m ON m.id = r.medico_id
       WHERE r.atendimento_id = ?
       ORDER BY r.id DESC`,
    )
    .all(atendimentoId) as Record<string, unknown>[];
  return rows.map(mapReceitaRow);
}

function fetchReceitaById(db: Database.Database, id: number): ReceitaMedicaDTO | null {
  const row = db
    .prepare(
      `SELECT r.*,
              COALESCE(NULLIF(r.paciente_nome, ''), p.nome) AS paciente_nome, p.cpf AS paciente_cpf,
              COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
              p.tel_celular AS paciente_celular,
              m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade
       FROM receitas_medicas r
       INNER JOIN pacientes p ON p.id = r.paciente_id
       INNER JOIN medicos m ON m.id = r.medico_id
       WHERE r.id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapReceitaRow(row) : null;
}

function mapAtestadoRow(row: Record<string, unknown>): AtestadoMedicoDTO {
  return {
    id: Number(row.id),
    atendimentoId: Number(row.atendimento_id),
    agendamentoId: Number(row.agendamento_id),
    pacienteId: Number(row.paciente_id),
    pacienteNome: String(row.paciente_nome ?? ''),
    pacienteCpf: formatCpf(String(row.paciente_cpf ?? '')),
    pacienteTelefone: String(row.paciente_telefone ?? ''),
    pacienteCelular: String(row.paciente_celular ?? ''),
    medicoId: Number(row.medico_id),
    medicoNome: String(row.medico_nome ?? ''),
    medicoCrm: String(row.medico_crm ?? ''),
    medicoEspecialidade: String(row.medico_especialidade ?? ''),
    tipo: String(row.tipo) as TipoAtestado,
    dataInicio: String(row.data_inicio),
    diasAfastamento: Number(row.dias_afastamento ?? 1),
    dataRetorno: String(row.data_retorno),
    horarioInicio: String(row.horario_inicio ?? ''),
    horarioFim: String(row.horario_fim ?? ''),
    cid10: String(row.cid10 ?? ''),
    incluirCid: Boolean(row.incluir_cid),
    autorizacaoPacienteCid: Boolean(row.autorizacao_paciente_cid),
    textoAtestado: String(row.texto_atestado ?? ''),
    observacoes: String(row.observacoes ?? ''),
    enviadoWhatsappEm: row.enviado_whatsapp_em ? String(row.enviado_whatsapp_em) : null,
    impressoEm: row.impresso_em ? String(row.impresso_em) : null,
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
  };
}

function fetchAtestadosByAtendimento(db: Database.Database, atendimentoId: number): AtestadoMedicoDTO[] {
  const rows = db
    .prepare(
      `SELECT at.*,
              COALESCE(NULLIF(at.paciente_nome, ''), p.nome) AS paciente_nome, p.cpf AS paciente_cpf,
              COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
              p.tel_celular AS paciente_celular,
              m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade
       FROM atestados_medicos at
       INNER JOIN pacientes p ON p.id = at.paciente_id
       INNER JOIN medicos m ON m.id = at.medico_id
       WHERE at.atendimento_id = ?
       ORDER BY at.id DESC`,
    )
    .all(atendimentoId) as Record<string, unknown>[];
  return rows.map(mapAtestadoRow);
}

function fetchAtestadoById(db: Database.Database, id: number): AtestadoMedicoDTO | null {
  const row = db
    .prepare(
      `SELECT at.*,
              COALESCE(NULLIF(at.paciente_nome, ''), p.nome) AS paciente_nome, p.cpf AS paciente_cpf,
              COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
              p.tel_celular AS paciente_celular,
              m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade
       FROM atestados_medicos at
       INNER JOIN pacientes p ON p.id = at.paciente_id
       INNER JOIN medicos m ON m.id = at.medico_id
       WHERE at.id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapAtestadoRow(row) : null;
}

function mapAtendimentoRow(db: Database.Database, row: Record<string, unknown>): AtendimentoMedicoDTO {
  const id = Number(row.id);
  return {
    id,
    agendamentoId: Number(row.agendamento_id),
    pacienteId: Number(row.paciente_id),
    pacienteNome: String(row.paciente_nome ?? ''),
    pacienteCpf: row.paciente_cpf ? formatCpf(String(row.paciente_cpf)) : undefined,
    pacienteCelular: row.paciente_celular !== undefined ? String(row.paciente_celular ?? '') : undefined,
    medicoId: Number(row.medico_id),
    medicoNome: String(row.medico_nome ?? ''),
    medicoCrm: String(row.medico_crm ?? ''),
    medicoEspecialidade: row.medico_especialidade ? String(row.medico_especialidade) : undefined,
    dataAgendamento: row.data_agendamento ? String(row.data_agendamento) : undefined,
    horario: row.horario ? String(row.horario) : undefined,
    statusAgendamento: row.status_agendamento ? (String(row.status_agendamento) as StatusAgendamento) : undefined,
    classificacaoRisco: row.classificacao_risco ? (String(row.classificacao_risco) as ClassificacaoRisco) : null,
    anamnese: String(row.anamnese ?? ''),
    exameFisico: String(row.exame_fisico ?? ''),
    hipoteseDiagnostica: String(row.hipotese_diagnostica ?? ''),
    cid10: String(row.cid10 ?? ''),
    conduta: String(row.conduta ?? ''),
    version: Number(row.version),
    criadoEm: String(row.criado_em),
    atualizadoEm: String(row.atualizado_em),
    receitas: fetchReceitasByAtendimento(db, id),
    atestados: fetchAtestadosByAtendimento(db, id),
  };
}

function fetchAtendimentoByAgendamento(db: Database.Database, agendamentoId: number): AtendimentoMedicoDTO | null {
  const row = db
    .prepare(
      `SELECT am.*,
              COALESCE(NULLIF(am.paciente_nome, ''), p.nome) AS paciente_nome,
              p.cpf AS paciente_cpf,
              p.tel_celular AS paciente_celular,
              m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade,
              ag.data_agendamento, ag.horario, ag.status AS status_agendamento,
              t.classificacao_risco
       FROM atendimentos_medicos am
       INNER JOIN pacientes p ON p.id = am.paciente_id
       INNER JOIN medicos m ON m.id = am.medico_id
       INNER JOIN agendamentos ag ON ag.id = am.agendamento_id
       LEFT JOIN triagens_enfermagem t ON t.agendamento_id = am.agendamento_id
       WHERE am.agendamento_id = ?`,
    )
    .get(agendamentoId) as Record<string, unknown> | undefined;
  if (!row) return null;
  return mapAtendimentoRow(db, row);
}

function nullableNumber(val: unknown, allowFloat = false): number | null {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const num = Number(String(val).replace(',', '.'));
  if (!Number.isFinite(num)) return NaN;
  return allowFloat ? Math.round(num * 10) / 10 : Math.round(num);
}

function fetchAgendamentoById(db: Database.Database, id: number): AgendamentoDTO | null {
  const row = db
    .prepare(
      `SELECT
        a.*,
        p.nome AS paciente_nome,
        p.cpf AS paciente_cpf,
        COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
        p.tel_celular AS paciente_celular,
        m.nome AS medico_nome,
        m.especialidade AS medico_especialidade,
        m.crm AS medico_crm,
        EXISTS(SELECT 1 FROM triagens_enfermagem t WHERE t.agendamento_id = a.id) AS has_triagem,
        EXISTS(SELECT 1 FROM atendimentos_medicos am WHERE am.agendamento_id = a.id) AS has_atendimento
      FROM agendamentos a
      INNER JOIN pacientes p ON p.id = a.paciente_id
      INNER JOIN medicos m ON m.id = a.medico_id
      WHERE a.id = ?`,
    )
    .get(id) as Record<string, unknown> | undefined;
  return row ? mapAgendamentoRow(row) : null;
}

function parsePagination(req: AuthenticatedRequest, defaultPageSize = 10) {
  const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(String(req.query.pageSize || String(defaultPageSize)), 10) || defaultPageSize));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

function sendConflict(res: Response, message: string, currentRecord: unknown): void {
  res.status(409).json({
    error: 'CONFLICT',
    message,
    currentRecord,
  });
}

function csvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

export function createClinicApp(
  db: Database.Database,
  options?: { broadcastAgenda?: AgendaBroadcastFn },
): Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const broadcastAgenda: AgendaBroadcastFn =
    options?.broadcastAgenda ?? (() => undefined);

  // CORS restrito quando configurado em ambiente
  app.use('/api', (req, res, next) => {
    const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, database: 'sqlite-wal' });
  });

  // ── AUTENTICAÇÃO E PRIMEIRO ACESSO ─────────────────────────────────────────
  app.get('/api/auth/status', (_req, res) => {
    const envAdminConfigured = Boolean(process.env.CLINIC_ADMIN_PASSCODE?.trim());
    const adminCount = (
      db.prepare("SELECT COUNT(*) as c FROM usuarios WHERE perfil = 'Administrador' AND ativo = 1").get() as { c: number }
    ).c;
    res.json({
      needsBootstrap: !envAdminConfigured && adminCount === 0,
      envAdminConfigured,
    });
  });

  app.post('/api/auth/bootstrap-admin', (req, res) => {
    const envAdminConfigured = Boolean(process.env.CLINIC_ADMIN_PASSCODE?.trim());
    if (envAdminConfigured) {
      res.status(403).json({
        error: 'BOOTSTRAP_LOCKED',
        message: 'Administrador configurado via variável de ambiente.',
      });
      return;
    }

    const { nomeUsuario, nomeCompleto, senha, confirmarSenha } = req.body ?? {};
    const login = String(nomeUsuario ?? '').trim();
    const nome = String(nomeCompleto ?? '').trim();
    const pass = String(senha ?? '');
    const confirm = String(confirmarSenha ?? '');

    if (login.length < 3) {
      res.status(400).json({ error: 'VALIDATION', message: 'Informe um usuário com pelo menos 3 caracteres.' });
      return;
    }
    if (nome.length < 3) {
      res.status(400).json({ error: 'VALIDATION', message: 'Informe o nome completo do administrador.' });
      return;
    }
    if (pass.length < 6) {
      res.status(400).json({ error: 'VALIDATION', message: 'A senha deve ter no mínimo 6 caracteres.' });
      return;
    }
    if (pass !== confirm) {
      res.status(400).json({ error: 'VALIDATION', message: 'A confirmação da senha não confere.' });
      return;
    }

    const hash = bcrypt.hashSync(pass, 10);
    const ts = nowIso();

    const result = db.transaction(() => {
      const existingAdmins = (
        db.prepare("SELECT COUNT(*) as c FROM usuarios WHERE perfil = 'Administrador'").get() as { c: number }
      ).c;
      if (existingAdmins > 0) {
        return { locked: true as const };
      }
      const info = db
        .prepare(
          `INSERT INTO usuarios (nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
           VALUES (?, ?, ?, 'Administrador', 1, 1, ?, ?)`,
        )
        .run(login, nome, hash, ts, ts);
      const created = db.prepare('SELECT * FROM usuarios WHERE id = ?').get(Number(info.lastInsertRowid)) as Record<string, unknown>;
      logAuditLgpd(db, {
        usuarioId: Number(created.id),
        usuarioLogin: login,
        acao: 'CREATE',
        entidade: 'usuarios',
        entidadeId: Number(created.id),
        detalhes: 'Configuração inicial do administrador do sistema',
      });
      return { locked: false as const, created };
    })();

    if (result.locked) {
      res.status(409).json({
        error: 'BOOTSTRAP_LOCKED',
        message: 'O administrador inicial já foi configurado.',
      });
      return;
    }

    const user = mapUsuarioRow(result.created);
    const token = signAuthToken({
      id: user.id,
      nomeUsuario: user.nomeUsuario,
      nomeCompleto: user.nomeCompleto,
      perfil: user.perfil,
    });
    res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const login = String(req.body?.nomeUsuario ?? '').trim();
    const senha = String(req.body?.senha ?? '');

    if (!login || !senha) {
      res.status(400).json({ error: 'VALIDATION', message: 'Informe usuário e senha.' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM usuarios WHERE nome_usuario = ? COLLATE NOCASE')
      .get(login) as Record<string, unknown> | undefined;

    if (!row || !Boolean(row.ativo) || !bcrypt.compareSync(senha, String(row.senha_hash))) {
      logAuditLgpd(db, {
        usuarioId: row ? Number(row.id) : null,
        usuarioLogin: login,
        acao: 'LOGIN_FAIL',
        entidade: 'usuarios',
        entidadeId: row ? Number(row.id) : null,
        detalhes: 'Tentativa de autenticação recusada',
      });
      res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Usuário ou senha inválidos.' });
      return;
    }

    const user = mapUsuarioRow(row);
    const token = signAuthToken({
      id: user.id,
      nomeUsuario: user.nomeUsuario,
      nomeCompleto: user.nomeCompleto,
      perfil: user.perfil,
    });
    logAuditLgpd(db, {
      usuarioId: user.id,
      usuarioLogin: user.nomeUsuario,
      acao: 'LOGIN',
      entidade: 'usuarios',
      entidadeId: user.id,
      detalhes: `Login efetuado com perfil ${user.perfil}`,
    });

    res.json({ token, user });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const row = db
      .prepare('SELECT * FROM usuarios WHERE id = ? AND ativo = 1')
      .get(req.authUser!.sub) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Usuário inativo ou removido.' });
      return;
    }
    res.json({ user: mapUsuarioRow(row) });
  });

  // ── BUSCA GLOBAL ───────────────────────────────────────────────────────────
  app.get('/api/busca', requireAuth, (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    if (!q) {
      res.json({ pacientes: [], medicos: [], agendamentos: [] });
      return;
    }
    const like = `%${q}%`;
    const pacientes = (
      db
        .prepare('SELECT * FROM pacientes WHERE nome LIKE ? OR cpf LIKE ? ORDER BY nome LIMIT 5')
        .all(like, `%${onlyDigits(q) || q}%`) as Record<string, unknown>[]
    ).map(mapPacienteRow);

    const medicos = (
      db
        .prepare('SELECT * FROM medicos WHERE nome LIKE ? OR crm LIKE ? OR especialidade LIKE ? OR atendimento LIKE ? ORDER BY nome LIMIT 5')
        .all(like, like, like, like) as Record<string, unknown>[]
    ).map(mapMedicoRow);

    const agendamentos = (
      db
        .prepare(
          `SELECT a.*, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
                  COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                  p.tel_celular AS paciente_celular,
                  m.nome AS medico_nome, m.especialidade AS medico_especialidade, m.crm AS medico_crm,
                  EXISTS(SELECT 1 FROM triagens_enfermagem t WHERE t.agendamento_id = a.id) AS has_triagem,
                  EXISTS(SELECT 1 FROM atendimentos_medicos am WHERE am.agendamento_id = a.id) AS has_atendimento
           FROM agendamentos a
           INNER JOIN pacientes p ON p.id = a.paciente_id
           INNER JOIN medicos m ON m.id = a.medico_id
           WHERE p.nome LIKE ? OR m.nome LIKE ? OR a.motivo LIKE ?
           ORDER BY a.data_agendamento DESC, a.horario ASC
           LIMIT 5`,
        )
        .all(like, like, like) as Record<string, unknown>[]
    ).map(mapAgendamentoRow);

    res.json({ pacientes, medicos, agendamentos });
  });

  // ── PAINEL INICIAL ─────────────────────────────────────────────────────────
  app.get('/api/dashboard', requireAuth, (_req, res) => {
    const hoje = getTodayIsoLocal();

    const consultasHoje = (
      db
        .prepare(
          `SELECT a.*, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
                  COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                  p.tel_celular AS paciente_celular,
                  m.nome AS medico_nome, m.especialidade AS medico_especialidade, m.crm AS medico_crm,
                  EXISTS(SELECT 1 FROM triagens_enfermagem t WHERE t.agendamento_id = a.id) AS has_triagem,
                  EXISTS(SELECT 1 FROM atendimentos_medicos am WHERE am.agendamento_id = a.id) AS has_atendimento
           FROM agendamentos a
           INNER JOIN pacientes p ON p.id = a.paciente_id
           INNER JOIN medicos m ON m.id = a.medico_id
           WHERE a.data_agendamento = ?
           ORDER BY a.horario ASC`,
        )
        .all(hoje) as Record<string, unknown>[]
    ).map(mapAgendamentoRow);

    const proximosHorarios = (
      db
        .prepare(
          `SELECT a.*, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
                  COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                  p.tel_celular AS paciente_celular,
                  m.nome AS medico_nome, m.especialidade AS medico_especialidade, m.crm AS medico_crm,
                  EXISTS(SELECT 1 FROM triagens_enfermagem t WHERE t.agendamento_id = a.id) AS has_triagem,
                  EXISTS(SELECT 1 FROM atendimentos_medicos am WHERE am.agendamento_id = a.id) AS has_atendimento
           FROM agendamentos a
           INNER JOIN pacientes p ON p.id = a.paciente_id
           INNER JOIN medicos m ON m.id = a.medico_id
           WHERE a.data_agendamento >= ? AND a.status IN ('Agendado', 'Confirmado', 'Em Atendimento')
           ORDER BY a.data_agendamento ASC, a.horario ASC
           LIMIT 8`,
        )
        .all(hoje) as Record<string, unknown>[]
    ).map(mapAgendamentoRow);

    const totalPacientes = (db.prepare('SELECT COUNT(*) as c FROM pacientes').get() as { c: number }).c;
    const totalMedicos = (db.prepare('SELECT COUNT(*) as c FROM medicos WHERE ativo = 1').get() as { c: number }).c;
    const totalEnfermeiros = (db.prepare('SELECT COUNT(*) as c FROM enfermeiros WHERE ativo = 1').get() as { c: number }).c;

    const resumoHoje = {
      dataHoje: hoje,
      totalHoje: consultasHoje.filter((c) => c.status !== 'Cancelado').length,
      agendadosHoje: consultasHoje.filter((c) => c.status === 'Agendado').length,
      confirmadosHoje: consultasHoje.filter((c) => c.status === 'Confirmado').length,
      emAtendimentoHoje: consultasHoje.filter((c) => c.status === 'Em Atendimento').length,
      concluidosHoje: consultasHoje.filter((c) => c.status === 'Concluído').length,
      canceladosHoje: consultasHoje.filter((c) => c.status === 'Cancelado').length,
      totalPacientes,
      totalMedicos,
      totalEnfermeiros,
    };

    res.json({ resumoHoje, consultasHoje, proximosHorarios });
  });

  // ── VIACEP PROXY SEGURO ────────────────────────────────────────────────────
  app.get('/api/cep/:cep', requireAuth, async (req, res) => {
    const digits = onlyDigits(String(req.params.cep ?? ''));
    if (!/^\d{8}$/.test(digits)) {
      res.status(400).json({ error: 'VALIDATION', message: 'CEP inválido. Informe 8 dígitos.' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(502).json({ error: 'VIACEP_ERROR', message: 'Serviço de CEP indisponível no momento.' });
        return;
      }
      const data = (await response.json()) as {
        erro?: boolean;
        cep?: string;
        logradouro?: string;
        complemento?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
      };
      if (data.erro) {
        res.status(404).json({ error: 'CEP_NOT_FOUND', message: 'CEP não encontrado.' });
        return;
      }
      res.json({
        cep: formatCep(data.cep || digits),
        rua: data.logradouro || '',
        complemento: data.complemento || '',
        bairro: data.bairro || '',
        cidade: data.localidade || '',
        uf: data.uf || '',
      });
    } catch {
      res.status(504).json({
        error: 'VIACEP_TIMEOUT',
        message: 'Não foi possível consultar o CEP automaticamente. Preencha o endereço manualmente.',
      });
    }
  });

  // ── PACIENTES ──────────────────────────────────────────────────────────────
  app.get('/api/pacientes', requireAuth, (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    const { page, pageSize, offset } = parsePagination(req, 10);

    const where = q ? 'WHERE nome LIKE ? OR cpf LIKE ? OR nome_mae LIKE ?' : '';
    const args = q ? [`%${q}%`, `%${onlyDigits(q) || q}%`, `%${q}%`] : [];

    const total = (db.prepare(`SELECT COUNT(*) as c FROM pacientes ${where}`).get(...args) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM pacientes ${where} ORDER BY nome ASC LIMIT ? OFFSET ?`)
      .all(...args, pageSize, offset) as Record<string, unknown>[];

    res.json({
      items: rows.map(mapPacienteRow),
      total,
      page,
      pageSize,
    });
  });

  app.get('/api/pacientes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID de paciente inválido.' });
      return;
    }
    const row = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Paciente não encontrado.' });
      return;
    }
    logAuditLgpd(db, {
      usuarioId: req.authUser!.sub,
      usuarioLogin: req.authUser!.nomeUsuario,
      acao: 'VIEW',
      entidade: 'pacientes',
      entidadeId: id,
      detalhes: `Visualização de dados pessoais do paciente (${String(row.nome)})`,
    });
    res.json({ item: mapPacienteRow(row) });
  });

  app.post('/api/pacientes', requireAuth, (req: AuthenticatedRequest, res) => {
    const body = req.body ?? {};
    const nome = String(body.nome ?? '').trim();
    const nomeMae = String(body.nomeMae ?? '').trim();
    const nomePai = String(body.nomePai ?? '').trim();
    const dataNascimento = String(body.dataNascimento ?? '').trim();
    const cpfDigits = onlyDigits(String(body.cpf ?? ''));
    const rg = String(body.rg ?? '').trim();
    const telResidencial = String(body.telResidencial ?? '').trim();
    const telCelular = String(body.telCelular ?? '').trim();
    const cep = formatCep(String(body.cep ?? ''));
    const rua = String(body.rua ?? '').trim();
    const numero = String(body.numero ?? '').trim();
    const complemento = String(body.complemento ?? '').trim();
    const bairro = String(body.bairro ?? '').trim();
    const cidade = String(body.cidade ?? '').trim();
    const uf = String(body.uf ?? '').trim().toUpperCase().slice(0, 2);

    if (nome.length < 2) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome do paciente é obrigatório.' });
      return;
    }
    if (nomeMae.length < 2) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome da mãe é obrigatório.' });
      return;
    }
    if (!isValidIsoDate(dataNascimento)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Data de nascimento inválida (use AAAA-MM-DD).' });
      return;
    }
    if (!isValidCpf(cpfDigits)) {
      res.status(400).json({ error: 'VALIDATION', message: 'CPF inválido. Verifique os dígitos informados.' });
      return;
    }
    if (!isValidPhone(telResidencial, true) || !isValidPhone(telCelular, true)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Telefone informado está em formato inválido.' });
      return;
    }

    const dupCpf = db.prepare('SELECT id FROM pacientes WHERE cpf = ?').get(cpfDigits) as { id: number } | undefined;
    if (dupCpf) {
      res.status(409).json({ error: 'DUPLICATE_CPF', message: 'Já existe um paciente cadastrado com este CPF.' });
      return;
    }

    const ts = nowIso();
    const created = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO pacientes (
            nome, nome_mae, nome_pai, data_nascimento, cpf, rg, tel_residencial, tel_celular,
            cep, rua, numero, complemento, bairro, cidade, uf, version, criado_em, atualizado_em
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .run(
          nome, nomeMae, nomePai, dataNascimento, cpfDigits, rg, telResidencial, telCelular,
          cep, rua, numero, complemento, bairro, cidade, uf, ts, ts,
        );
      const id = Number(info.lastInsertRowid);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'CREATE',
        entidade: 'pacientes',
        entidadeId: id,
        detalhes: `Cadastro de paciente (${nome})`,
      });
      return db.prepare('SELECT * FROM pacientes WHERE id = ?').get(id) as Record<string, unknown>;
    })();

    res.status(201).json({ item: mapPacienteRow(created) });
  });

  app.put('/api/pacientes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const body = req.body ?? {};
    const version = Number(body.version);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Identificador ou versão do registro inválidos.' });
      return;
    }

    const nome = String(body.nome ?? '').trim();
    const nomeMae = String(body.nomeMae ?? '').trim();
    const nomePai = String(body.nomePai ?? '').trim();
    const dataNascimento = String(body.dataNascimento ?? '').trim();
    const cpfDigits = onlyDigits(String(body.cpf ?? ''));
    const rg = String(body.rg ?? '').trim();
    const telResidencial = String(body.telResidencial ?? '').trim();
    const telCelular = String(body.telCelular ?? '').trim();
    const cep = formatCep(String(body.cep ?? ''));
    const rua = String(body.rua ?? '').trim();
    const numero = String(body.numero ?? '').trim();
    const complemento = String(body.complemento ?? '').trim();
    const bairro = String(body.bairro ?? '').trim();
    const cidade = String(body.cidade ?? '').trim();
    const uf = String(body.uf ?? '').trim().toUpperCase().slice(0, 2);

    if (nome.length < 2 || nomeMae.length < 2) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome do paciente e nome da mãe são obrigatórios.' });
      return;
    }
    if (!isValidIsoDate(dataNascimento)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Data de nascimento inválida (AAAA-MM-DD).' });
      return;
    }
    if (!isValidCpf(cpfDigits)) {
      res.status(400).json({ error: 'VALIDATION', message: 'CPF inválido. Verifique os dígitos informados.' });
      return;
    }

    const dupCpf = db
      .prepare('SELECT id FROM pacientes WHERE cpf = ? AND id <> ?')
      .get(cpfDigits, id) as { id: number } | undefined;
    if (dupCpf) {
      res.status(409).json({ error: 'DUPLICATE_CPF', message: 'Outro paciente já utiliza este CPF.' });
      return;
    }

    const ts = nowIso();
    const outcome = db.transaction(() => {
      const info = db
        .prepare(
          `UPDATE pacientes SET
            nome = ?, nome_mae = ?, nome_pai = ?, data_nascimento = ?, cpf = ?, rg = ?,
            tel_residencial = ?, tel_celular = ?, cep = ?, rua = ?, numero = ?,
            complemento = ?, bairro = ?, cidade = ?, uf = ?,
            version = version + 1, atualizado_em = ?
           WHERE id = ? AND version = ?`,
        )
        .run(
          nome, nomeMae, nomePai, dataNascimento, cpfDigits, rg,
          telResidencial, telCelular, cep, rua, numero,
          complemento, bairro, cidade, uf,
          ts, id, version,
        );

      if (info.changes === 0) {
        const current = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
        return { status: current ? ('conflict' as const) : ('not_found' as const), current };
      }

      db.prepare('UPDATE triagens_enfermagem SET paciente_nome = ? WHERE paciente_id = ?').run(nome, id);
      db.prepare('UPDATE atendimentos_medicos SET paciente_nome = ? WHERE paciente_id = ?').run(nome, id);
      db.prepare('UPDATE receitas_medicas SET paciente_nome = ? WHERE paciente_id = ?').run(nome, id);
      db.prepare('UPDATE atestados_medicos SET paciente_nome = ? WHERE paciente_id = ?').run(nome, id);

      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'UPDATE',
        entidade: 'pacientes',
        entidadeId: id,
        detalhes: `Alteração cadastral do paciente (${nome})`,
      });
      const updated = db.prepare('SELECT * FROM pacientes WHERE id = ?').get(id) as Record<string, unknown>;
      return { status: 'ok' as const, updated };
    })();

    if (outcome.status === 'not_found') {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Paciente não encontrado.' });
      return;
    }
    if (outcome.status === 'conflict') {
      sendConflict(
        res,
        'Este paciente foi alterado por outro usuário enquanto você editava. Recarregue os dados atuais antes de salvar.',
        mapPacienteRow(outcome.current!),
      );
      return;
    }
    res.json({ item: mapPacienteRow(outcome.updated!) });
  });

  app.delete('/api/pacientes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID inválido.' });
      return;
    }

    const row = db.prepare('SELECT id, nome FROM pacientes WHERE id = ?').get(id) as { id: number; nome: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Paciente não encontrado.' });
      return;
    }

    const hasAppointments = (
      db.prepare('SELECT COUNT(*) as c FROM agendamentos WHERE paciente_id = ?').get(id) as { c: number }
    ).c;
    if (hasAppointments > 0) {
      res.status(409).json({
        error: 'HAS_DEPENDENCIES',
        message: 'Não é possível excluir paciente que possui agendamentos registrados.',
      });
      return;
    }

    db.transaction(() => {
      db.prepare('DELETE FROM pacientes WHERE id = ?').run(id);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'DELETE',
        entidade: 'pacientes',
        entidadeId: id,
        detalhes: `Exclusão de paciente (${row.nome})`,
      });
    })();

    res.status(204).end();
  });

  // ── MÉDICOS ────────────────────────────────────────────────────────────────
  app.get('/api/medicos', requireAuth, (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    const especialidade = String(req.query.especialidade ?? '').trim();
    const onlyActive = req.query.ativo === 'true';
    const { page, pageSize, offset } = parsePagination(req, 20);

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (q) {
      conditions.push('(nome LIKE ? OR crm LIKE ? OR atendimento LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (especialidade) {
      conditions.push('especialidade = ?');
      args.push(especialidade);
    }
    if (onlyActive) {
      conditions.push('ativo = 1');
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) as c FROM medicos ${where}`).get(...args) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM medicos ${where} ORDER BY nome ASC LIMIT ? OFFSET ?`)
      .all(...args, pageSize, offset) as Record<string, unknown>[];

    res.json({ items: rows.map(mapMedicoRow), total, page, pageSize });
  });

  app.post('/api/medicos', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const nome = String(req.body?.nome ?? '').trim();
    const crm = String(req.body?.crm ?? '').trim();
    const especialidade = String(req.body?.especialidade ?? '').trim();
    const atendimento = String(req.body?.atendimento ?? 'Ambulatório / Consultório').trim() || 'Ambulatório / Consultório';
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (nome.length < 3 || !crm) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome e CRM são obrigatórios.' });
      return;
    }
    if (!ESPECIALIDADES_MEDICAS.includes(especialidade as (typeof ESPECIALIDADES_MEDICAS)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Especialidade médica inválida.' });
      return;
    }
    const dupCrm = db.prepare('SELECT id FROM medicos WHERE crm = ? COLLATE NOCASE').get(crm) as { id: number } | undefined;
    if (dupCrm) {
      res.status(409).json({ error: 'DUPLICATE_CRM', message: 'Já existe um médico cadastrado com este CRM.' });
      return;
    }

    const ts = nowIso();
    const created = db.transaction(() => {
      const info = db
        .prepare(
          'INSERT INTO medicos (nome, crm, especialidade, atendimento, ativo, version, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, 1, ?, ?)',
        )
        .run(nome, crm, especialidade, atendimento, ativo ? 1 : 0, ts, ts);
      const id = Number(info.lastInsertRowid);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'CREATE',
        entidade: 'medicos',
        entidadeId: id,
        detalhes: `Cadastro de médico (${nome} - ${crm})`,
      });
      return db.prepare('SELECT * FROM medicos WHERE id = ?').get(id) as Record<string, unknown>;
    })();

    res.status(201).json({ item: mapMedicoRow(created) });
  });

  app.put('/api/medicos/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    const nome = String(req.body?.nome ?? '').trim();
    const crm = String(req.body?.crm ?? '').trim();
    const especialidade = String(req.body?.especialidade ?? '').trim();
    const atendimento = String(req.body?.atendimento ?? 'Ambulatório / Consultório').trim() || 'Ambulatório / Consultório';
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version) || nome.length < 3 || !crm) {
      res.status(400).json({ error: 'VALIDATION', message: 'Dados inválidos para atualização do médico.' });
      return;
    }
    if (!ESPECIALIDADES_MEDICAS.includes(especialidade as (typeof ESPECIALIDADES_MEDICAS)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Especialidade médica inválida.' });
      return;
    }

    const dupCrm = db
      .prepare('SELECT id FROM medicos WHERE crm = ? COLLATE NOCASE AND id <> ?')
      .get(crm, id) as { id: number } | undefined;
    if (dupCrm) {
      res.status(409).json({ error: 'DUPLICATE_CRM', message: 'Outro médico já utiliza este CRM.' });
      return;
    }

    const ts = nowIso();
    const outcome = db.transaction(() => {
      const info = db
        .prepare(
          `UPDATE medicos SET nome = ?, crm = ?, especialidade = ?, atendimento = ?, ativo = ?, version = version + 1, atualizado_em = ?
           WHERE id = ? AND version = ?`,
        )
        .run(nome, crm, especialidade, atendimento, ativo ? 1 : 0, ts, id, version);
      if (info.changes === 0) {
        const current = db.prepare('SELECT * FROM medicos WHERE id = ?').get(id) as Record<string, unknown> | undefined;
        return { status: current ? ('conflict' as const) : ('not_found' as const), current };
      }
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'UPDATE',
        entidade: 'medicos',
        entidadeId: id,
        detalhes: `Alteração de médico (${nome})`,
      });
      return {
        status: 'ok' as const,
        updated: db.prepare('SELECT * FROM medicos WHERE id = ?').get(id) as Record<string, unknown>,
      };
    })();

    if (outcome.status === 'not_found') {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Médico não encontrado.' });
      return;
    }
    if (outcome.status === 'conflict') {
      sendConflict(
        res,
        'Este médico foi alterado por outro usuário. Recarregue antes de salvar.',
        mapMedicoRow(outcome.current!),
      );
      return;
    }
    res.json({ item: mapMedicoRow(outcome.updated!) });
  });

  app.delete('/api/medicos/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID inválido.' });
      return;
    }
    const row = db.prepare('SELECT id, nome FROM medicos WHERE id = ?').get(id) as { id: number; nome: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Médico não encontrado.' });
      return;
    }
    const hasAppointments = (
      db.prepare('SELECT COUNT(*) as c FROM agendamentos WHERE medico_id = ?').get(id) as { c: number }
    ).c;
    if (hasAppointments > 0) {
      res.status(409).json({
        error: 'HAS_DEPENDENCIES',
        message: 'Não é possível excluir médico com agendamentos vinculados. Inative o cadastro se necessário.',
      });
      return;
    }

    db.transaction(() => {
      db.prepare('DELETE FROM medicos WHERE id = ?').run(id);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'DELETE',
        entidade: 'medicos',
        entidadeId: id,
        detalhes: `Exclusão de médico (${row.nome})`,
      });
    })();
    res.status(204).end();
  });

  // ── ENFERMEIROS (ordem de parâmetros corrigida + turno/setor validados) ──
  app.get('/api/enfermeiros', requireAuth, (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    const setor = String(req.query.setor ?? '').trim();
    const turno = String(req.query.turno ?? '').trim();
    const { page, pageSize, offset } = parsePagination(req, 20);

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (q) {
      conditions.push('(nome LIKE ? OR coren LIKE ? OR atendimento LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (setor) {
      conditions.push('setor = ?');
      args.push(setor);
    }
    if (turno) {
      conditions.push('turno = ?');
      args.push(turno);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) as c FROM enfermeiros ${where}`).get(...args) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM enfermeiros ${where} ORDER BY nome ASC LIMIT ? OFFSET ?`)
      .all(...args, pageSize, offset) as Record<string, unknown>[];

    res.json({ items: rows.map(mapEnfermeiroRow), total, page, pageSize });
  });

  app.post('/api/enfermeiros', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const nome = String(req.body?.nome ?? '').trim();
    const coren = String(req.body?.coren ?? '').trim();
    const setor = String(req.body?.setor ?? '').trim();
    const turno = String(req.body?.turno ?? '').trim();
    const atendimento = String(req.body?.atendimento ?? 'Triagem e Classificação de Risco').trim() || 'Triagem e Classificação de Risco';
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (nome.length < 3 || !coren) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome e COREN são obrigatórios.' });
      return;
    }
    if (!SETORES_ENFERMAGEM.includes(setor as (typeof SETORES_ENFERMAGEM)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Setor inválido.' });
      return;
    }
    if (!TURNOS_TRABALHO.includes(turno as (typeof TURNOS_TRABALHO)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Turno inválido.' });
      return;
    }
    const dupCoren = db.prepare('SELECT id FROM enfermeiros WHERE coren = ? COLLATE NOCASE').get(coren) as { id: number } | undefined;
    if (dupCoren) {
      res.status(409).json({ error: 'DUPLICATE_COREN', message: 'Já existe um enfermeiro cadastrado com este COREN.' });
      return;
    }

    const ts = nowIso();
    const created = db.transaction(() => {
      const info = db
        .prepare(
          'INSERT INTO enfermeiros (nome, coren, setor, turno, atendimento, ativo, version, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)',
        )
        .run(nome, coren, setor, turno, atendimento, ativo ? 1 : 0, ts, ts);
      const id = Number(info.lastInsertRowid);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'CREATE',
        entidade: 'enfermeiros',
        entidadeId: id,
        detalhes: `Cadastro de enfermeiro (${nome} - ${coren})`,
      });
      return db.prepare('SELECT * FROM enfermeiros WHERE id = ?').get(id) as Record<string, unknown>;
    })();
    res.status(201).json({ item: mapEnfermeiroRow(created) });
  });

  app.put('/api/enfermeiros/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    const nome = String(req.body?.nome ?? '').trim();
    const coren = String(req.body?.coren ?? '').trim();
    const setor = String(req.body?.setor ?? '').trim();
    const turno = String(req.body?.turno ?? '').trim();
    const atendimento = String(req.body?.atendimento ?? 'Triagem e Classificação de Risco').trim() || 'Triagem e Classificação de Risco';
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version) || nome.length < 3 || !coren) {
      res.status(400).json({ error: 'VALIDATION', message: 'Dados inválidos para atualização do enfermeiro.' });
      return;
    }
    if (!SETORES_ENFERMAGEM.includes(setor as (typeof SETORES_ENFERMAGEM)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Setor inválido.' });
      return;
    }
    if (!TURNOS_TRABALHO.includes(turno as (typeof TURNOS_TRABALHO)[number])) {
      res.status(400).json({ error: 'VALIDATION', message: 'Turno inválido.' });
      return;
    }

    const dupCoren = db
      .prepare('SELECT id FROM enfermeiros WHERE coren = ? COLLATE NOCASE AND id <> ?')
      .get(coren, id) as { id: number } | undefined;
    if (dupCoren) {
      res.status(409).json({ error: 'DUPLICATE_COREN', message: 'Outro enfermeiro já utiliza este COREN.' });
      return;
    }

    const ts = nowIso();
    const outcome = db.transaction(() => {
      // Ordem explícita e exata dos parâmetros: nome, coren, setor, turno, atendimento, ativo
      const info = db
        .prepare(
          `UPDATE enfermeiros SET nome = ?, coren = ?, setor = ?, turno = ?, atendimento = ?, ativo = ?, version = version + 1, atualizado_em = ?
           WHERE id = ? AND version = ?`,
        )
        .run(nome, coren, setor, turno, atendimento, ativo ? 1 : 0, ts, id, version);
      if (info.changes === 0) {
        const current = db.prepare('SELECT * FROM enfermeiros WHERE id = ?').get(id) as Record<string, unknown> | undefined;
        return { status: current ? ('conflict' as const) : ('not_found' as const), current };
      }
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'UPDATE',
        entidade: 'enfermeiros',
        entidadeId: id,
        detalhes: `Alteração de enfermeiro (${nome} - ${setor}/${turno})`,
      });
      return {
        status: 'ok' as const,
        updated: db.prepare('SELECT * FROM enfermeiros WHERE id = ?').get(id) as Record<string, unknown>,
      };
    })();

    if (outcome.status === 'not_found') {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Enfermeiro não encontrado.' });
      return;
    }
    if (outcome.status === 'conflict') {
      sendConflict(
        res,
        'Este enfermeiro foi alterado por outro usuário. Recarregue antes de salvar.',
        mapEnfermeiroRow(outcome.current!),
      );
      return;
    }
    res.json({ item: mapEnfermeiroRow(outcome.updated!) });
  });

  app.delete('/api/enfermeiros/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID inválido.' });
      return;
    }
    const row = db.prepare('SELECT id, nome FROM enfermeiros WHERE id = ?').get(id) as { id: number; nome: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Enfermeiro não encontrado.' });
      return;
    }
    db.transaction(() => {
      db.prepare('DELETE FROM enfermeiros WHERE id = ?').run(id);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'DELETE',
        entidade: 'enfermeiros',
        entidadeId: id,
        detalhes: `Exclusão de enfermeiro (${row.nome})`,
      });
    })();
    res.status(204).end();
  });

  // ── USUÁRIOS E AUDITORIA LGPD (exclusivo Administrador) ────────────────────
  app.get('/api/usuarios', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    const perfil = String(req.query.perfil ?? '').trim();
    const { page, pageSize, offset } = parsePagination(req, 20);

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (q) {
      conditions.push('(nome_completo LIKE ? OR nome_usuario LIKE ?)');
      args.push(`%${q}%`, `%${q}%`);
    }
    if (perfil) {
      conditions.push('perfil = ?');
      args.push(perfil);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) as c FROM usuarios ${where}`).get(...args) as { c: number }).c;
    // Nunca seleciona nem retorna senha_hash
    const rows = db
      .prepare(
        `SELECT id, nome_usuario, nome_completo, perfil, ativo, version, criado_em, atualizado_em
         FROM usuarios ${where} ORDER BY nome_completo ASC LIMIT ? OFFSET ?`,
      )
      .all(...args, pageSize, offset) as Record<string, unknown>[];

    res.json({ items: rows.map(mapUsuarioRow), total, page, pageSize });
  });

  app.post('/api/usuarios', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const nomeUsuario = String(req.body?.nomeUsuario ?? '').trim();
    const nomeCompleto = String(req.body?.nomeCompleto ?? '').trim();
    const perfil = String(req.body?.perfil ?? '').trim();
    const senha = String(req.body?.senha ?? '');
    const confirmarSenha = String(req.body?.confirmarSenha ?? '');
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (nomeUsuario.length < 3 || nomeCompleto.length < 3) {
      res.status(400).json({ error: 'VALIDATION', message: 'Nome completo e nome de usuário (mín. 3 caracteres) são obrigatórios.' });
      return;
    }
    if (!PERFIS_USUARIO.includes(perfil as PerfilUsuario)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Perfil inválido.' });
      return;
    }
    if (senha.length < 6) {
      res.status(400).json({ error: 'VALIDATION', message: 'A senha deve ter pelo menos 6 caracteres.' });
      return;
    }
    if (senha !== confirmarSenha) {
      res.status(400).json({ error: 'VALIDATION', message: 'A confirmação da senha não confere.' });
      return;
    }

    const dup = db
      .prepare('SELECT id FROM usuarios WHERE nome_usuario = ? COLLATE NOCASE')
      .get(nomeUsuario) as { id: number } | undefined;
    if (dup) {
      res.status(409).json({ error: 'DUPLICATE_USERNAME', message: 'Nome de usuário já está em uso.' });
      return;
    }

    const hash = bcrypt.hashSync(senha, 10);
    const ts = nowIso();
    const created = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO usuarios (nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
        )
        .run(nomeUsuario, nomeCompleto, hash, perfil, ativo ? 1 : 0, ts, ts);
      const id = Number(info.lastInsertRowid);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'CREATE',
        entidade: 'usuarios',
        entidadeId: id,
        detalhes: `Criação de usuário (${nomeUsuario} - ${perfil})`,
      });
      return db
        .prepare('SELECT id, nome_usuario, nome_completo, perfil, ativo, version, criado_em, atualizado_em FROM usuarios WHERE id = ?')
        .get(id) as Record<string, unknown>;
    })();
    res.status(201).json({ item: mapUsuarioRow(created) });
  });

  app.put('/api/usuarios/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    const nomeUsuario = String(req.body?.nomeUsuario ?? '').trim();
    const nomeCompleto = String(req.body?.nomeCompleto ?? '').trim();
    const perfil = String(req.body?.perfil ?? '').trim();
    const senha = String(req.body?.senha ?? '');
    const confirmarSenha = String(req.body?.confirmarSenha ?? '');
    const ativo = req.body?.ativo === undefined ? true : Boolean(req.body.ativo);

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version) || nomeUsuario.length < 3 || nomeCompleto.length < 3) {
      res.status(400).json({ error: 'VALIDATION', message: 'Dados inválidos para alteração de usuário.' });
      return;
    }
    if (!PERFIS_USUARIO.includes(perfil as PerfilUsuario)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Perfil inválido.' });
      return;
    }
    if (senha) {
      if (senha.length < 6) {
        res.status(400).json({ error: 'VALIDATION', message: 'A nova senha deve ter pelo menos 6 caracteres.' });
        return;
      }
      if (senha !== confirmarSenha) {
        res.status(400).json({ error: 'VALIDATION', message: 'A confirmação da nova senha não confere.' });
        return;
      }
    }
    if (id === req.authUser!.sub && (!ativo || perfil !== 'Administrador')) {
      res.status(400).json({
        error: 'SELF_LOCKOUT',
        message: 'Você não pode desativar ou remover seu próprio acesso de Administrador.',
      });
      return;
    }

    const dup = db
      .prepare('SELECT id FROM usuarios WHERE nome_usuario = ? COLLATE NOCASE AND id <> ?')
      .get(nomeUsuario, id) as { id: number } | undefined;
    if (dup) {
      res.status(409).json({ error: 'DUPLICATE_USERNAME', message: 'Outro usuário já utiliza este login.' });
      return;
    }

    const ts = nowIso();
    const newHash = senha ? bcrypt.hashSync(senha, 10) : null;
    const outcome = db.transaction(() => {
      // Corrige definitivamente a inversão de nome_usuario vs nome_completo do sistema legado
      const info = newHash
        ? db
            .prepare(
              `UPDATE usuarios SET nome_usuario = ?, nome_completo = ?, senha_hash = ?, perfil = ?, ativo = ?,
               version = version + 1, atualizado_em = ? WHERE id = ? AND version = ?`,
            )
            .run(nomeUsuario, nomeCompleto, newHash, perfil, ativo ? 1 : 0, ts, id, version)
        : db
            .prepare(
              `UPDATE usuarios SET nome_usuario = ?, nome_completo = ?, perfil = ?, ativo = ?,
               version = version + 1, atualizado_em = ? WHERE id = ? AND version = ?`,
            )
            .run(nomeUsuario, nomeCompleto, perfil, ativo ? 1 : 0, ts, id, version);

      if (info.changes === 0) {
        const current = db
          .prepare('SELECT id, nome_usuario, nome_completo, perfil, ativo, version, criado_em, atualizado_em FROM usuarios WHERE id = ?')
          .get(id) as Record<string, unknown> | undefined;
        return { status: current ? ('conflict' as const) : ('not_found' as const), current };
      }

      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'UPDATE',
        entidade: 'usuarios',
        entidadeId: id,
        detalhes: `Alteração de usuário (${nomeUsuario} - ${perfil})`,
      });
      const updated = db
        .prepare('SELECT id, nome_usuario, nome_completo, perfil, ativo, version, criado_em, atualizado_em FROM usuarios WHERE id = ?')
        .get(id) as Record<string, unknown>;
      return { status: 'ok' as const, updated };
    })();

    if (outcome.status === 'not_found') {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Usuário não encontrado.' });
      return;
    }
    if (outcome.status === 'conflict') {
      sendConflict(
        res,
        'Este usuário foi alterado por outro administrador. Recarregue antes de salvar.',
        mapUsuarioRow(outcome.current!),
      );
      return;
    }
    res.json({ item: mapUsuarioRow(outcome.updated!) });
  });

  app.delete('/api/usuarios/:id', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID inválido.' });
      return;
    }
    if (id === req.authUser!.sub) {
      res.status(400).json({ error: 'SELF_DELETE', message: 'Você não pode excluir seu próprio usuário conectado.' });
      return;
    }
    const row = db.prepare('SELECT id, nome_usuario FROM usuarios WHERE id = ?').get(id) as { id: number; nome_usuario: string } | undefined;
    if (!row) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Usuário não encontrado.' });
      return;
    }
    db.transaction(() => {
      db.prepare('DELETE FROM usuarios WHERE id = ?').run(id);
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'DELETE',
        entidade: 'usuarios',
        entidadeId: id,
        detalhes: `Exclusão de usuário (${row.nome_usuario})`,
      });
    })();
    res.status(204).end();
  });

  app.get('/api/auditoria', requireAuth, requireRoles('Administrador'), (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q ?? '').trim();
    const acao = String(req.query.acao ?? '').trim();
    const entidade = String(req.query.entidade ?? '').trim();
    const { page, pageSize, offset } = parsePagination(req, 25);

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (q) {
      conditions.push('(usuario_login LIKE ? OR detalhes LIKE ?)');
      args.push(`%${q}%`, `%${q}%`);
    }
    if (acao) {
      conditions.push('acao = ?');
      args.push(acao);
    }
    if (entidade) {
      conditions.push('entidade = ?');
      args.push(entidade);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const total = (db.prepare(`SELECT COUNT(*) as c FROM audit_log_lgpd ${where}`).get(...args) as { c: number }).c;
    const rows = db
      .prepare(`SELECT * FROM audit_log_lgpd ${where} ORDER BY id DESC LIMIT ? OFFSET ?`)
      .all(...args, pageSize, offset) as Record<string, unknown>[];

    const items: AuditLogDTO[] = rows.map((r) => ({
      id: Number(r.id),
      usuarioId: r.usuario_id === null ? null : Number(r.usuario_id),
      usuarioLogin: String(r.usuario_login),
      acao: String(r.acao) as AuditLogDTO['acao'],
      entidade: String(r.entidade),
      entidadeId: r.entidade_id === null ? null : Number(r.entidade_id),
      detalhes: String(r.detalhes ?? ''),
      criadoEm: String(r.criado_em),
    }));

    res.json({ items, total, page, pageSize });
  });

  // ── AGENDAMENTOS (ID relacional, slot único no banco, versão otimista, WebSocket) ──
  app.get('/api/agendamentos', requireAuth, (req: AuthenticatedRequest, res) => {
    const dataInicio = String(req.query.dataInicio ?? '').trim();
    const dataFim = String(req.query.dataFim ?? '').trim();
    const medicoId = Number(req.query.medicoId || 0);
    const pacienteId = Number(req.query.pacienteId || 0);
    const status = String(req.query.status ?? '').trim();
    const q = String(req.query.q ?? '').trim();

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (dataInicio && isValidIsoDate(dataInicio)) {
      conditions.push('a.data_agendamento >= ?');
      args.push(dataInicio);
    }
    if (dataFim && isValidIsoDate(dataFim)) {
      conditions.push('a.data_agendamento <= ?');
      args.push(dataFim);
    }
    if (medicoId > 0) {
      conditions.push('a.medico_id = ?');
      args.push(medicoId);
    }
    if (pacienteId > 0) {
      conditions.push('a.paciente_id = ?');
      args.push(pacienteId);
    }
    if (status) {
      conditions.push('a.status = ?');
      args.push(status);
    }
    if (q) {
      conditions.push('(p.nome LIKE ? OR m.nome LIKE ? OR a.motivo LIKE ? OR p.cpf LIKE ?)');
      args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${onlyDigits(q) || q}%`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT a.*, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
                COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                p.tel_celular AS paciente_celular,
                m.nome AS medico_nome, m.especialidade AS medico_especialidade, m.crm AS medico_crm,
                EXISTS(SELECT 1 FROM triagens_enfermagem t WHERE t.agendamento_id = a.id) AS has_triagem,
                EXISTS(SELECT 1 FROM atendimentos_medicos am WHERE am.agendamento_id = a.id) AS has_atendimento
         FROM agendamentos a
         INNER JOIN pacientes p ON p.id = a.paciente_id
         INNER JOIN medicos m ON m.id = a.medico_id
         ${where}
         ORDER BY a.data_agendamento ASC, a.horario ASC`,
      )
      .all(...args) as Record<string, unknown>[];

    res.json({ items: rows.map(mapAgendamentoRow) });
  });

  app.get('/api/agendamentos/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID de agendamento inválido.' });
      return;
    }
    const item = fetchAgendamentoById(db, id);
    if (!item) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
      return;
    }
    res.json({ item });
  });

  app.post('/api/agendamentos', requireAuth, (req: AuthenticatedRequest, res) => {
    const pacienteId = Number(req.body?.pacienteId);
    const medicoId = Number(req.body?.medicoId);
    const dataAgendamento = String(req.body?.dataAgendamento ?? '').trim();
    const horario = String(req.body?.horario ?? '').trim();
    const periodoReq = String(req.body?.periodo ?? '').trim();
    const motivo = String(req.body?.motivo ?? '').trim();
    const statusReq = String(req.body?.status ?? 'Agendado').trim();

    if (!Number.isInteger(pacienteId) || pacienteId <= 0 || !Number.isInteger(medicoId) || medicoId <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'Selecione um paciente e um médico válidos.' });
      return;
    }
    if (!isValidIsoDate(dataAgendamento)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Data do agendamento inválida (use AAAA-MM-DD).' });
      return;
    }
    if (!isValidTime(horario)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Horário inválido (use HH:MM).' });
      return;
    }
    const periodo = TURNOS_TRABALHO.includes(periodoReq as (typeof TURNOS_TRABALHO)[number])
      ? periodoReq
      : inferPeriodoFromHorario(horario);
    const status = STATUS_AGENDAMENTO.includes(statusReq as StatusAgendamento) ? statusReq : 'Agendado';

    const paciente = db.prepare('SELECT id, nome FROM pacientes WHERE id = ?').get(pacienteId) as { id: number; nome: string } | undefined;
    if (!paciente) {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Paciente selecionado não encontrado.' });
      return;
    }
    const medico = db.prepare('SELECT id, nome, ativo FROM medicos WHERE id = ?').get(medicoId) as { id: number; nome: string; ativo: number } | undefined;
    if (!medico || !medico.ativo) {
      res.status(400).json({ error: 'VALIDATION', message: 'Médico selecionado não está disponível para agendamentos.' });
      return;
    }

    const ts = nowIso();
    try {
      const createdId = db.transaction(() => {
        const info = db
          .prepare(
            `INSERT INTO agendamentos (
              paciente_id, medico_id, data_agendamento, horario, periodo, motivo, status, version, criado_em, atualizado_em
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
          )
          .run(pacienteId, medicoId, dataAgendamento, horario, periodo, motivo, status, ts, ts);
        const id = Number(info.lastInsertRowid);
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'CREATE',
          entidade: 'agendamentos',
          entidadeId: id,
          detalhes: `Agendamento criado: ${paciente.nome} com ${medico.nome} em ${dataAgendamento} às ${horario}`,
        });
        return id;
      })();

      const item = fetchAgendamentoById(db, createdId)!;
      broadcastAgenda({
        type: 'agenda:changed',
        action: 'created',
        appointmentId: createdId,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });
      res.status(201).json({ item });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE constraint failed') || msg.includes('uq_agenda_medico_slot')) {
        res.status(409).json({
          error: 'SLOT_OCCUPIED',
          message: 'Conflito de agenda: este médico já possui uma consulta ativa nesta data e horário.',
        });
        return;
      }
      throw err;
    }
  });

  app.put('/api/agendamentos/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    const pacienteId = Number(req.body?.pacienteId);
    const medicoId = Number(req.body?.medicoId);
    const dataAgendamento = String(req.body?.dataAgendamento ?? '').trim();
    const horario = String(req.body?.horario ?? '').trim();
    const periodoReq = String(req.body?.periodo ?? '').trim();
    const motivo = String(req.body?.motivo ?? '').trim();
    const status = String(req.body?.status ?? '').trim();

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version)) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID ou versão inválidos.' });
      return;
    }
    if (!Number.isInteger(pacienteId) || pacienteId <= 0 || !Number.isInteger(medicoId) || medicoId <= 0) {
      res.status(400).json({ error: 'VALIDATION', message: 'Selecione paciente e médico válidos.' });
      return;
    }
    if (!isValidIsoDate(dataAgendamento) || !isValidTime(horario)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Data ou horário inválidos.' });
      return;
    }
    if (!STATUS_AGENDAMENTO.includes(status as StatusAgendamento)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Status de agendamento inválido.' });
      return;
    }
    const periodo = TURNOS_TRABALHO.includes(periodoReq as (typeof TURNOS_TRABALHO)[number])
      ? periodoReq
      : inferPeriodoFromHorario(horario);

    const ts = nowIso();
    try {
      const outcome = db.transaction(() => {
        const info = db
          .prepare(
            `UPDATE agendamentos SET
              paciente_id = ?, medico_id = ?, data_agendamento = ?, horario = ?, periodo = ?, motivo = ?, status = ?,
              version = version + 1, atualizado_em = ?
             WHERE id = ? AND version = ?`,
          )
          .run(pacienteId, medicoId, dataAgendamento, horario, periodo, motivo, status, ts, id, version);

        if (info.changes === 0) {
          const current = fetchAgendamentoById(db, id);
          return { status: current ? ('conflict' as const) : ('not_found' as const), current };
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'UPDATE',
          entidade: 'agendamentos',
          entidadeId: id,
          detalhes: `Agendamento #${id} atualizado (${dataAgendamento} ${horario} - ${status})`,
        });
        return { status: 'ok' as const, updated: fetchAgendamentoById(db, id)! };
      })();

      if (outcome.status === 'not_found') {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }
      if (outcome.status === 'conflict') {
        sendConflict(
          res,
          'Este agendamento foi alterado por outro usuário enquanto você editava. Recarregue os dados atuais.',
          outcome.current,
        );
        return;
      }

      broadcastAgenda({
        type: 'agenda:changed',
        action: status === 'Cancelado' ? 'cancelled' : 'updated',
        appointmentId: id,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });
      res.json({ item: outcome.updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE constraint failed') || msg.includes('uq_agenda_medico_slot')) {
        res.status(409).json({
          error: 'SLOT_OCCUPIED',
          message: 'Conflito de agenda: este médico já possui outra consulta ativa neste dia e horário.',
        });
        return;
      }
      throw err;
    }
  });

  app.patch('/api/agendamentos/:id/cancelar', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version)) {
      res.status(400).json({ error: 'VALIDATION', message: 'ID ou versão inválidos.' });
      return;
    }

    const ts = nowIso();
    const outcome = db.transaction(() => {
      const info = db
        .prepare("UPDATE agendamentos SET status = 'Cancelado', version = version + 1, atualizado_em = ? WHERE id = ? AND version = ?")
        .run(ts, id, version);
      if (info.changes === 0) {
        const current = fetchAgendamentoById(db, id);
        return { status: current ? ('conflict' as const) : ('not_found' as const), current };
      }
      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'UPDATE',
        entidade: 'agendamentos',
        entidadeId: id,
        detalhes: `Agendamento #${id} cancelado`,
      });
      return { status: 'ok' as const, updated: fetchAgendamentoById(db, id)! };
    })();

    if (outcome.status === 'not_found') {
      res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
      return;
    }
    if (outcome.status === 'conflict') {
      sendConflict(
        res,
        'Este agendamento foi modificado por outro usuário. Recarregue antes de cancelar.',
        outcome.current,
      );
      return;
    }
    broadcastAgenda({
      type: 'agenda:changed',
      action: 'cancelled',
      appointmentId: id,
      actorName: req.authUser!.nomeCompleto,
      timestamp: ts,
    });
    res.json({ item: outcome.updated });
  });

  app.patch('/api/agendamentos/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const version = Number(req.body?.version);
    const status = String(req.body?.status ?? '').trim();

    if (!Number.isInteger(id) || id <= 0 || !Number.isInteger(version) || !STATUS_AGENDAMENTO.includes(status as StatusAgendamento)) {
      res.status(400).json({ error: 'VALIDATION', message: 'Dados inválidos para mudança de status.' });
      return;
    }

    const ts = nowIso();
    try {
      const outcome = db.transaction(() => {
        const info = db
          .prepare('UPDATE agendamentos SET status = ?, version = version + 1, atualizado_em = ? WHERE id = ? AND version = ?')
          .run(status, ts, id, version);
        if (info.changes === 0) {
          const current = fetchAgendamentoById(db, id);
          return { status: current ? ('conflict' as const) : ('not_found' as const), current };
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'UPDATE',
          entidade: 'agendamentos',
          entidadeId: id,
          detalhes: `Status do agendamento #${id} alterado para ${status}`,
        });
        return { status: 'ok' as const, updated: fetchAgendamentoById(db, id)! };
      })();

      if (outcome.status === 'not_found') {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }
      if (outcome.status === 'conflict') {
        sendConflict(
          res,
          'Este agendamento foi atualizado por outro usuário. Recarregue antes de alterar o status.',
          outcome.current,
        );
        return;
      }
      broadcastAgenda({
        type: 'agenda:changed',
        action: 'status_changed',
        appointmentId: id,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });
      res.json({ item: outcome.updated });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('UNIQUE constraint failed') || msg.includes('uq_agenda_medico_slot')) {
        res.status(409).json({
          error: 'SLOT_OCCUPIED',
          message: 'Não é possível reativar este agendamento porque o horário já está ocupado por outra consulta.',
        });
        return;
      }
      throw err;
    }
  });

  // ── RELATÓRIOS E EXPORTAÇÕES (CSV + Auditoria PDF) ───────────────────────
  function queryReportAppointments(req: AuthenticatedRequest): AgendamentoDTO[] {
    const dataInicio = String(req.query.dataInicio ?? '').trim();
    const dataFim = String(req.query.dataFim ?? '').trim();
    const medicoId = Number(req.query.medicoId || 0);
    const pacienteId = Number(req.query.pacienteId || 0);
    const status = String(req.query.status ?? '').trim();
    const especialidade = String(req.query.especialidade ?? '').trim();

    const conditions: string[] = [];
    const args: unknown[] = [];
    if (dataInicio && isValidIsoDate(dataInicio)) {
      conditions.push('a.data_agendamento >= ?');
      args.push(dataInicio);
    }
    if (dataFim && isValidIsoDate(dataFim)) {
      conditions.push('a.data_agendamento <= ?');
      args.push(dataFim);
    }
    if (medicoId > 0) {
      conditions.push('a.medico_id = ?');
      args.push(medicoId);
    }
    if (pacienteId > 0) {
      conditions.push('a.paciente_id = ?');
      args.push(pacienteId);
    }
    if (status) {
      conditions.push('a.status = ?');
      args.push(status);
    }
    if (especialidade) {
      conditions.push('m.especialidade = ?');
      args.push(especialidade);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT a.*, p.nome AS paciente_nome, p.cpf AS paciente_cpf,
                COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                p.tel_celular AS paciente_celular,
                m.nome AS medico_nome, m.especialidade AS medico_especialidade, m.crm AS medico_crm
         FROM agendamentos a
         INNER JOIN pacientes p ON p.id = a.paciente_id
         INNER JOIN medicos m ON m.id = a.medico_id
         ${where}
         ORDER BY a.data_agendamento ASC, a.horario ASC`,
      )
      .all(...args) as Record<string, unknown>[];
    return rows.map(mapAgendamentoRow);
  }

  app.get('/api/relatorios/agendamentos', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = queryReportAppointments(req);
    const porStatus: Record<string, number> = {};
    for (const st of STATUS_AGENDAMENTO) {
      porStatus[st] = 0;
    }
    for (const r of rows) {
      porStatus[r.status] = (porStatus[r.status] || 0) + 1;
    }
    res.json({
      items: rows,
      resumo: {
        total: rows.length,
        porStatus,
      },
    });
  });

  app.get('/api/relatorios/agendamentos/csv', requireAuth, (req: AuthenticatedRequest, res) => {
    const rows = queryReportAppointments(req);
    logAuditLgpd(db, {
      usuarioId: req.authUser!.sub,
      usuarioLogin: req.authUser!.nomeUsuario,
      acao: 'EXPORT',
      entidade: 'relatorios_agendamentos',
      detalhes: `Exportação CSV de ${rows.length} agendamentos`,
    });

    const header = [
      'ID',
      'Data',
      'Horário',
      'Período',
      'Paciente',
      'CPF',
      'Telefone',
      'Médico',
      'CRM',
      'Especialidade',
      'Status',
      'Motivo',
    ].join(';');

    const lines = rows.map((r) =>
      [
        csvCell(r.id),
        csvCell(formatIsoDateBr(r.dataAgendamento)),
        csvCell(r.horario),
        csvCell(r.periodo),
        csvCell(r.pacienteNome),
        csvCell(r.pacienteCpf),
        csvCell(r.pacienteTelefone),
        csvCell(r.medicoNome),
        csvCell(r.medicoCrm),
        csvCell(r.medicoEspecialidade),
        csvCell(r.status),
        csvCell(r.motivo),
      ].join(';'),
    );

    const csvContent = `\uFEFF${[header, ...lines].join('\r\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="relatorio-agendamentos-${getTodayIsoLocal()}.csv"`);
    res.send(csvContent);
  });

  app.post('/api/relatorios/agendamentos/audit-pdf', requireAuth, (req: AuthenticatedRequest, res) => {
    const total = Number(req.body?.total ?? 0);
    logAuditLgpd(db, {
      usuarioId: req.authUser!.sub,
      usuarioLogin: req.authUser!.nomeUsuario,
      acao: 'EXPORT',
      entidade: 'relatorios_agendamentos',
      detalhes: `Exportação PDF de ${total} agendamentos`,
    });
    res.status(204).end();
  });

  // ── TRIAGEM DE ENFERMAGEM (PA, temperatura, glicemia, SpO2, sintomas, anotações) ──
  app.get(
    '/api/triagens/agendamento/:agendamentoId',
    requireAuth,
    requireRoles('Administrador', 'Medico', 'Enfermeiro'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.params.agendamentoId);
      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'ID de agendamento inválido.' });
        return;
      }
      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }
      const row = db
        .prepare('SELECT * FROM triagens_enfermagem WHERE agendamento_id = ?')
        .get(agendamentoId) as Record<string, unknown> | undefined;
      if (row) {
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'VIEW',
          entidade: 'triagens_enfermagem',
          entidadeId: Number(row.id),
          detalhes: `Leitura de triagem da enfermagem (${agendamento.pacienteNome})`,
        });
      }
      res.json({ agendamento, triagem: row ? mapTriagemRow(row) : null });
    },
  );

  app.get(
    '/api/triagens/paciente/:pacienteId',
    requireAuth,
    requireRoles('Administrador', 'Medico', 'Enfermeiro'),
    (req, res) => {
      const pacienteId = Number(req.params.pacienteId);
      if (!Number.isInteger(pacienteId) || pacienteId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'ID de paciente inválido.' });
        return;
      }
      const rows = db
        .prepare(
          `SELECT t.*, COALESCE(NULLIF(t.paciente_nome, ''), p.nome) AS paciente_nome
           FROM triagens_enfermagem t
           INNER JOIN pacientes p ON p.id = t.paciente_id
           WHERE t.paciente_id = ?
           ORDER BY t.atualizado_em DESC LIMIT 10`,
        )
        .all(pacienteId) as Record<string, unknown>[];
      res.json({ items: rows.map(mapTriagemRow) });
    },
  );

  app.put(
    '/api/triagens/agendamento/:agendamentoId',
    requireAuth,
    requireRoles('Administrador', 'Enfermeiro'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.params.agendamentoId);
      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'ID de agendamento inválido.' });
        return;
      }
      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }

      const b = req.body ?? {};
      const enfermeiroNome = String(b.enfermeiroNome ?? req.authUser!.nomeCompleto).trim();
      const enfermeiroCoren = String(b.enfermeiroCoren ?? '').trim();
      const paSistolica = nullableNumber(b.paSistolica, false);
      const paDiastolica = nullableNumber(b.paDiastolica, false);
      const temperatura = nullableNumber(b.temperatura, true);
      const glicemia = nullableNumber(b.glicemia, false);
      const glicemiaContexto = CONTEXTO_GLICEMIA.includes(b.glicemiaContexto)
        ? (b.glicemiaContexto as ContextoGlicemia)
        : 'Aleatória';
      const frequenciaCardiaca = nullableNumber(b.frequenciaCardiaca, false);
      const frequenciaRespiratoria = nullableNumber(b.frequenciaRespiratoria, false);
      const saturacaoO2 = nullableNumber(b.saturacaoO2, false);
      const pesoKg = nullableNumber(b.pesoKg, true);
      const alturaCm = nullableNumber(b.alturaCm, true);
      const escalaDor = nullableNumber(b.escalaDor, false);
      const classificacaoRisco = CLASSIFICACAO_RISCO.includes(b.classificacaoRisco)
        ? (b.classificacaoRisco as ClassificacaoRisco)
        : 'Pouco Urgente';

      const numericCheck = [
        paSistolica,
        paDiastolica,
        temperatura,
        glicemia,
        frequenciaCardiaca,
        frequenciaRespiratoria,
        saturacaoO2,
        pesoKg,
        alturaCm,
        escalaDor,
      ];
      if (numericCheck.some((n) => n !== null && Number.isNaN(n))) {
        res.status(400).json({ error: 'VALIDATION', message: 'Há valores numéricos inválidos nas aferições.' });
        return;
      }
      if (escalaDor !== null && (escalaDor < 0 || escalaDor > 10)) {
        res.status(400).json({ error: 'VALIDATION', message: 'A escala de dor (EVA) deve estar entre 0 e 10.' });
        return;
      }
      if (saturacaoO2 !== null && (saturacaoO2 < 30 || saturacaoO2 > 100)) {
        res.status(400).json({ error: 'VALIDATION', message: 'A saturação de O₂ deve estar entre 30% e 100%.' });
        return;
      }
      if (!enfermeiroNome) {
        res.status(400).json({ error: 'VALIDATION', message: 'Informe o nome do profissional de enfermagem.' });
        return;
      }

      const sintomas = Array.isArray(b.sintomas)
        ? b.sintomas.map((s: unknown) => String(s).trim()).filter(Boolean)
        : [];
      const outrosSintomas = String(b.outrosSintomas ?? '').trim();
      const alergiasConhecidas = String(b.alergiasConhecidas ?? '').trim();
      const anotacoesEnfermagem = String(b.anotacoesEnfermagem ?? '').trim();
      const iniciarAtendimento = Boolean(b.iniciarAtendimento);

      const ts = nowIso();
      const existing = db
        .prepare('SELECT * FROM triagens_enfermagem WHERE agendamento_id = ?')
        .get(agendamentoId) as Record<string, unknown> | undefined;

      if (!existing) {
        const saved = db.transaction(() => {
          const info = db
            .prepare(
              `INSERT INTO triagens_enfermagem (
                agendamento_id, paciente_id, paciente_nome, enfermeiro_nome, enfermeiro_coren,
                pa_sistolica, pa_diastolica, temperatura, glicemia, glicemia_contexto,
                frequencia_cardiaca, frequencia_respiratoria, saturacao_o2, peso_kg, altura_cm, escala_dor,
                classificacao_risco, sintomas_json, outros_sintomas, alergias_conhecidas, anotacoes_enfermagem,
                version, criado_em, atualizado_em
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
            )
            .run(
              agendamentoId,
              agendamento.pacienteId,
              agendamento.pacienteNome,
              enfermeiroNome,
              enfermeiroCoren,
              paSistolica,
              paDiastolica,
              temperatura,
              glicemia,
              glicemiaContexto,
              frequenciaCardiaca,
              frequenciaRespiratoria,
              saturacaoO2,
              pesoKg,
              alturaCm,
              escalaDor,
              classificacaoRisco,
              JSON.stringify(sintomas),
              outrosSintomas,
              alergiasConhecidas,
              anotacoesEnfermagem,
              ts,
              ts,
            );
          const id = Number(info.lastInsertRowid);
          if (iniciarAtendimento && (agendamento.status === 'Agendado' || agendamento.status === 'Confirmado')) {
            db.prepare(
              "UPDATE agendamentos SET status = 'Em Atendimento', version = version + 1, atualizado_em = ? WHERE id = ?",
            ).run(ts, agendamentoId);
          }
          logAuditLgpd(db, {
            usuarioId: req.authUser!.sub,
            usuarioLogin: req.authUser!.nomeUsuario,
            acao: 'CREATE',
            entidade: 'triagens_enfermagem',
            entidadeId: id,
            detalhes: `Triagem registrada para ${agendamento.pacienteNome} (${classificacaoRisco})`,
          });
          return db.prepare('SELECT * FROM triagens_enfermagem WHERE id = ?').get(id) as Record<string, unknown>;
        })();

        broadcastAgenda({
          type: 'agenda:changed',
          action: iniciarAtendimento ? 'status_changed' : 'updated',
          appointmentId: agendamentoId,
          actorName: req.authUser!.nomeCompleto,
          timestamp: ts,
        });
        res.status(201).json({
          item: mapTriagemRow(saved),
          agendamento: fetchAgendamentoById(db, agendamentoId),
        });
        return;
      }

      const version = Number(b.version);
      if (!Number.isInteger(version)) {
        res.status(400).json({ error: 'VALIDATION', message: 'Versão da triagem é obrigatória.' });
        return;
      }

      const outcome = db.transaction(() => {
        const info = db
          .prepare(
            `UPDATE triagens_enfermagem SET
              paciente_nome = ?,
              enfermeiro_nome = ?, enfermeiro_coren = ?,
              pa_sistolica = ?, pa_diastolica = ?, temperatura = ?, glicemia = ?, glicemia_contexto = ?,
              frequencia_cardiaca = ?, frequencia_respiratoria = ?, saturacao_o2 = ?, peso_kg = ?, altura_cm = ?, escala_dor = ?,
              classificacao_risco = ?, sintomas_json = ?, outros_sintomas = ?, alergias_conhecidas = ?, anotacoes_enfermagem = ?,
              version = version + 1, atualizado_em = ?
             WHERE agendamento_id = ? AND version = ?`,
          )
          .run(
            agendamento.pacienteNome,
            enfermeiroNome,
            enfermeiroCoren,
            paSistolica,
            paDiastolica,
            temperatura,
            glicemia,
            glicemiaContexto,
            frequenciaCardiaca,
            frequenciaRespiratoria,
            saturacaoO2,
            pesoKg,
            alturaCm,
            escalaDor,
            classificacaoRisco,
            JSON.stringify(sintomas),
            outrosSintomas,
            alergiasConhecidas,
            anotacoesEnfermagem,
            ts,
            agendamentoId,
            version,
          );
        if (info.changes === 0) {
          const current = db
            .prepare('SELECT * FROM triagens_enfermagem WHERE agendamento_id = ?')
            .get(agendamentoId) as Record<string, unknown>;
          return { conflict: true as const, current };
        }
        if (iniciarAtendimento && (agendamento.status === 'Agendado' || agendamento.status === 'Confirmado')) {
          db.prepare(
            "UPDATE agendamentos SET status = 'Em Atendimento', version = version + 1, atualizado_em = ? WHERE id = ?",
          ).run(ts, agendamentoId);
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'UPDATE',
          entidade: 'triagens_enfermagem',
          entidadeId: Number(existing.id),
          detalhes: `Triagem atualizada para ${agendamento.pacienteNome} (${classificacaoRisco})`,
        });
        return {
          conflict: false as const,
          updated: db
            .prepare('SELECT * FROM triagens_enfermagem WHERE agendamento_id = ?')
            .get(agendamentoId) as Record<string, unknown>,
        };
      })();

      if (outcome.conflict) {
        sendConflict(
          res,
          'Esta triagem foi alterada por outro profissional. Recarregue os dados atuais antes de salvar.',
          mapTriagemRow(outcome.current),
        );
        return;
      }

      broadcastAgenda({
        type: 'agenda:changed',
        action: iniciarAtendimento ? 'status_changed' : 'updated',
        appointmentId: agendamentoId,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });
      res.json({
        item: mapTriagemRow(outcome.updated),
        agendamento: fetchAgendamentoById(db, agendamentoId),
      });
    },
  );

  // ── ATENDIMENTO MÉDICO E RECEITUÁRIO ────────────────────────────────────────
  app.get(
    '/api/atendimentos',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const q = String(req.query.q ?? '').trim();
      const pacienteId = Number(req.query.pacienteId || 0);
      const medicoId = Number(req.query.medicoId || 0);
      const dataInicio = String(req.query.dataInicio ?? '').trim();
      const dataFim = String(req.query.dataFim ?? '').trim();
      const { page, pageSize, offset } = parsePagination(req, 30);

      const conditions: string[] = [];
      const args: unknown[] = [];

      if (q) {
        const like = `%${q}%`;
        const digits = onlyDigits(q);
        conditions.push(
          '(COALESCE(NULLIF(am.paciente_nome, \'\'), p.nome) LIKE ? OR p.cpf LIKE ? OR m.nome LIKE ? OR am.cid10 LIKE ? OR am.hipotese_diagnostica LIKE ? OR am.anamnese LIKE ? OR am.conduta LIKE ?)',
        );
        args.push(like, `%${digits || q}%`, like, like, like, like, like);
      }
      if (pacienteId > 0) {
        conditions.push('am.paciente_id = ?');
        args.push(pacienteId);
      }
      if (medicoId > 0) {
        conditions.push('am.medico_id = ?');
        args.push(medicoId);
      }
      if (dataInicio && isValidIsoDate(dataInicio)) {
        conditions.push('ag.data_agendamento >= ?');
        args.push(dataInicio);
      }
      if (dataFim && isValidIsoDate(dataFim)) {
        conditions.push('ag.data_agendamento <= ?');
        args.push(dataFim);
      }

      const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const total = (
        db
          .prepare(
            `SELECT COUNT(*) AS c
             FROM atendimentos_medicos am
             INNER JOIN pacientes p ON p.id = am.paciente_id
             INNER JOIN medicos m ON m.id = am.medico_id
             INNER JOIN agendamentos ag ON ag.id = am.agendamento_id
             ${where}`,
          )
          .get(...args) as { c: number }
      ).c;

      const rows = db
        .prepare(
          `SELECT am.*,
                  COALESCE(NULLIF(am.paciente_nome, ''), p.nome) AS paciente_nome,
                  p.cpf AS paciente_cpf,
                  p.tel_celular AS paciente_celular,
                  m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade,
                  ag.data_agendamento, ag.horario, ag.status AS status_agendamento,
                  t.classificacao_risco
           FROM atendimentos_medicos am
           INNER JOIN pacientes p ON p.id = am.paciente_id
           INNER JOIN medicos m ON m.id = am.medico_id
           INNER JOIN agendamentos ag ON ag.id = am.agendamento_id
           LEFT JOIN triagens_enfermagem t ON t.agendamento_id = am.agendamento_id
           ${where}
           ORDER BY ag.data_agendamento DESC, ag.horario DESC, am.id DESC
           LIMIT ? OFFSET ?`,
        )
        .all(...args, pageSize, offset) as Record<string, unknown>[];

      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'VIEW',
        entidade: 'atendimentos_medicos',
        detalhes: q
          ? `Consulta médica de atendimentos salvos (filtro: ${q})`
          : 'Consulta médica da lista geral de atendimentos salvos',
      });

      res.json({
        items: rows.map((row) => mapAtendimentoRow(db, row)),
        total,
        page,
        pageSize,
      });
    },
  );

  app.get(
    '/api/atendimentos/agendamento/:agendamentoId',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.params.agendamentoId);
      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'ID de agendamento inválido.' });
        return;
      }
      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }
      const triagemRow = db
        .prepare(
          `SELECT t.*, COALESCE(NULLIF(t.paciente_nome, ''), p.nome) AS paciente_nome
           FROM triagens_enfermagem t
           INNER JOIN pacientes p ON p.id = t.paciente_id
           WHERE t.agendamento_id = ?`,
        )
        .get(agendamentoId) as Record<string, unknown> | undefined;
      const atendimento = fetchAtendimentoByAgendamento(db, agendamentoId);

      const historicoReceitas = (
        db
          .prepare(
            `SELECT r.*,
                    COALESCE(NULLIF(r.paciente_nome, ''), p.nome) AS paciente_nome, p.cpf AS paciente_cpf,
                    COALESCE(NULLIF(p.tel_celular, ''), p.tel_residencial, '') AS paciente_telefone,
                    p.tel_celular AS paciente_celular,
                    m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade
             FROM receitas_medicas r
             INNER JOIN pacientes p ON p.id = r.paciente_id
             INNER JOIN medicos m ON m.id = r.medico_id
             WHERE r.paciente_id = ? AND r.agendamento_id <> ?
             ORDER BY r.id DESC LIMIT 5`,
          )
          .all(agendamento.pacienteId, agendamentoId) as Record<string, unknown>[]
      ).map(mapReceitaRow);

      const historicoAtendimentos = (
        db
          .prepare(
            `SELECT am.*,
                    COALESCE(NULLIF(am.paciente_nome, ''), p.nome) AS paciente_nome,
                    p.cpf AS paciente_cpf,
                    p.tel_celular AS paciente_celular,
                    m.nome AS medico_nome, m.crm AS medico_crm, m.especialidade AS medico_especialidade,
                    ag.data_agendamento, ag.horario, ag.status AS status_agendamento,
                    t.classificacao_risco
             FROM atendimentos_medicos am
             INNER JOIN pacientes p ON p.id = am.paciente_id
             INNER JOIN medicos m ON m.id = am.medico_id
             INNER JOIN agendamentos ag ON ag.id = am.agendamento_id
             LEFT JOIN triagens_enfermagem t ON t.agendamento_id = am.agendamento_id
             WHERE am.paciente_id = ? AND am.agendamento_id <> ?
             ORDER BY ag.data_agendamento DESC, ag.horario DESC, am.id DESC
             LIMIT 25`,
          )
          .all(agendamento.pacienteId, agendamentoId) as Record<string, unknown>[]
      ).map((row) => mapAtendimentoRow(db, row));

      logAuditLgpd(db, {
        usuarioId: req.authUser!.sub,
        usuarioLogin: req.authUser!.nomeUsuario,
        acao: 'VIEW',
        entidade: 'atendimentos_medicos',
        entidadeId: atendimento?.id ?? null,
        detalhes: `Acesso ao caso clínico do paciente (${agendamento.pacienteNome})`,
      });

      res.json({
        agendamento,
        triagem: triagemRow ? mapTriagemRow(triagemRow) : null,
        atendimento,
        historicoReceitas,
        historicoAtendimentos,
      });
    },
  );

  app.put(
    '/api/atendimentos/agendamento/:agendamentoId',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.params.agendamentoId);
      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'ID de agendamento inválido.' });
        return;
      }
      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }

      const b = req.body ?? {};
      const anamnese = String(b.anamnese ?? '').trim();
      const exameFisico = String(b.exameFisico ?? '').trim();
      const hipoteseDiagnostica = String(b.hipoteseDiagnostica ?? '').trim();
      const cid10 = String(b.cid10 ?? '').trim().toUpperCase().slice(0, 12);
      const conduta = String(b.conduta ?? '').trim();
      const finalizarConsulta = Boolean(b.finalizarConsulta);

      if (!anamnese && !conduta && !hipoteseDiagnostica) {
        res.status(400).json({
          error: 'VALIDATION',
          message: 'Preencha ao menos a anamnese, hipótese diagnóstica ou conduta médica.',
        });
        return;
      }

      const ts = nowIso();
      const existing = db
        .prepare('SELECT id, version FROM atendimentos_medicos WHERE agendamento_id = ?')
        .get(agendamentoId) as { id: number; version: number } | undefined;

      if (!existing) {
        db.transaction(() => {
          const info = db
            .prepare(
              `INSERT INTO atendimentos_medicos (
                agendamento_id, paciente_id, paciente_nome, medico_id, anamnese, exame_fisico,
                hipotese_diagnostica, cid10, conduta, version, criado_em, atualizado_em
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
            )
            .run(
              agendamentoId,
              agendamento.pacienteId,
              agendamento.pacienteNome,
              agendamento.medicoId,
              anamnese,
              exameFisico,
              hipoteseDiagnostica,
              cid10,
              conduta,
              ts,
              ts,
            );
          const id = Number(info.lastInsertRowid);
          if (finalizarConsulta) {
            db.prepare(
              "UPDATE agendamentos SET status = 'Concluído', version = version + 1, atualizado_em = ? WHERE id = ?",
            ).run(ts, agendamentoId);
          } else if (agendamento.status === 'Agendado' || agendamento.status === 'Confirmado') {
            db.prepare(
              "UPDATE agendamentos SET status = 'Em Atendimento', version = version + 1, atualizado_em = ? WHERE id = ?",
            ).run(ts, agendamentoId);
          }
          logAuditLgpd(db, {
            usuarioId: req.authUser!.sub,
            usuarioLogin: req.authUser!.nomeUsuario,
            acao: 'CREATE',
            entidade: 'atendimentos_medicos',
            entidadeId: id,
            detalhes: `Atendimento médico registrado (${agendamento.pacienteNome})`,
          });
        })();

        broadcastAgenda({
          type: 'agenda:changed',
          action: finalizarConsulta ? 'status_changed' : 'updated',
          appointmentId: agendamentoId,
          actorName: req.authUser!.nomeCompleto,
          timestamp: ts,
        });
        res.status(201).json({
          item: fetchAtendimentoByAgendamento(db, agendamentoId),
          agendamento: fetchAgendamentoById(db, agendamentoId),
        });
        return;
      }

      const version = Number(b.version);
      if (!Number.isInteger(version)) {
        res.status(400).json({ error: 'VALIDATION', message: 'Versão do atendimento é obrigatória.' });
        return;
      }

      const outcome = db.transaction(() => {
        const info = db
          .prepare(
            `UPDATE atendimentos_medicos SET
              paciente_nome = ?, anamnese = ?, exame_fisico = ?, hipotese_diagnostica = ?, cid10 = ?, conduta = ?,
              version = version + 1, atualizado_em = ?
             WHERE agendamento_id = ? AND version = ?`,
          )
          .run(agendamento.pacienteNome, anamnese, exameFisico, hipoteseDiagnostica, cid10, conduta, ts, agendamentoId, version);
        if (info.changes === 0) {
          return { conflict: true as const, current: fetchAtendimentoByAgendamento(db, agendamentoId) };
        }
        if (finalizarConsulta) {
          db.prepare(
            "UPDATE agendamentos SET status = 'Concluído', version = version + 1, atualizado_em = ? WHERE id = ?",
          ).run(ts, agendamentoId);
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'UPDATE',
          entidade: 'atendimentos_medicos',
          entidadeId: existing.id,
          detalhes: `Atendimento médico atualizado (${agendamento.pacienteNome})`,
        });
        return { conflict: false as const };
      })();

      if (outcome.conflict) {
        sendConflict(
          res,
          'Este atendimento médico foi atualizado em outra aba/dispositivo. Recarregue antes de salvar.',
          outcome.current,
        );
        return;
      }

      broadcastAgenda({
        type: 'agenda:changed',
        action: finalizarConsulta ? 'status_changed' : 'updated',
        appointmentId: agendamentoId,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });
      res.json({
        item: fetchAtendimentoByAgendamento(db, agendamentoId),
        agendamento: fetchAgendamentoById(db, agendamentoId),
      });
    },
  );

  app.post(
    '/api/receitas',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.body?.agendamentoId);
      const orientacoesGerais = String(req.body?.orientacoesGerais ?? '').trim();
      const validadeDias = Math.min(180, Math.max(1, parseInt(String(req.body?.validadeDias ?? '30'), 10) || 30));
      const rawItens = Array.isArray(req.body?.itens) ? req.body.itens : [];

      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'Agendamento inválido para emissão da receita.' });
        return;
      }

      const itens: PrescricaoItemDTO[] = rawItens
        .map((it: Record<string, unknown>) => ({
          medicamento: String(it.medicamento ?? '').trim(),
          dosagem: String(it.dosagem ?? '').trim(),
          via: String(it.via ?? 'Oral').trim() || 'Oral',
          frequencia: String(it.frequencia ?? '').trim(),
          duracao: String(it.duracao ?? '').trim(),
          observacoes: String(it.observacoes ?? '').trim(),
        }))
        .filter((it: PrescricaoItemDTO) => it.medicamento.length > 0);

      if (itens.length === 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'Inclua pelo menos um medicamento na receita.' });
        return;
      }

      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }

      const ts = nowIso();
      const createdId = db.transaction(() => {
        let atend = db
          .prepare('SELECT id FROM atendimentos_medicos WHERE agendamento_id = ?')
          .get(agendamentoId) as { id: number } | undefined;

        if (!atend) {
          const aInfo = db
            .prepare(
              `INSERT INTO atendimentos_medicos (
                agendamento_id, paciente_id, paciente_nome, medico_id, anamnese, exame_fisico,
                hipotese_diagnostica, cid10, conduta, version, criado_em, atualizado_em
              ) VALUES (?, ?, ?, ?, ?, '', '', '', 'Prescrição emitida em atendimento', 1, ?, ?)`,
            )
            .run(agendamentoId, agendamento.pacienteId, agendamento.pacienteNome, agendamento.medicoId, agendamento.motivo || '', ts, ts);
          atend = { id: Number(aInfo.lastInsertRowid) };
        }

        const rInfo = db
          .prepare(
            `INSERT INTO receitas_medicas (
              atendimento_id, agendamento_id, paciente_id, paciente_nome, medico_id,
              itens_json, orientacoes_gerais, validade_dias, criado_em, atualizado_em
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            atend.id,
            agendamentoId,
            agendamento.pacienteId,
            agendamento.pacienteNome,
            agendamento.medicoId,
            JSON.stringify(itens),
            orientacoesGerais,
            validadeDias,
            ts,
            ts,
          );
        const recId = Number(rInfo.lastInsertRowid);
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'CREATE',
          entidade: 'receitas_medicas',
          entidadeId: recId,
          detalhes: `Receita emitida para ${agendamento.pacienteNome} (${itens.length} medicamento(s))`,
        });
        return recId;
      })();

      broadcastAgenda({
        type: 'agenda:changed',
        action: 'updated',
        appointmentId: agendamentoId,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });

      res.status(201).json({ item: fetchReceitaById(db, createdId) });
    },
  );

  app.post(
    '/api/receitas/:id/registrar-acao',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const id = Number(req.params.id);
      const tipo = String(req.body?.tipo ?? '').trim().toUpperCase();
      if (!Number.isInteger(id) || id <= 0 || (tipo !== 'IMPRESSAO' && tipo !== 'WHATSAPP')) {
        res.status(400).json({ error: 'VALIDATION', message: 'Ação de receita inválida.' });
        return;
      }
      const existing = fetchReceitaById(db, id);
      if (!existing) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Receita médica não encontrada.' });
        return;
      }
      const ts = nowIso();
      db.transaction(() => {
        if (tipo === 'IMPRESSAO') {
          db.prepare('UPDATE receitas_medicas SET impresso_em = ?, atualizado_em = ? WHERE id = ?').run(ts, ts, id);
        } else {
          db.prepare('UPDATE receitas_medicas SET enviado_whatsapp_em = ?, atualizado_em = ? WHERE id = ?').run(ts, ts, id);
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'EXPORT',
          entidade: 'receitas_medicas',
          entidadeId: id,
          detalhes:
            tipo === 'IMPRESSAO'
              ? `Impressão / PDF de receita médica #${id} (${existing.pacienteNome})`
              : `Envio de receita médica #${id} via WhatsApp (${existing.pacienteNome})`,
        });
      })();

      res.json({ item: fetchReceitaById(db, id) });
    },
  );

  // ── ATESTADOS MÉDICOS DE AFASTAMENTO ───────────────────────────────────────
  app.post(
    '/api/atestados',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const agendamentoId = Number(req.body?.agendamentoId);
      const tipoReq = String(req.body?.tipo ?? 'Afastamento Laboral / Escolar').trim();
      const tipo = TIPOS_ATESTADO.includes(tipoReq as TipoAtestado)
        ? (tipoReq as TipoAtestado)
        : 'Afastamento Laboral / Escolar';
      const dataInicio = String(req.body?.dataInicio ?? getTodayIsoLocal()).trim();
      const diasAfastamento = Math.min(180, Math.max(1, parseInt(String(req.body?.diasAfastamento ?? '1'), 10) || 1));
      const horarioInicio = String(req.body?.horarioInicio ?? '').trim();
      const horarioFim = String(req.body?.horarioFim ?? '').trim();
      const cid10 = String(req.body?.cid10 ?? '').trim().toUpperCase().slice(0, 12);
      const incluirCid = Boolean(req.body?.incluirCid);
      const autorizacaoPacienteCid = Boolean(req.body?.autorizacaoPacienteCid);
      const textoAtestado = String(req.body?.textoAtestado ?? '').trim();
      const observacoes = String(req.body?.observacoes ?? '').trim();

      if (!Number.isInteger(agendamentoId) || agendamentoId <= 0) {
        res.status(400).json({ error: 'VALIDATION', message: 'Agendamento inválido para emissão do atestado.' });
        return;
      }
      if (!isValidIsoDate(dataInicio)) {
        res.status(400).json({ error: 'VALIDATION', message: 'Data de início inválida (use AAAA-MM-DD).' });
        return;
      }
      if (textoAtestado.length < 15) {
        res.status(400).json({ error: 'VALIDATION', message: 'Informe o texto completo do atestado médico.' });
        return;
      }
      if (incluirCid && !cid10) {
        res.status(400).json({ error: 'VALIDATION', message: 'Informe o código CID-10 para incluí-lo no atestado.' });
        return;
      }
      if (incluirCid && !autorizacaoPacienteCid) {
        res.status(400).json({
          error: 'VALIDATION',
          message: 'Para incluir o CID-10 no atestado é obrigatória a autorização expressa do paciente (Resolução CFM nº 1.658/2002).',
        });
        return;
      }

      const agendamento = fetchAgendamentoById(db, agendamentoId);
      if (!agendamento) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Agendamento não encontrado.' });
        return;
      }

      const dataRetorno =
        tipo === 'Declaração de Comparecimento' ? dataInicio : addDaysToIso(dataInicio, diasAfastamento);
      const ts = nowIso();

      const createdId = db.transaction(() => {
        let atend = db
          .prepare('SELECT id FROM atendimentos_medicos WHERE agendamento_id = ?')
          .get(agendamentoId) as { id: number } | undefined;

        if (!atend) {
          const aInfo = db
            .prepare(
              `INSERT INTO atendimentos_medicos (
                agendamento_id, paciente_id, paciente_nome, medico_id, anamnese, exame_fisico,
                hipotese_diagnostica, cid10, conduta, version, criado_em, atualizado_em
              ) VALUES (?, ?, ?, ?, ?, '', '', ?, 'Atestado médico emitido em atendimento', 1, ?, ?)`,
            )
            .run(agendamentoId, agendamento.pacienteId, agendamento.pacienteNome, agendamento.medicoId, agendamento.motivo || '', cid10, ts, ts);
          atend = { id: Number(aInfo.lastInsertRowid) };
        }

        const rInfo = db
          .prepare(
            `INSERT INTO atestados_medicos (
              atendimento_id, agendamento_id, paciente_id, paciente_nome, medico_id,
              tipo, data_inicio, dias_afastamento, data_retorno,
              horario_inicio, horario_fim, cid10, incluir_cid, autorizacao_paciente_cid,
              texto_atestado, observacoes, criado_em, atualizado_em
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            atend.id,
            agendamentoId,
            agendamento.pacienteId,
            agendamento.pacienteNome,
            agendamento.medicoId,
            tipo,
            dataInicio,
            diasAfastamento,
            dataRetorno,
            horarioInicio,
            horarioFim,
            incluirCid ? cid10 : '',
            incluirCid ? 1 : 0,
            autorizacaoPacienteCid ? 1 : 0,
            textoAtestado,
            observacoes,
            ts,
            ts,
          );
        const atId = Number(rInfo.lastInsertRowid);
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'CREATE',
          entidade: 'atestados_medicos',
          entidadeId: atId,
          detalhes: `Atestado médico (${tipo}, ${diasAfastamento} dia(s)) emitido para ${agendamento.pacienteNome}`,
        });
        return atId;
      })();

      broadcastAgenda({
        type: 'agenda:changed',
        action: 'updated',
        appointmentId: agendamentoId,
        actorName: req.authUser!.nomeCompleto,
        timestamp: ts,
      });

      res.status(201).json({ item: fetchAtestadoById(db, createdId) });
    },
  );

  app.post(
    '/api/atestados/:id/registrar-acao',
    requireAuth,
    requireRoles('Administrador', 'Medico'),
    (req: AuthenticatedRequest, res) => {
      const id = Number(req.params.id);
      const tipo = String(req.body?.tipo ?? '').trim().toUpperCase();
      if (!Number.isInteger(id) || id <= 0 || (tipo !== 'IMPRESSAO' && tipo !== 'WHATSAPP')) {
        res.status(400).json({ error: 'VALIDATION', message: 'Ação de atestado inválida.' });
        return;
      }
      const existing = fetchAtestadoById(db, id);
      if (!existing) {
        res.status(404).json({ error: 'NOT_FOUND', message: 'Atestado médico não encontrado.' });
        return;
      }
      const ts = nowIso();
      db.transaction(() => {
        if (tipo === 'IMPRESSAO') {
          db.prepare('UPDATE atestados_medicos SET impresso_em = ?, atualizado_em = ? WHERE id = ?').run(ts, ts, id);
        } else {
          db.prepare('UPDATE atestados_medicos SET enviado_whatsapp_em = ?, atualizado_em = ? WHERE id = ?').run(ts, ts, id);
        }
        logAuditLgpd(db, {
          usuarioId: req.authUser!.sub,
          usuarioLogin: req.authUser!.nomeUsuario,
          acao: 'EXPORT',
          entidade: 'atestados_medicos',
          entidadeId: id,
          detalhes:
            tipo === 'IMPRESSAO'
              ? `Impressão / PDF de atestado médico #${id} (${existing.pacienteNome})`
              : `Envio de atestado médico #${id} via WhatsApp (${existing.pacienteNome})`,
        });
      })();

      res.json({ item: fetchAtestadoById(db, id) });
    },
  );

  return app;
}
