export const PERFIS_USUARIO = ['Administrador', 'Medico', 'Enfermeiro', 'Recepcionista'] as const;
export type PerfilUsuario = (typeof PERFIS_USUARIO)[number];

export const ESPECIALIDADES_MEDICAS = [
  'Clínica Médica',
  'Pediatria',
  'Ginecologia',
  'Cardiologia',
  'Urologia',
  'Cirurgia Geral',
] as const;
export type EspecialidadeMedica = (typeof ESPECIALIDADES_MEDICAS)[number];

export const SETORES_ENFERMAGEM = [
  'Internação Adulto',
  'Internação Infantil',
  'Emergência Adulto',
  'Emergência Infantil',
  'Ambulatório Adulto',
  'Ambulatório Infantil',
  'Geriatria',
  'Psicologia',
  'Pediatria',
] as const;
export type SetorEnfermagem = (typeof SETORES_ENFERMAGEM)[number];

export const TURNOS_TRABALHO = ['Manhã', 'Tarde', 'Noite'] as const;
export type TurnoTrabalho = (typeof TURNOS_TRABALHO)[number];

export const ATENDIMENTO_MEDICO_OPCOES = [
  'Ambulatório / Consultório',
  'Pronto-Atendimento / Urgência',
  'Internação / Enfermaria',
  'Teleconsulta / Retorno',
  'Procedimentos / Pequenas Cirurgias',
] as const;

export const ATENDIMENTO_ENFERMAGEM_OPCOES = [
  'Triagem e Classificação de Risco',
  'Assistência / Internação',
  'Urgência e Emergência',
  'Ambulatório / Curativos e Medicações',
  'Saúde Mental / Acompanhamento',
] as const;

export const STATUS_AGENDAMENTO = [
  'Agendado',
  'Confirmado',
  'Em Atendimento',
  'Concluído',
  'Cancelado',
  'Faltou',
] as const;
export type StatusAgendamento = (typeof STATUS_AGENDAMENTO)[number];

export const CLASSIFICACAO_RISCO = [
  'Não Urgente',
  'Pouco Urgente',
  'Urgente',
  'Muito Urgente',
  'Emergência',
] as const;
export type ClassificacaoRisco = (typeof CLASSIFICACAO_RISCO)[number];

export const CONTEXTO_GLICEMIA = ['Jejum', 'Pós-prandial', 'Aleatória'] as const;
export type ContextoGlicemia = (typeof CONTEXTO_GLICEMIA)[number];

export const SINTOMAS_PADROES = [
  'Febre / Calafrios',
  'Cefaleia',
  'Dor torácica',
  'Dispneia / Falta de ar',
  'Tosse / Coriza',
  'Dor abdominal',
  'Náuseas / Vômitos',
  'Diarreia',
  'Tontura / Síncope',
  'Mialgia / Fadiga',
  'Disúria / Alteração urinária',
  'Edema em membros inferiores',
  'Lesões cutâneas / Alergia',
] as const;
export type SintomaPadrao = (typeof SINTOMAS_PADROES)[number];

export const VIAS_ADMINISTRACAO = [
  'Oral',
  'Sublingual',
  'Tópica',
  'Intramuscular',
  'Endovenosa',
  'Nasal',
  'Oftálmica',
  'Inalatória',
] as const;

export const TIPOS_ATESTADO = [
  'Afastamento Laboral / Escolar',
  'Repouso Domiciliar',
  'Declaração de Comparecimento',
  'Afastamento para Acompanhamento Familiar',
] as const;
export type TipoAtestado = (typeof TIPOS_ATESTADO)[number];

export interface Cid10Item {
  codigo: string;
  descricao: string;
  categoria: string;
}

