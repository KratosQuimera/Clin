import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, test } from 'node:test';
import { createClinicApp } from '../server/app.ts';
import { openClinicDatabase } from '../server/db.ts';
import { buildAtestadoDefaultText, searchCid10 } from '../src/shared/clinic.ts';

let server: http.Server;
let baseUrl = '';
let db: ReturnType<typeof openClinicDatabase>;
let adminToken = '';
let recepToken = '';
let broadcastEvents: unknown[] = [];

before(async () => {
  delete process.env.CLINIC_ADMIN_PASSCODE;
  db = openClinicDatabase(':memory:');
  const app = createClinicApp(db, {
    broadcastAgenda: (evt) => {
      broadcastEvents.push(evt);
    },
  });
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address() as { port: number };
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  db.close();
});

async function api(path: string, opts: RequestInit = {}, token?: string) {
  const headers = new Headers(opts.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (opts.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(`${baseUrl}${path}`, { ...opts, headers });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = { raw: text };
    }
  }
  return { status: res.status, json, text };
}

test('1. SQLite ativa foreign_keys e busy_timeout', () => {
  const fk = db.pragma('foreign_keys', { simple: true });
  const bt = db.pragma('busy_timeout', { simple: true });
  assert.equal(fk, 1);
  assert.equal(bt, 5000);
});

test('2. Bootstrap admin, login BCrypt, sem vazamento de senha e RBAC no backend', async () => {
  const statusRes = await api('/api/auth/status');
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.json.needsBootstrap, true);

  const bootRes = await api('/api/auth/bootstrap-admin', {
    method: 'POST',
    body: JSON.stringify({
      nomeUsuario: 'admin',
      nomeCompleto: 'Administrador Clínica',
      senha: 'SenhaForte123',
      confirmarSenha: 'SenhaForte123',
    }),
  });
  assert.equal(bootRes.status, 201);
  adminToken = String(bootRes.json.token);
  assert.ok(adminToken.length > 20);
  assert.equal((bootRes.json.user as Record<string, unknown>).senha_hash, undefined);

  // Cria Recepcionista e confirma que não vê usuários nem auditoria
  const createUserRes = await api(
    '/api/usuarios',
    {
      method: 'POST',
      body: JSON.stringify({
        nomeUsuario: 'maria.recep',
        nomeCompleto: 'Maria da Recepção',
        perfil: 'Recepcionista',
        senha: 'Recep1234',
        confirmarSenha: 'Recep1234',
      }),
    },
    adminToken,
  );
  assert.equal(createUserRes.status, 201);
  const createdUser = createUserRes.json.item as Record<string, unknown>;
  assert.equal(createdUser.nomeUsuario, 'maria.recep');
  assert.equal(createdUser.nomeCompleto, 'Maria da Recepção');
  assert.equal(createdUser.senhaHash, undefined);

  // Corrige bug legado: alterar usuário NÃO pode inverter nomeUsuario e nomeCompleto
  const updateUserRes = await api(
    `/api/usuarios/${createdUser.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        nomeUsuario: 'maria.atendimento',
        nomeCompleto: 'Maria Clara Recepção',
        perfil: 'Recepcionista',
        ativo: true,
        version: createdUser.version,
      }),
    },
    adminToken,
  );
  assert.equal(updateUserRes.status, 200);
  const updatedUser = updateUserRes.json.item as Record<string, unknown>;
  assert.equal(updatedUser.nomeUsuario, 'maria.atendimento');
  assert.equal(updatedUser.nomeCompleto, 'Maria Clara Recepção');

  const loginRecep = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'maria.atendimento', senha: 'Recep1234' }),
  });
  assert.equal(loginRecep.status, 200);
  recepToken = String(loginRecep.json.token);

  const forbiddenUsers = await api('/api/usuarios', {}, recepToken);
  assert.equal(forbiddenUsers.status, 403);

  const forbiddenAudit = await api('/api/auditoria', {}, recepToken);
  assert.equal(forbiddenAudit.status, 403);
});

test('3. Enfermeiro grava parâmetros na ordem correta na edição e persiste campo atendimento', async () => {
  const createRes = await api(
    '/api/enfermeiros',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Enf. Carla Dias',
        coren: 'COREN-SP 998877',
        setor: 'Internação Adulto',
        turno: 'Manhã',
        atendimento: 'Assistência / Internação',
      }),
    },
    adminToken,
  );
  assert.equal(createRes.status, 201);
  const enf = createRes.json.item as Record<string, unknown>;
  assert.equal(enf.atendimento, 'Assistência / Internação');

  const editRes = await api(
    `/api/enfermeiros/${enf.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        nome: 'Enf. Carla Dias',
        coren: 'COREN-SP 998878',
        setor: 'Geriatria',
        turno: 'Noite',
        atendimento: 'Triagem e Classificação de Risco',
        ativo: true,
        version: enf.version,
      }),
    },
    adminToken,
  );
  assert.equal(editRes.status, 200);
  const updated = editRes.json.item as Record<string, unknown>;
  assert.equal(updated.coren, 'COREN-SP 998878');
  assert.equal(updated.setor, 'Geriatria');
  assert.equal(updated.turno, 'Noite');
  assert.equal(updated.atendimento, 'Triagem e Classificação de Risco');
});

