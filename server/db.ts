import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

export interface Migration {
  version: number;
  name: string;
  up: (db: Database.Database) => void;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayOffsetIso(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const migrations: Migration[] = [
  {
    version: 1,
    name: 'V1__schema_inicial',
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS usuarios (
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

        CREATE INDEX IF NOT EXISTS idx_medicos_nome ON medicos(nome);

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

        CREATE INDEX IF NOT EXISTS idx_enfermeiros_nome ON enfermeiros(nome);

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
        CREATE INDEX IF NOT EXISTS idx_agendamentos_paciente ON agendamentos(paciente_id);
        CREATE INDEX IF NOT EXISTS idx_agendamentos_medico ON agendamentos(medico_id);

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

        CREATE INDEX IF NOT EXISTS idx_audit_log_criado ON audit_log_lgpd(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_audit_log_entidade ON audit_log_lgpd(entidade, entidade_id);
      `);
    },
  },
  {
    version: 2,
    name: 'V2__dados_clinicos_iniciais',
    up: (db) => {
      const ts = nowIso();
      const countMed = (db.prepare('SELECT COUNT(*) as c FROM medicos').get() as { c: number }).c;
      if (countMed > 0) return;

      const insertMed = db.prepare(`
        INSERT INTO medicos (nome, crm, especialidade, ativo, version, criado_em, atualizado_em)
        VALUES (?, ?, ?, 1, 1, ?, ?)
      `);
      const med1 = Number(insertMed.run('Dra. Camila Vasconcelos', 'CRM-SP 142890', 'Cardiologia', ts, ts).lastInsertRowid);
      const med2 = Number(insertMed.run('Dr. Henrique Albuquerque', 'CRM-SP 118432', 'Clínica Médica', ts, ts).lastInsertRowid);
      const med3 = Number(insertMed.run('Dra. Beatriz Montenegro', 'CRM-SP 165210', 'Pediatria', ts, ts).lastInsertRowid);
      const med4 = Number(insertMed.run('Dr. Rafael Queiroz', 'CRM-SP 130774', 'Ginecologia', ts, ts).lastInsertRowid);

      const insertEnf = db.prepare(`
        INSERT INTO enfermeiros (nome, coren, setor, turno, ativo, version, criado_em, atualizado_em)
        VALUES (?, ?, ?, ?, 1, 1, ?, ?)
      `);
      insertEnf.run('Enf. Mariana Nogueira', 'COREN-SP 412980', 'Ambulatório Adulto', 'Manhã', ts, ts);
      insertEnf.run('Enf. Lucas Ferreira', 'COREN-SP 529104', 'Emergência Adulto', 'Tarde', ts, ts);
      insertEnf.run('Enf. Patrícia Menezes', 'COREN-SP 398451', 'Pediatria', 'Manhã', ts, ts);
      insertEnf.run('Enf. Thiago Duarte', 'COREN-SP 601233', 'Geriatria', 'Noite', ts, ts);

      const insertPac = db.prepare(`
        INSERT INTO pacientes (
          nome, nome_mae, nome_pai, data_nascimento, cpf, rg, tel_residencial, tel_celular,
          cep, rua, numero, complemento, bairro, cidade, uf, version, criado_em, atualizado_em
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `);
      // CPFs válidos matematicamente para testes de cadastro/edição
      const pac1 = Number(
        insertPac.run(
          'Ana Clara Oliveira', 'Marta Oliveira', 'José Oliveira', '1988-04-12',
          '52998224725', '34.512.890-1', '(11) 3241-8890', '(11) 98765-4321',
          '01310-100', 'Avenida Paulista', '1578', 'Apto 42', 'Bela Vista', 'São Paulo', 'SP', ts, ts,
        ).lastInsertRowid,
      );
      const pac2 = Number(
        insertPac.run(
          'Bruno Santos Mendes', 'Lúcia Santos', 'Carlos Mendes', '1976-09-23',
          '11144477735', '28.901.442-5', '', '(11) 99123-7744',
          '04538-132', 'Avenida Brigadeiro Faria Lima', '3477', 'Conj 12', 'Itaim Bibi', 'São Paulo', 'SP', ts, ts,
        ).lastInsertRowid,
      );
      const pac3 = Number(
        insertPac.run(
          'Helena Costa Ferreira', 'Fernanda Costa', 'Roberto Ferreira', '2017-11-05',
          '39053344705', '54.118.220-8', '(11) 3812-4019', '(11) 97654-1122',
          '05424-020', 'Rua Pais Leme', '215', '', 'Pinheiros', 'São Paulo', 'SP', ts, ts,
        ).lastInsertRowid,
      );
      const pac4 = Number(
        insertPac.run(
          'Eduardo Lima Rocha', 'Sônia Lima', 'Antônio Rocha', '1959-01-19',
          '71428793860', '19.442.103-X', '(11) 2901-5530', '(11) 98440-9080',
          '02011-200', 'Rua Voluntários da Pátria', '1980', 'Casa 2', 'Santana', 'São Paulo', 'SP', ts, ts,
        ).lastInsertRowid,
      );

      const hoje = todayOffsetIso(0);
      const amanha = todayOffsetIso(1);
      const ontem = todayOffsetIso(-1);

      const insertAge = db.prepare(`
        INSERT INTO agendamentos (
          paciente_id, medico_id, data_agendamento, horario, periodo, motivo, status, version, criado_em, atualizado_em
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `);
      insertAge.run(pac1, med1, hoje, '08:30', 'Manhã', 'Avaliação cardiológica de rotina e eletrocardiograma', 'Concluído', ts, ts);
      insertAge.run(pac2, med2, hoje, '09:30', 'Manhã', 'Check-up clínico anual e revisão de exames laboratoriais', 'Confirmado', ts, ts);
      insertAge.run(pac3, med3, hoje, '10:30', 'Manhã', 'Consulta pediátrica de acompanhamento de crescimento', 'Em Atendimento', ts, ts);
      insertAge.run(pac4, med1, hoje, '14:00', 'Tarde', 'Acompanhamento de pressão arterial', 'Agendado', ts, ts);
      insertAge.run(pac1, med4, hoje, '15:30', 'Tarde', 'Consulta ginecológica preventiva', 'Agendado', ts, ts);
      insertAge.run(pac2, med2, amanha, '09:00', 'Manhã', 'Retorno com resultado de hemograma', 'Agendado', ts, ts);
      insertAge.run(pac3, med3, amanha, '14:30', 'Tarde', 'Avaliação respiratória', 'Confirmado', ts, ts);
      insertAge.run(pac4, med2, ontem, '11:00', 'Manhã', 'Dor lombar crônica', 'Concluído', ts, ts);
    },
  },
  {
    version: 3,
    name: 'V3__triagem_atendimento_receitas',
    up: (db) => {
      db.exec(`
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
          glicemia_contexto TEXT NOT NULL DEFAULT 'Aleatória'
            CHECK (glicemia_contexto IN ('Jejum', 'Pós-prandial', 'Aleatória')),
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
          FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT
        );

        CREATE INDEX IF NOT EXISTS idx_triagens_paciente ON triagens_enfermagem(paciente_id);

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
          FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
          FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
        );

        CREATE INDEX IF NOT EXISTS idx_atendimentos_paciente ON atendimentos_medicos(paciente_id);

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
          FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
          FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
        );

        CREATE INDEX IF NOT EXISTS idx_receitas_atendimento ON receitas_medicas(atendimento_id);
        CREATE INDEX IF NOT EXISTS idx_receitas_paciente ON receitas_medicas(paciente_id);
      `);

      // Seed de exemplo clínico para consulta já em andamento / confirmada
      const ts = nowIso();
      const firstAge = db
        .prepare("SELECT id, paciente_id, medico_id FROM agendamentos WHERE status = 'Em Atendimento' ORDER BY id LIMIT 1")
        .get() as { id: number; paciente_id: number; medico_id: number } | undefined;

      if (firstAge) {
        db.prepare(`
          INSERT OR IGNORE INTO triagens_enfermagem (
            agendamento_id, paciente_id, enfermeiro_nome, enfermeiro_coren,
            pa_sistolica, pa_diastolica, temperatura, glicemia, glicemia_contexto,
            frequencia_cardiaca, frequencia_respiratoria, saturacao_o2, peso_kg, altura_cm, escala_dor,
            classificacao_risco, sintomas_json, outros_sintomas, alergias_conhecidas, anotacoes_enfermagem,
            version, criado_em, atualizado_em
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        `).run(
          firstAge.id,
          firstAge.paciente_id,
          'Enf. Patrícia Menezes',
          'COREN-SP 398451',
          110,
          70,
          38.1,
          96,
          'Aleatória',
          104,
          20,
          97,
          26.5,
          126,
          4,
          'Urgente',
          JSON.stringify(['Febre / Calafrios', 'Tosse / Coriza']),
          'Coriza hialina há 2 dias',
          'Dipirona (relato familiar de urticária prévia)',
          'Paciente hidratada, eupneica em ar ambiente, febril na aferição inicial. Acompanhante orientou início dos sintomas há 48h.',
          ts,
          ts,
        );
      }
    },
  },
  {
    version: 4,
    name: 'V4__campo_atendimento_profissionais',
    up: (db) => {
      const medCols = db.prepare('PRAGMA table_info(medicos)').all() as { name: string }[];
      if (!medCols.some((c) => c.name === 'atendimento')) {
        db.exec("ALTER TABLE medicos ADD COLUMN atendimento TEXT NOT NULL DEFAULT 'Ambulatório / Consultório';");
      }

      const enfCols = db.prepare('PRAGMA table_info(enfermeiros)').all() as { name: string }[];
      if (!enfCols.some((c) => c.name === 'atendimento')) {
        db.exec("ALTER TABLE enfermeiros ADD COLUMN atendimento TEXT NOT NULL DEFAULT 'Triagem e Classificação de Risco';");
      }

      db.prepare("UPDATE enfermeiros SET atendimento = 'Urgência e Emergência' WHERE setor LIKE 'Emergência%' AND atendimento = 'Triagem e Classificação de Risco'").run();
      db.prepare("UPDATE enfermeiros SET atendimento = 'Assistência / Internação' WHERE (setor LIKE 'Internação%' OR setor = 'Geriatria') AND atendimento = 'Triagem e Classificação de Risco'").run();
    },
  },
  {
    version: 5,
    name: 'V5__atestados_medicos',
    up: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS atestados_medicos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          atendimento_id INTEGER NOT NULL,
          agendamento_id INTEGER NOT NULL,
          paciente_id INTEGER NOT NULL,
          medico_id INTEGER NOT NULL,
          tipo TEXT NOT NULL,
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
          FOREIGN KEY (paciente_id) REFERENCES pacientes(id) ON DELETE RESTRICT,
          FOREIGN KEY (medico_id) REFERENCES medicos(id) ON DELETE RESTRICT
        );

        CREATE INDEX IF NOT EXISTS idx_atestados_atendimento ON atestados_medicos(atendimento_id);
        CREATE INDEX IF NOT EXISTS idx_atestados_paciente ON atestados_medicos(paciente_id);
      `);
    },
  },
  {
    version: 6,
    name: 'V6__paciente_nome_atendimentos',
    up: (db) => {
      const addColumnIfMissing = (table: string) => {
        const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
        if (!cols.some((c) => c.name === 'paciente_nome')) {
          db.exec(`ALTER TABLE ${table} ADD COLUMN paciente_nome TEXT NOT NULL DEFAULT '';`);
        }
        db.exec(
          `UPDATE ${table}
             SET paciente_nome = COALESCE((SELECT p.nome FROM pacientes p WHERE p.id = ${table}.paciente_id), '')
           WHERE paciente_nome = '';`,
        );
      };

      addColumnIfMissing('triagens_enfermagem');
      addColumnIfMissing('atendimentos_medicos');
      addColumnIfMissing('receitas_medicas');
      addColumnIfMissing('atestados_medicos');

      db.exec(`
        CREATE INDEX IF NOT EXISTS idx_atendimentos_paciente_nome ON atendimentos_medicos(paciente_nome);
        CREATE INDEX IF NOT EXISTS idx_triagens_paciente_nome ON triagens_enfermagem(paciente_nome);
      `);
    },
  },
];

function ensureEnfermeiroProfileConstraint(db: Database.Database): void {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'usuarios'")
    .get() as { sql: string } | undefined;
  if (!row || row.sql.includes("'Enfermeiro'")) {
    return;
  }

  db.pragma('foreign_keys = OFF');
  db.transaction(() => {
    db.exec(`
      CREATE TABLE usuarios_new (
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
      INSERT INTO usuarios_new (id, nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
      SELECT id, nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em FROM usuarios;
      DROP TABLE usuarios;
      ALTER TABLE usuarios_new RENAME TO usuarios;
    `);
  })();
}

export function openClinicDatabase(dbPath?: string): Database.Database {
  const resolvedPath =
    dbPath || process.env.SQLITE_DB_PATH || path.resolve(process.cwd(), 'data', 'clinica.db');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  ensureEnfermeiroProfileConstraint(db);
  // Configurações obrigatórias do SQLite em disco local
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');

  runMigrations(db);
  syncEnvAdminIfConfigured(db);
  return db;
}

export function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_em TEXT NOT NULL
    );
  `);

  const appliedRows = db.prepare('SELECT version FROM schema_migrations').all() as { version: number }[];
  const applied = new Set(appliedRows.map((r) => r.version));

  const pending = migrations.filter((m) => !applied.has(m.version));
  if (pending.length === 0) return;

  db.pragma('foreign_keys = OFF');
  try {
    const applyTx = db.transaction((migration: Migration) => {
      migration.up(db);
      db.prepare('INSERT INTO schema_migrations (version, name, applied_em) VALUES (?, ?, ?)').run(
        migration.version,
        migration.name,
        nowIso(),
      );
    });

    for (const migration of pending) {
      applyTx(migration);
    }
  } finally {
    db.pragma('foreign_keys = ON');
  }
}

export function syncEnvAdminIfConfigured(db: Database.Database): void {
  const envPass = process.env.CLINIC_ADMIN_PASSCODE?.trim();
  if (!envPass) return;

  const ts = nowIso();
  const hash = bcrypt.hashSync(envPass, 10);
  const existing = db
    .prepare("SELECT id FROM usuarios WHERE nome_usuario = 'admin' COLLATE NOCASE")
    .get() as { id: number } | undefined;

  if (existing) {
    db.prepare(
      "UPDATE usuarios SET senha_hash = ?, perfil = 'Administrador', ativo = 1, atualizado_em = ? WHERE id = ?",
    ).run(hash, ts, existing.id);
  } else {
    db.prepare(
      `INSERT INTO usuarios (nome_usuario, nome_completo, senha_hash, perfil, ativo, version, criado_em, atualizado_em)
       VALUES ('admin', 'Administrador do Sistema', ?, 'Administrador', 1, 1, ?, ?)`,
    ).run(hash, ts, ts);
  }
}

export function logAuditLgpd(
  db: Database.Database,
  params: {
    usuarioId: number | null;
    usuarioLogin: string;
    acao: 'VIEW' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'LOGIN' | 'LOGIN_FAIL';
    entidade: string;
    entidadeId?: number | null;
    detalhes: string;
  },
): void {
  db.prepare(
    `INSERT INTO audit_log_lgpd (usuario_id, usuario_login, acao, entidade, entidade_id, detalhes, criado_em)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    params.usuarioId,
    params.usuarioLogin,
    params.acao,
    params.entidade,
    params.entidadeId ?? null,
    params.detalhes,
    nowIso(),
  );
}