export const CID10_COMUNS: Cid10Item[] = [
  { codigo: 'J06.9', descricao: 'Infecção aguda das vias aéreas superiores não especificada (IVAS)', categoria: 'Respiratório' },
  { codigo: 'J00', descricao: 'Nasofaringite aguda (resfriado comum)', categoria: 'Respiratório' },
  { codigo: 'J02.9', descricao: 'Faringite aguda não especificada', categoria: 'Respiratório' },
  { codigo: 'J03.9', descricao: 'Amigdalite aguda não especificada', categoria: 'Respiratório' },
  { codigo: 'J01.9', descricao: 'Sinusite aguda não especificada', categoria: 'Respiratório' },
  { codigo: 'J11.1', descricao: 'Influenza (gripe) com outras manifestações respiratórias', categoria: 'Respiratório' },
  { codigo: 'J18.9', descricao: 'Pneumonia não especificada', categoria: 'Respiratório' },
  { codigo: 'J20.9', descricao: 'Bronquite aguda não especificada', categoria: 'Respiratório' },
  { codigo: 'J45.9', descricao: 'Asma não especificada', categoria: 'Respiratório' },
  { codigo: 'A09', descricao: 'Diarreia e gastroenterite de origem infecciosa presumível', categoria: 'Infecciosas' },
  { codigo: 'A90', descricao: 'Dengue (dengue clássico)', categoria: 'Infecciosas' },
  { codigo: 'B34.9', descricao: 'Infecção viral não especificada (virose)', categoria: 'Infecciosas' },
  { codigo: 'B34.2', descricao: 'Infecção por coronavírus de localização não especificada', categoria: 'Infecciosas' },
  { codigo: 'I10', descricao: 'Hipertensão essencial (primária)', categoria: 'Cardiovascular' },
  { codigo: 'I11.9', descricao: 'Doença cardíaca hipertensiva sem insuficiência cardíaca', categoria: 'Cardiovascular' },
  { codigo: 'I20.9', descricao: 'Angina pectoris não especificada', categoria: 'Cardiovascular' },
  { codigo: 'I50.9', descricao: 'Insuficiência cardíaca não especificada', categoria: 'Cardiovascular' },
  { codigo: 'E10.9', descricao: 'Diabetes mellitus insulinodependente sem complicações', categoria: 'Endócrino' },
  { codigo: 'E11.9', descricao: 'Diabetes mellitus não insulinodependente sem complicações', categoria: 'Endócrino' },
  { codigo: 'E03.9', descricao: 'Hipotireoidismo não especificado', categoria: 'Endócrino' },
  { codigo: 'E78.5', descricao: 'Hiperlipidemia não especificada (dislipidemia)', categoria: 'Endócrino' },
  { codigo: 'K21.9', descricao: 'Doença de refluxo gastroesofágico sem esofagite', categoria: 'Digestivo' },
  { codigo: 'K29.7', descricao: 'Gastrite não especificada', categoria: 'Digestivo' },
  { codigo: 'K30', descricao: 'Dispepsia funcional', categoria: 'Digestivo' },
  { codigo: 'K52.9', descricao: 'Gastroenterite e colite não infecciosas não especificadas', categoria: 'Digestivo' },
  { codigo: 'K59.0', descricao: 'Constipação intestinal', categoria: 'Digestivo' },
  { codigo: 'K80.2', descricao: 'Calculose da vesícula biliar sem colecistite', categoria: 'Digestivo' },
  { codigo: 'M54.5', descricao: 'Dor lombar baixa (lombalgia)', categoria: 'Osteomuscular' },
  { codigo: 'M54.2', descricao: 'Cervicalgia', categoria: 'Osteomuscular' },
  { codigo: 'M54.4', descricao: 'Lumbago com ciática', categoria: 'Osteomuscular' },
  { codigo: 'M79.1', descricao: 'Mialgia (dor muscular)', categoria: 'Osteomuscular' },
  { codigo: 'M75.1', descricao: 'Síndrome do manguito rotador (tendinite do ombro)', categoria: 'Osteomuscular' },
  { codigo: 'M25.5', descricao: 'Dor articular (artralgia)', categoria: 'Osteomuscular' },
  { codigo: 'N39.0', descricao: 'Infecção do trato urinário de localização não especificada', categoria: 'Urinário / Gineco' },
  { codigo: 'N20.0', descricao: 'Calculose do rim (litíase renal)', categoria: 'Urinário / Gineco' },
  { codigo: 'N76.0', descricao: 'Vaginite aguda', categoria: 'Urinário / Gineco' },
  { codigo: 'N94.6', descricao: 'Dismenorreia não especificada (cólica menstrual)', categoria: 'Urinário / Gineco' },
  { codigo: 'G43.9', descricao: 'Enxaqueca não especificada', categoria: 'Neurológico' },
  { codigo: 'G44.2', descricao: 'Cefaleia tensional', categoria: 'Neurológico' },
  { codigo: 'G47.0', descricao: 'Distúrbios do início e manutenção do sono (insônia)', categoria: 'Neurológico' },
  { codigo: 'F32.9', descricao: 'Episódio depressivo não especificado', categoria: 'Saúde Mental' },
  { codigo: 'F41.0', descricao: 'Transtorno de pânico (ansiedade paroxística episódica)', categoria: 'Saúde Mental' },
  { codigo: 'F41.1', descricao: 'Ansiedade generalizada', categoria: 'Saúde Mental' },
  { codigo: 'F43.0', descricao: 'Reação aguda ao estresse', categoria: 'Saúde Mental' },
  { codigo: 'H10.9', descricao: 'Conjuntivite não especificada', categoria: 'Oftalmo / Otorrino' },
  { codigo: 'H66.9', descricao: 'Otite média não especificada', categoria: 'Oftalmo / Otorrino' },
  { codigo: 'H81.1', descricao: 'Vertigem paroxística benigna (labirintite)', categoria: 'Oftalmo / Otorrino' },
  { codigo: 'L20.9', descricao: 'Dermatite atópica não especificada', categoria: 'Dermatologia' },
  { codigo: 'L50.9', descricao: 'Urticária não especificada', categoria: 'Dermatologia' },
  { codigo: 'L03.9', descricao: 'Celulite não especificada', categoria: 'Dermatologia' },
  { codigo: 'R05', descricao: 'Tosse', categoria: 'Sintomas Gerais' },
  { codigo: 'R07.4', descricao: 'Dor torácica não especificada', categoria: 'Sintomas Gerais' },
  { codigo: 'R10.4', descricao: 'Outras dores abdominais e as não especificadas', categoria: 'Sintomas Gerais' },
  { codigo: 'R11', descricao: 'Náusea e vômitos', categoria: 'Sintomas Gerais' },
  { codigo: 'R42', descricao: 'Tontura e instabilidade', categoria: 'Sintomas Gerais' },
  { codigo: 'R50.9', descricao: 'Febre não especificada', categoria: 'Sintomas Gerais' },
  { codigo: 'R51', descricao: 'Cefaleia (dor de cabeça)', categoria: 'Sintomas Gerais' },
  { codigo: 'R53', descricao: 'Mal-estar e fadiga (astenia)', categoria: 'Sintomas Gerais' },
  { codigo: 'S93.4', descricao: 'Entorse e distensão do tornozelo', categoria: 'Trauma' },
  { codigo: 'S60.0', descricao: 'Contusão de dedo(s) sem lesão da unha', categoria: 'Trauma' },
  { codigo: 'T14.9', descricao: 'Traumatismo não especificado', categoria: 'Trauma' },
  { codigo: 'Z00.0', descricao: 'Exame médico geral (check-up)', categoria: 'Preventivo' },
  { codigo: 'Z02.7', descricao: 'Obtenção de atestado médico', categoria: 'Preventivo' },
  { codigo: 'Z32.1', descricao: 'Gravidez confirmada (pré-natal)', categoria: 'Preventivo' },
  { codigo: 'Z76.5', descricao: 'Pessoa em contato com serviços de saúde / acompanhamento', categoria: 'Preventivo' },
];