test('4. Pacientes: validação de CPF, controle otimista 409 e auditoria LGPD', async () => {
  const badCpf = await api(
    '/api/pacientes',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Teste Inválido',
        nomeMae: 'Mãe Teste',
        dataNascimento: '1990-05-20',
        cpf: '111.111.111-11',
      }),
    },
    recepToken,
  );
  assert.equal(badCpf.status, 400);

  const okPac = await api(
    '/api/pacientes',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'João Pedro Silva',
        nomeMae: 'Maria Silva',
        dataNascimento: '1992-08-15',
        cpf: '52998224725',
      }),
    },
    recepToken,
  );
  // 52998224725 já existe na seed -> testa também unicidade de CPF!
  assert.equal(okPac.status, 409);

  const validNewPac = await api(
    '/api/pacientes',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'João Pedro Silva',
        nomeMae: 'Maria Silva',
        dataNascimento: '1992-08-15',
        cpf: '93541134780',
        telCelular: '(11) 98888-7777',
      }),
    },
    recepToken,
  );
  assert.equal(validNewPac.status, 201);
  const pac = validNewPac.json.item as Record<string, unknown>;

  // Primeira edição avança version de 1 -> 2
  const edit1 = await api(
    `/api/pacientes/${pac.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        nome: 'João Pedro Silva Junior',
        nomeMae: 'Maria Silva',
        dataNascimento: '1992-08-15',
        cpf: '93541134780',
        version: 1,
      }),
    },
    recepToken,
  );
  assert.equal(edit1.status, 200);

  // Segunda edição com version=1 (desatualizada) deve retornar 409 Conflict
  const staleEdit = await api(
    `/api/pacientes/${pac.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        nome: 'Sobrescrita Indevida',
        nomeMae: 'Maria Silva',
        dataNascimento: '1992-08-15',
        cpf: '93541134780',
        version: 1,
      }),
    },
    adminToken,
  );
  assert.equal(staleEdit.status, 409);
  assert.equal(staleEdit.json.error, 'CONFLICT');

  // Auditoria LGPD registrou CREATE e UPDATE
  const auditRes = await api('/api/auditoria?entidade=pacientes', {}, adminToken);
  assert.equal(auditRes.status, 200);
  const logs = auditRes.json.items as Array<Record<string, unknown>>;
  assert.ok(logs.some((l) => l.acao === 'CREATE' && l.entidadeId === pac.id));
  assert.ok(logs.some((l) => l.acao === 'UPDATE' && l.entidadeId === pac.id));
});