export function searchCid10(query: string): Cid10Item[] {
  const clean = query
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!clean) return CID10_COMUNS.slice(0, 12);
  return CID10_COMUNS.filter((item) => {
    const code = item.codigo.toLowerCase();
    const desc = item.descricao
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const cat = item.categoria
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return code.includes(clean) || desc.includes(clean) || cat.includes(clean);
  }).slice(0, 15);
}

export const HORARIOS_PADRAO = [
  '07:30', '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
  '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00',
] as const;

export interface UsuarioDTO {
  id: number;
  nomeUsuario: string;
  nomeCompleto: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PacienteDTO {
  id: number;
  nome: string;
  nomeMae: string;
  nomePai: string;
  dataNascimento: string; // AAAA-MM-DD
  cpf: string;
  rg: string;
  telResidencial: string;
  telCelular: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface MedicoDTO {
  id: number;
  nome: string;
  crm: string;
  especialidade: EspecialidadeMedica;
  atendimento: string;
  ativo: boolean;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EnfermeiroDTO {
  id: number;
  nome: string;
  coren: string;
  setor: SetorEnfermagem;
  turno: TurnoTrabalho;
  atendimento: string;
  ativo: boolean;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AgendamentoDTO {
  id: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteTelefone: string;
  pacienteCelular: string;
  medicoId: number;
  medicoNome: string;
  medicoEspecialidade: string;
  medicoCrm: string;
  dataAgendamento: string; // AAAA-MM-DD
  horario: string; // HH:MM
  periodo: TurnoTrabalho;
  motivo: string;
  status: StatusAgendamento;
  hasTriagem?: boolean;
  hasAtendimento?: boolean;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface TriagemEnfermagemDTO {
  id: number;
  agendamentoId: number;
  pacienteId: number;
  pacienteNome?: string;
  enfermeiroNome: string;
  enfermeiroCoren: string;
  paSistolica: number | null;
  paDiastolica: number | null;
  temperatura: number | null;
  glicemia: number | null;
  glicemiaContexto: ContextoGlicemia;
  frequenciaCardiaca: number | null;
  frequenciaRespiratoria: number | null;
  saturacaoO2: number | null;
  pesoKg: number | null;
  alturaCm: number | null;
  escalaDor: number | null;
  classificacaoRisco: ClassificacaoRisco;
  sintomas: string[];
  outrosSintomas: string;
  alergiasConhecidas: string;
  anotacoesEnfermagem: string;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface PrescricaoItemDTO {
  medicamento: string;
  dosagem: string;
  via: string;
  frequencia: string;
  duracao: string;
  observacoes: string;
}

export interface ReceitaMedicaDTO {
  id: number;
  atendimentoId: number;
  agendamentoId: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteTelefone: string;
  pacienteCelular: string;
  medicoId: number;
  medicoNome: string;
  medicoCrm: string;
  medicoEspecialidade: string;
  itens: PrescricaoItemDTO[];
  orientacoesGerais: string;
  validadeDias: number;
  enviadoWhatsappEm: string | null;
  impressoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AtestadoMedicoDTO {
  id: number;
  atendimentoId: number;
  agendamentoId: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteTelefone: string;
  pacienteCelular: string;
  medicoId: number;
  medicoNome: string;
  medicoCrm: string;
  medicoEspecialidade: string;
  tipo: TipoAtestado;
  dataInicio: string;
  diasAfastamento: number;
  dataRetorno: string;
  horarioInicio: string;
  horarioFim: string;
  cid10: string;
  incluirCid: boolean;
  autorizacaoPacienteCid: boolean;
  textoAtestado: string;
  observacoes: string;
  enviadoWhatsappEm: string | null;
  impressoEm: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AtendimentoMedicoDTO {
  id: number;
  agendamentoId: number;
  pacienteId: number;
  pacienteNome: string;
  pacienteCpf?: string;
  pacienteCelular?: string;
  medicoId: number;
  medicoNome: string;
  medicoCrm: string;
  medicoEspecialidade?: string;
  dataAgendamento?: string;
  horario?: string;
  statusAgendamento?: StatusAgendamento;
  classificacaoRisco?: ClassificacaoRisco | null;
  anamnese: string;
  exameFisico: string;
  hipoteseDiagnostica: string;
  cid10: string;
  conduta: string;
  version: number;
  criadoEm: string;
  atualizadoEm: string;
  receitas: ReceitaMedicaDTO[];
  atestados?: AtestadoMedicoDTO[];
}

export interface AuditLogDTO {
  id: number;
  usuarioId: number | null;
  usuarioLogin: string;
  acao: 'VIEW' | 'CREATE' | 'UPDATE' | 'DELETE' | 'EXPORT' | 'LOGIN' | 'LOGIN_FAIL';
  entidade: string;
  entidadeId: number | null;
  detalhes: string;
  criadoEm: string;
}

export interface AlertaClinico {
  nivel: 'normal' | 'atencao' | 'critico';
  parametro: string;
  mensagem: string;
}

export function calculateImc(pesoKg: number | null, alturaCm: number | null): {
  valor: number | null;
  classificacao: string;
} {
  if (!pesoKg || !alturaCm || pesoKg <= 0 || alturaCm <= 0) {
    return { valor: null, classificacao: '—' };
  }
  const alturaM = alturaCm / 100;
  const imc = Number((pesoKg / (alturaM * alturaM)).toFixed(1));
  let classificacao = 'Peso adequado';
  if (imc < 18.5) classificacao = 'Baixo peso';
  else if (imc >= 25 && imc < 30) classificacao = 'Sobrepeso';
  else if (imc >= 30 && imc < 35) classificacao = 'Obesidade Grau I';
  else if (imc >= 35 && imc < 40) classificacao = 'Obesidade Grau II';
  else if (imc >= 40) classificacao = 'Obesidade Grau III';
  return { valor: imc, classificacao };
}

export function analyzeVitalSigns(t: {
  paSistolica: number | null;
  paDiastolica: number | null;
  temperatura: number | null;
  glicemia: number | null;
  glicemiaContexto?: ContextoGlicemia;
  frequenciaCardiaca: number | null;
  frequenciaRespiratoria: number | null;
  saturacaoO2: number | null;
  sintomas?: string[];
}): AlertaClinico[] {
  const alertas: AlertaClinico[] = [];

  if (t.paSistolica !== null && t.paDiastolica !== null) {
    if (t.paSistolica >= 180 || t.paDiastolica >= 120) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Pressão Arterial',
        mensagem: `Crise hipertensiva (${t.paSistolica}/${t.paDiastolica} mmHg)`,
      });
    } else if (t.paSistolica >= 140 || t.paDiastolica >= 90) {
      alertas.push({
        nivel: 'atencao',
        parametro: 'Pressão Arterial',
        mensagem: `PA elevada (${t.paSistolica}/${t.paDiastolica} mmHg)`,
      });
    } else if (t.paSistolica < 90 || t.paDiastolica < 60) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Pressão Arterial',
        mensagem: `Hipotensão arterial (${t.paSistolica}/${t.paDiastolica} mmHg)`,
      });
    }
  }

  if (t.temperatura !== null) {
    if (t.temperatura >= 39.0) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Temperatura',
        mensagem: `Febre alta (${t.temperatura.toFixed(1)} °C)`,
      });
    } else if (t.temperatura >= 37.8) {
      alertas.push({
        nivel: 'atencao',
        parametro: 'Temperatura',
        mensagem: `Estado febril (${t.temperatura.toFixed(1)} °C)`,
      });
    } else if (t.temperatura < 35.5) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Temperatura',
        mensagem: `Hipotermia (${t.temperatura.toFixed(1)} °C)`,
      });
    }
  }

  if (t.glicemia !== null) {
    if (t.glicemia < 70) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Glicemia',
        mensagem: `Hipoglicemia (${t.glicemia} mg/dL)`,
      });
    } else if (t.glicemia >= 250) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Glicemia',
        mensagem: `Hiperglicemia acentuada (${t.glicemia} mg/dL)`,
      });
    } else if (
      (t.glicemiaContexto === 'Jejum' && t.glicemia >= 126) ||
      t.glicemia >= 180
    ) {
      alertas.push({
        nivel: 'atencao',
        parametro: 'Glicemia',
        mensagem: `Glicemia alterada (${t.glicemia} mg/dL · ${t.glicemiaContexto || 'Aleatória'})`,
      });
    }
  }

  if (t.saturacaoO2 !== null) {
    if (t.saturacaoO2 < 90) {
      alertas.push({
        nivel: 'critico',
        parametro: 'SpO₂',
        mensagem: `Dessaturação grave (${t.saturacaoO2}%)`,
      });
    } else if (t.saturacaoO2 < 94) {
      alertas.push({
        nivel: 'atencao',
        parametro: 'SpO₂',
        mensagem: `Saturação limítrofe (${t.saturacaoO2}%)`,
      });
    }
  }

  if (t.frequenciaCardiaca !== null) {
    if (t.frequenciaCardiaca > 120 || t.frequenciaCardiaca < 45) {
      alertas.push({
        nivel: 'critico',
        parametro: 'Freq. Cardíaca',
        mensagem: `Alteração importante de FC (${t.frequenciaCardiaca} bpm)`,
      });
    } else if (t.frequenciaCardiaca > 100 || t.frequenciaCardiaca < 55) {
      alertas.push({
        nivel: 'atencao',
        parametro: 'Freq. Cardíaca',
        mensagem: `FC fora da faixa basal (${t.frequenciaCardiaca} bpm)`,
      });
    }
  }

  if (t.frequenciaRespiratoria !== null && (t.frequenciaRespiratoria > 24 || t.frequenciaRespiratoria < 10)) {
    alertas.push({
      nivel: 'critico',
      parametro: 'Freq. Respiratória',
      mensagem: `Alteração respiratória (${t.frequenciaRespiratoria} irpm)`,
    });
  }

  const sList = t.sintomas ?? [];
  if (sList.includes('Dor torácica') || sList.includes('Dispneia / Falta de ar')) {
    alertas.push({
      nivel: 'critico',
      parametro: 'Sintoma de Alerta',
      mensagem: 'Relato de dor torácica ou dispneia na triagem: priorizar avaliação médica.',
    });
  }

  return alertas;
}

export function buildWhatsappPhoneBr(phone: string): string {
  const d = onlyDigits(phone);
  if (d.length < 10) return '';
  if (d.startsWith('55') && (d.length === 12 || d.length === 13)) return d;
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return d;
}

export function formatPrescriptionWhatsappText(receita: {
  pacienteNome: string;
  medicoNome: string;
  medicoCrm: string;
  medicoEspecialidade: string;
  dataEmissaoIso: string;
  validadeDias: number;
  itens: PrescricaoItemDTO[];
  orientacoesGerais: string;
}): string {
  const lines: string[] = [
    `*CLÍNICA INTEGRADA — RECEITUÁRIO MÉDICO*`,
    `Paciente: ${receita.pacienteNome}`,
    `Data: ${formatIsoDateBr(receita.dataEmissaoIso)} (validade: ${receita.validadeDias} dias)`,
    '',
    `*Prescrição:*`,
  ];

  receita.itens.forEach((item, idx) => {
    lines.push(`${idx + 1}. *${item.medicamento}*${item.dosagem ? ` — ${item.dosagem}` : ''}`);
    const details = [item.via, item.frequencia, item.duracao].filter(Boolean).join(' · ');
    if (details) lines.push(`   Uso: ${details}`);
    if (item.observacoes) lines.push(`   Obs.: ${item.observacoes}`);
  });

  if (receita.orientacoesGerais.trim()) {
    lines.push('', `*Orientações gerais:*`, receita.orientacoesGerais.trim());
  }

  lines.push(
    '',
    `_${receita.medicoNome} (${receita.medicoCrm} · ${receita.medicoEspecialidade})_`,
  );
  return lines.join('\n');
}