test('5. Agenda: bloqueio de horário duplicado por médico, cancelamento libera horário e CSV', async () => {
  broadcastEvents = [];
  const create1 = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: 1,
        medicoId: 1,
        dataAgendamento: '2027-03-10',
        horario: '10:00',
        motivo: 'Retorno cardiologia',
      }),
    },
    recepToken,
  );
  assert.equal(create1.status, 201);
  assert.equal(broadcastEvents.length, 1);
  const ag1 = create1.json.item as Record<string, unknown>;

  // Outro paciente tentando o mesmo médico, mesma data e mesmo horário -> 409 SLOT_OCCUPIED
  const dupSlot = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: 2,
        medicoId: 1,
        dataAgendamento: '2027-03-10',
        horario: '10:00',
        motivo: 'Consulta concorrente',
      }),
    },
    adminToken,
  );
  assert.equal(dupSlot.status, 409);
  assert.equal(dupSlot.json.error, 'SLOT_OCCUPIED');

  // Cancelar ag1 libera o horário
  const cancelRes = await api(
    `/api/agendamentos/${ag1.id}/cancelar`,
    {
      method: 'PATCH',
      body: JSON.stringify({ version: ag1.version }),
    },
    recepToken,
  );
  assert.equal(cancelRes.status, 200);

  // Agora o novo paciente consegue agendar no mesmo horário!
  const retrySlot = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: 2,
        medicoId: 1,
        dataAgendamento: '2027-03-10',
        horario: '10:00',
        motivo: 'Encaixe após cancelamento',
      }),
    },
    adminToken,
  );
  assert.equal(retrySlot.status, 201);

  // Exportação CSV retorna conteúdo válido
  const csvRes = await api('/api/relatorios/agendamentos/csv?dataInicio=2027-03-10&dataFim=2027-03-10', {}, recepToken);
  assert.equal(csvRes.status, 200);
  assert.ok(csvRes.text.includes('Encaixe após cancelamento'));
});