export function onlyDigits(value: string): string {
  return (value || '').replace(/\D/g, '');
}

export function formatCpf(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

export function isValidCpf(value: string): boolean {
  const cpf = onlyDigits(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (10 - i);
  }
  let rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  if (rev !== parseInt(cpf.charAt(9), 10)) return false;

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i), 10) * (11 - i);
  }
  rev = 11 - (sum % 11);
  if (rev >= 10) rev = 0;
  return rev === parseInt(cpf.charAt(10), 10);
}

export function formatCep(value: string): string {
  const digits = onlyDigits(value).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5, 8)}`;
}

export function formatPhone(value: string): string {
  const digits = onlyDigits(value).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
}

export function isValidPhone(value: string, allowEmpty = false): boolean {
  const digits = onlyDigits(value);
  if (!digits) return allowEmpty;
  return digits.length === 10 || digits.length === 11 || digits.length === 8;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatIsoDateBr(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return iso || '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function inferPeriodoFromHorario(horario: string): TurnoTrabalho {
  const hour = parseInt((horario || '08:00').split(':')[0], 10);
  if (hour < 12) return 'Manhã';
  if (hour < 18) return 'Tarde';
  return 'Noite';
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToIso(iso: string, days: number): string {
  if (!isValidIsoDate(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + Math.max(0, days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function buildAtestadoDefaultText(params: {
  tipo: TipoAtestado;
  pacienteNome: string;
  pacienteCpf: string;
  dataInicio: string;
  diasAfastamento: number;
  horarioInicio?: string;
  horarioFim?: string;
}): string {
  const cpfTexto = params.pacienteCpf ? `, inscrito(a) no CPF sob o nº ${params.pacienteCpf},` : '';
  const dataIniBr = formatIsoDateBr(params.dataInicio);
  const dias = Math.max(1, params.diasAfastamento || 1);
  const ultimoDiaAfast = formatIsoDateBr(addDaysToIso(params.dataInicio, dias - 1));
  const retornoBr = formatIsoDateBr(addDaysToIso(params.dataInicio, dias));
  const diasExtenso = dias === 1 ? '1 (um) dia' : `${dias} dias`;

  if (params.tipo === 'Declaração de Comparecimento') {
    const hIni = params.horarioInicio?.trim() || '08:00';
    const hFim = params.horarioFim?.trim() || '09:00';
    return `Atesto, para os devidos fins, que o(a) paciente ${params.pacienteNome}${cpfTexto} compareceu a esta unidade de saúde na data de ${dataIniBr}, permanecendo em atendimento médico no período das ${hIni} às ${hFim}.`;
  }

  if (params.tipo === 'Afastamento para Acompanhamento Familiar') {
    return `Atesto, para os devidos fins, que ${params.pacienteNome}${cpfTexto} esteve presente acompanhando familiar sob cuidados médicos nesta instituição, necessitando de afastamento de suas atividades laborais/escolares por ${diasExtenso}, no período de ${dataIniBr} a ${ultimoDiaAfast}, com retorno previsto para ${retornoBr}.`;
  }

  if (params.tipo === 'Repouso Domiciliar') {
    return `Atesto, para os devidos fins clínicos e legais, que o(a) paciente ${params.pacienteNome}${cpfTexto} foi avaliado(a) nesta data e necessita permanecer em repouso domiciliar por ${diasExtenso}, a contar de ${dataIniBr} até ${ultimoDiaAfast}, devendo retornar às suas atividades em ${retornoBr}.`;
  }

  return `Atesto, para os devidos fins, que o(a) paciente ${params.pacienteNome}${cpfTexto} esteve sob meus cuidados profissionais nesta data, não apresentando condições clínicas para exercer suas atividades laborais/escolares habituais, necessitando de afastamento por ${diasExtenso}, a contar de ${dataIniBr} até ${ultimoDiaAfast}, com retorno previsto em ${retornoBr}.`;
}

export function formatAtestadoWhatsappText(atestado: {
  pacienteNome: string;
  medicoNome: string;
  medicoCrm: string;
  medicoEspecialidade: string;
  tipo: string;
  dataInicio: string;
  diasAfastamento: number;
  cid10: string;
  incluirCid: boolean;
  textoAtestado: string;
  observacoes: string;
}): string {
  const lines: string[] = [
    `*CLÍNICA INTEGRADA — ${atestado.tipo.toUpperCase()}*`,
    `Paciente: ${atestado.pacienteNome}`,
    `Início: ${formatIsoDateBr(atestado.dataInicio)} · Duração: ${atestado.diasAfastamento} dia(s)`,
    '',
    atestado.textoAtestado.trim(),
  ];
  if (atestado.incluirCid && atestado.cid10.trim()) {
    lines.push('', `CID-10 (com autorização do paciente): ${atestado.cid10.trim()}`);
  }
  if (atestado.observacoes.trim()) {
    lines.push('', `Observações: ${atestado.observacoes.trim()}`);
  }
  lines.push(
    '',
    `_${atestado.medicoNome} (${atestado.medicoCrm} · ${atestado.medicoEspecialidade})_`,
  );
  return lines.join('\n');
}