test('6. Campo atendimento em Médico, RBAC de Enfermeiro, Triagem, Atendimento Médico e Receituário', async () => {
  // Médico com campo atendimento personalizado
  const medRes = await api(
    '/api/medicos',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Dr. Bruno Almeida',
        crm: 'CRM-SP 654321',
        especialidade: 'Cardiologia',
        atendimento: 'Pronto-Atendimento / Urgência',
      }),
    },
    adminToken,
  );
  assert.equal(medRes.status, 201);
  const med = medRes.json.item as Record<string, unknown>;
  assert.equal(med.atendimento, 'Pronto-Atendimento / Urgência');

  // Cria usuário Enfermeiro e usuário Médico
  await api(
    '/api/usuarios',
    {
      method: 'POST',
      body: JSON.stringify({
        nomeUsuario: 'enf.carla',
        nomeCompleto: 'Enf. Carla Dias',
        perfil: 'Enfermeiro',
        senha: 'Enf12345',
        confirmarSenha: 'Enf12345',
      }),
    },
    adminToken,
  );
  await api(
    '/api/usuarios',
    {
      method: 'POST',
      body: JSON.stringify({
        nomeUsuario: 'dr.bruno',
        nomeCompleto: 'Dr. Bruno Almeida',
        perfil: 'Medico',
        senha: 'Med12345',
        confirmarSenha: 'Med12345',
      }),
    },
    adminToken,
  );

  const enfLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'enf.carla', senha: 'Enf12345' }),
  });
  assert.equal(enfLogin.status, 200);
  const enfToken = String(enfLogin.json.token);

  const medLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'dr.bruno', senha: 'Med12345' }),
  });
  assert.equal(medLogin.status, 200);
  const medToken = String(medLogin.json.token);

  // Cria agendamento para atendimento clínico
  const agRes = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: 1,
        medicoId: med.id,
        dataAgendamento: '2027-04-15',
        horario: '14:00',
        motivo: 'Dor torácica aos esforços',
      }),
    },
    recepToken,
  );
  assert.equal(agRes.status, 201);
  const ag = agRes.json.item as Record<string, unknown>;

  // RBAC: Recepcionista não acessa triagem nem atendimento médico
  const recepTriagem = await api(`/api/triagens/agendamento/${ag.id}`, {}, recepToken);
  assert.equal(recepTriagem.status, 403);

  // RBAC: Enfermeiro não acessa prontuário médico nem emissão de receitas
  const enfAtend = await api(`/api/atendimentos/agendamento/${ag.id}`, {}, enfToken);
  assert.equal(enfAtend.status, 403);

  // Enfermeiro registra triagem e inicia atendimento
  const triagemRes = await api(
    `/api/triagens/agendamento/${ag.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        enfermeiroNome: 'Enf. Carla Dias',
        enfermeiroCoren: 'COREN-SP 998878',
        paSistolica: 160,
        paDiastolica: 100,
        temperatura: 37.9,
        saturacaoO2: 96,
        classificacaoRisco: 'Urgente',
        sintomas: ['Dor torácica'],
        alergiasConhecidas: 'Dipirona',
        iniciarAtendimento: true,
      }),
    },
    enfToken,
  );
  assert.equal(triagemRes.status, 201);
  const triagem = triagemRes.json.item as Record<string, unknown>;
  assert.equal(triagem.classificacaoRisco, 'Urgente');
  assert.equal((triagemRes.json.agendamento as Record<string, unknown>).status, 'Em Atendimento');

  // Conflito otimista 409 ao salvar triagem com version antiga
  const staleTriagem = await api(
    `/api/triagens/agendamento/${ag.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        version: 99,
        enfermeiroNome: 'Enf. Carla Dias',
        classificacaoRisco: 'Pouco Urgente',
      }),
    },
    enfToken,
  );
  assert.equal(staleTriagem.status, 409);

  // RBAC: Médico não sobrescreve triagem de enfermagem
  const medEditTriagem = await api(
    `/api/triagens/agendamento/${ag.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        version: triagem.version,
        enfermeiroNome: 'Dr. Bruno',
        classificacaoRisco: 'Pouco Urgente',
      }),
    },
    medToken,
  );
  assert.equal(medEditTriagem.status, 403);

  // Médico lê triagem e registra atendimento concluindo a consulta
  const medRead = await api(`/api/atendimentos/agendamento/${ag.id}`, {}, medToken);
  assert.equal(medRead.status, 200);
  assert.equal((medRead.json.triagem as Record<string, unknown>).alergiasConhecidas, 'Dipirona');

  const atendRes = await api(
    `/api/atendimentos/agendamento/${ag.id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        anamnese: 'Paciente relata precordialgia ao esforço há 2 dias.',
        exameFisico: 'PA 160x100 mmHg, RCR 2T sem sopros.',
        hipoteseDiagnostica: 'Hipertensão arterial sistêmica descompensada',
        cid10: 'I10',
        conduta: 'Solicitado ECG e exames laboratoriais; ajustada medicação.',
        finalizarConsulta: true,
      }),
    },
    medToken,
  );
  assert.equal(atendRes.status, 201);
  assert.equal((atendRes.json.agendamento as Record<string, unknown>).status, 'Concluído');

  // Médico emite receita e registra impressão/PDF
  const recRes = await api(
    '/api/receitas',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: ag.id,
        validadeDias: 30,
        orientacoesGerais: 'Controlar pressão arterial diariamente.',
        itens: [
          {
            medicamento: 'Losartana 50mg',
            dosagem: '1 comprimido',
            via: 'Oral',
            frequencia: '1x ao dia',
            duracao: 'Uso contínuo',
            observacoes: 'Tomar pela manhã',
          },
        ],
      }),
    },
    medToken,
  );
  assert.equal(recRes.status, 201);
  const rec = recRes.json.item as Record<string, unknown>;

  const pdfAudit = await api(
    `/api/receitas/${rec.id}/registrar-acao`,
    {
      method: 'POST',
      body: JSON.stringify({ tipo: 'IMPRESSAO' }),
    },
    medToken,
  );
  assert.equal(pdfAudit.status, 200);
  assert.ok((pdfAudit.json.item as Record<string, unknown>).impressoEm);
});

test('7. Pesquisa direta CID-10 e emissão de Atestado Médico de Afastamento (CFM)', async () => {
  // Pesquisa direta CID-10 sem distinção de acentos ou caixa
  const byName = searchCid10('lombalgia');
  assert.ok(byName.some((c) => c.codigo === 'M54.5'));
  const byCode = searchCid10('i10');
  assert.ok(byCode.some((c) => c.codigo === 'I10'));

  const defaultText = buildAtestadoDefaultText({
    tipo: 'Afastamento Laboral / Escolar',
    pacienteNome: 'Maria da Silva',
    pacienteCpf: '111.222.333-44',
    dataInicio: '2027-04-15',
    diasAfastamento: 3,
  });
  assert.ok(defaultText.includes('3 dias'));
  assert.ok(defaultText.includes('18/04/2027'));

  const enfLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'enf.carla', senha: 'Enf12345' }),
  });
  const enfToken = String(enfLogin.json.token);

  const medLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'dr.bruno', senha: 'Med12345' }),
  });
  const medToken = String(medLogin.json.token);

  // Busca um agendamento existente do paciente 1
  const listAg = await api('/api/agendamentos?dataInicio=2027-04-15&dataFim=2027-04-15', {}, medToken);
  const items = listAg.json.items as Array<Record<string, unknown>>;
  assert.ok(items.length > 0);
  const agId = Number(items[0].id);

  // RBAC: Enfermeiro e Recepcionista não emitem atestado médico
  const enfTry = await api(
    '/api/atestados',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: agId,
        dataInicio: '2027-04-15',
        diasAfastamento: 2,
        textoAtestado: defaultText,
      }),
    },
    enfToken,
  );
  assert.equal(enfTry.status, 403);

  // Regra CFM 1.658/2002: incluirCid sem autorizacaoPacienteCid deve falhar com 400
  const noAuthCid = await api(
    '/api/atestados',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: agId,
        tipo: 'Afastamento Laboral / Escolar',
        dataInicio: '2027-04-15',
        diasAfastamento: 3,
        cid10: 'I10',
        incluirCid: true,
        autorizacaoPacienteCid: false,
        textoAtestado: defaultText,
      }),
    },
    medToken,
  );
  assert.equal(noAuthCid.status, 400);

  // Emissão válida com autorização expressa
  const okRes = await api(
    '/api/atestados',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: agId,
        tipo: 'Afastamento Laboral / Escolar',
        dataInicio: '2027-04-15',
        diasAfastamento: 3,
        cid10: 'I10',
        incluirCid: true,
        autorizacaoPacienteCid: true,
        textoAtestado: defaultText,
        observacoes: 'Retorno ambulatorial se persistirem sintomas.',
      }),
    },
    medToken,
  );
  assert.equal(okRes.status, 201);
  const atest = okRes.json.item as Record<string, unknown>;
  assert.equal(atest.dataRetorno, '2027-04-18');
  assert.equal(atest.incluirCid, true);

  // Aparece dentro de GET /api/atendimentos/agendamento/:id
  const caseRes = await api(`/api/atendimentos/agendamento/${agId}`, {}, medToken);
  assert.equal(caseRes.status, 200);
  const atendimento = caseRes.json.atendimento as Record<string, unknown>;
  const atestados = atendimento.atestados as Array<Record<string, unknown>>;
  assert.ok(atestados.some((a) => a.id === atest.id));

  // Auditoria de impressão e WhatsApp
  const impRes = await api(
    `/api/atestados/${atest.id}/registrar-acao`,
    {
      method: 'POST',
      body: JSON.stringify({ tipo: 'IMPRESSAO' }),
    },
    medToken,
  );
  assert.equal(impRes.status, 200);
  assert.ok((impRes.json.item as Record<string, unknown>).impressoEm);
});

test('8. Atendimentos salvos pelo nome do paciente, busca global médica, histórico e WhatsApp somente por celular', async () => {
  const enfLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'enf.carla', senha: 'Enf12345' }),
  });
  const enfToken = String(enfLogin.json.token);

  const medLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ nomeUsuario: 'dr.bruno', senha: 'Med12345' }),
  });
  const medToken = String(medLogin.json.token);

  // Paciente cadastrado APENAS com telefone residencial (sem celular)
  const pacRes = await api(
    '/api/pacientes',
    {
      method: 'POST',
      body: JSON.stringify({
        nome: 'Helena Martins Souza',
        nomeMae: 'Clarice Martins',
        dataNascimento: '1988-02-14',
        cpf: '48291536015',
        telResidencial: '(11) 3333-4444',
        telCelular: '',
      }),
    },
    recepToken,
  );
  assert.equal(pacRes.status, 201);
  const pac = pacRes.json.item as Record<string, unknown>;
  const pacId = Number(pac.id);

  // Cria dois agendamentos em datas distintas para o mesmo paciente
  const ag1Res = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: pacId,
        medicoId: 1,
        dataAgendamento: '2027-05-02',
        horario: '09:00',
        motivo: 'Avaliação inicial cefaleia',
      }),
    },
    recepToken,
  );
  assert.equal(ag1Res.status, 201);
  const ag1 = ag1Res.json.item as Record<string, unknown>;
  const ag1Id = Number(ag1.id);

  const ag2Res = await api(
    '/api/agendamentos',
    {
      method: 'POST',
      body: JSON.stringify({
        pacienteId: pacId,
        medicoId: 1,
        dataAgendamento: '2027-05-20',
        horario: '11:00',
        motivo: 'Retorno cefaleia',
      }),
    },
    recepToken,
  );
  assert.equal(ag2Res.status, 201);
  const ag2Id = Number((ag2Res.json.item as Record<string, unknown>).id);

  // Triagem, evolução, receita e atestado no agendamento 1
  const triRes = await api(
    `/api/triagens/agendamento/${ag1Id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        enfermeiroNome: 'Enf. Carla Dias',
        classificacaoRisco: 'Pouco Urgente',
        sintomas: ['Cefaleia'],
      }),
    },
    enfToken,
  );
  assert.equal(triRes.status, 201);
  assert.equal((triRes.json.item as Record<string, unknown>).pacienteNome, 'Helena Martins Souza');

  const at1Res = await api(
    `/api/atendimentos/agendamento/${ag1Id}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        anamnese: 'Cefaleia tensional há 5 dias.',
        hipoteseDiagnostica: 'Cefaleia tensional',
        cid10: 'G44.2',
        conduta: 'Analgésico e hidratação.',
        finalizarConsulta: true,
      }),
    },
    medToken,
  );
  assert.equal(at1Res.status, 201);
  assert.equal((at1Res.json.item as Record<string, unknown>).pacienteNome, 'Helena Martins Souza');

  const recRes = await api(
    '/api/receitas',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: ag1Id,
        validadeDias: 15,
        itens: [{ medicamento: 'Dipirona 500mg', dosagem: '1 cp', via: 'Oral', frequencia: '6/6h' }],
      }),
    },
    medToken,
  );
  assert.equal(recRes.status, 201);
  const rec = recRes.json.item as Record<string, unknown>;
  // Estritamente celular: não pode usar o telefone residencial (11) 3333-4444
  assert.equal(rec.pacienteCelular, '');

  const atestRes = await api(
    '/api/atestados',
    {
      method: 'POST',
      body: JSON.stringify({
        agendamentoId: ag1Id,
        tipo: 'Repouso Domiciliar',
        dataInicio: '2027-05-02',
        diasAfastamento: 2,
        textoAtestado: 'Atesto para os devidos fins que Helena Martins Souza necessita de repouso por 2 dias.',
      }),
    },
    medToken,
  );
  assert.equal(atestRes.status, 201);
  const atest = atestRes.json.item as Record<string, unknown>;
  assert.equal(atest.pacienteCelular, '');

  // Confirma persistência direta da coluna paciente_nome nas 4 tabelas clínicas
  for (const tabela of [
    'triagens_enfermagem',
    'atendimentos_medicos',
    'receitas_medicas',
    'atestados_medicos',
  ]) {
    const row = db
      .prepare(`SELECT paciente_nome FROM ${tabela} WHERE paciente_id = ? LIMIT 1`)
      .get(pacId) as { paciente_nome: string } | undefined;
    assert.equal(row?.paciente_nome, 'Helena Martins Souza');
  }

  // Atualiza nome E cadastra celular do paciente -> deve cascatear paciente_nome e refletir novo celular
  const editPac = await api(
    `/api/pacientes/${pacId}`,
    {
      method: 'PUT',
      body: JSON.stringify({
        nome: 'Helena Martins Oliveira',
        nomeMae: 'Clarice Martins',
        dataNascimento: '1988-02-14',
        cpf: '48291536015',
        telResidencial: '(11) 3333-4444',
        telCelular: '(11) 99123-4567',
        version: pac.version,
      }),
    },
    recepToken,
  );
  assert.equal(editPac.status, 200);

  for (const tabela of [
    'triagens_enfermagem',
    'atendimentos_medicos',
    'receitas_medicas',
    'atestados_medicos',
  ]) {
    const row = db
      .prepare(`SELECT paciente_nome FROM ${tabela} WHERE paciente_id = ? LIMIT 1`)
      .get(pacId) as { paciente_nome: string } | undefined;
    assert.equal(row?.paciente_nome, 'Helena Martins Oliveira');
  }

  // RBAC: Recepcionista e Enfermeiro não podem acessar GET /api/atendimentos
  assert.equal((await api('/api/atendimentos', {}, recepToken)).status, 403);
  assert.equal((await api('/api/atendimentos', {}, enfToken)).status, 403);

  // Médico busca globalmente atendimentos salvos pelo novo nome
  const listSaved = await api('/api/atendimentos?q=Oliveira', {}, medToken);
  assert.equal(listSaved.status, 200);
  const savedItems = listSaved.json.items as Array<Record<string, unknown>>;
  assert.ok(savedItems.some((item) => item.agendamentoId === ag1Id && item.pacienteNome === 'Helena Martins Oliveira'));
  assert.equal(savedItems.find((item) => item.agendamentoId === ag1Id)?.pacienteCelular, '(11) 99123-4567');

  // Novo atendimento (ag2) recebe o histórico do ag1 para consulta e análise
  const case2 = await api(`/api/atendimentos/agendamento/${ag2Id}`, {}, medToken);
  assert.equal(case2.status, 200);
  const historico = case2.json.historicoAtendimentos as Array<Record<string, unknown>>;
  assert.ok(historico.some((h) => h.agendamentoId === ag1Id && h.cid10 === 'G44.2'));

  // Receita e atestado agora retornam estritamente o celular cadastrado
  const recAfter = (historico.find((h) => h.agendamentoId === ag1Id)?.receitas as Array<Record<string, unknown>>)[0];
  const atestAfter = (historico.find((h) => h.agendamentoId === ag1Id)?.atestados as Array<Record<string, unknown>>)[0];
  assert.equal(recAfter.pacienteCelular, '(11) 99123-4567');
  assert.equal(atestAfter.pacienteCelular, '(11) 99123-4567');
});


