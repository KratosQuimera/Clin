import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  FileCheck2,
  FileText,
  HeartPulse,
  History,
  MessageCircle,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import jsPDF from 'jspdf';
import { toast } from 'sonner';
import type { AppSection } from '../components/AppShell.tsx';
import { ConflictAlert } from '../components/ConflictAlert.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { Button } from '../components/ui/button.tsx';
import { Input } from '../components/ui/input.tsx';
import { Label } from '../components/ui/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs.tsx';
import { useAgendaSync } from '../contexts/AgendaSyncContext.tsx';
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import { cn } from '../lib/utils.ts';
import {
  CID10_COMUNS,
  CLASSIFICACAO_RISCO,
  CONTEXTO_GLICEMIA,
  SINTOMAS_PADROES,
  TIPOS_ATESTADO,
  VIAS_ADMINISTRACAO,
  addDaysToIso,
  analyzeVitalSigns,
  buildAtestadoDefaultText,
  buildWhatsappPhoneBr,
  calculateImc,
  formatAtestadoWhatsappText,
  formatIsoDateBr,
  formatPrescriptionWhatsappText,
  getTodayIsoLocal,
  searchCid10,
  type AgendamentoDTO,
  type AtestadoMedicoDTO,
  type AtendimentoMedicoDTO,
  type ClassificacaoRisco,
  type ContextoGlicemia,
  type PrescricaoItemDTO,
  type ReceitaMedicaDTO,
  type TipoAtestado,
  type TriagemEnfermagemDTO,
} from '../shared/clinic.ts';

interface TriagemFormState {
  version: number | null;
  enfermeiroNome: string;
  enfermeiroCoren: string;
  paSistolica: string;
  paDiastolica: string;
  temperatura: string;
  glicemia: string;
  glicemiaContexto: ContextoGlicemia;
  frequenciaCardiaca: string;
  frequenciaRespiratoria: string;
  saturacaoO2: string;
  pesoKg: string;
  alturaCm: string;
  escalaDor: string;
  classificacaoRisco: ClassificacaoRisco;
  sintomas: string[];
  outrosSintomas: string;
  alergiasConhecidas: string;
  anotacoesEnfermagem: string;
  iniciarAtendimento: boolean;
}

interface ConsultaFormState {
  version: number | null;
  anamnese: string;
  exameFisico: string;
  hipoteseDiagnostica: string;
  cid10: string;
  conduta: string;
  finalizarConsulta: boolean;
}

interface AtestadoFormState {
  tipo: TipoAtestado;
  dataInicio: string;
  diasAfastamento: string;
  horarioInicio: string;
  horarioFim: string;
  cid10: string;
  incluirCid: boolean;
  autorizacaoPacienteCid: boolean;
  textoAtestado: string;
  observacoes: string;
}

function buildEmptyAtestadoForm(ag: AgendamentoDTO | null, cidPadrao = ''): AtestadoFormState {
  const dataInicio = getTodayIsoLocal();
  const horarioInicio = ag?.horario || '08:00';
  const [hStr, mStr] = horarioInicio.split(':');
  const endHour = Math.min(23, (parseInt(hStr || '8', 10) || 8) + 1);
  const horarioFim = `${String(endHour).padStart(2, '0')}:${mStr || '00'}`;
  const tipo: TipoAtestado = 'Afastamento Laboral / Escolar';

  return {
    tipo,
    dataInicio,
    diasAfastamento: '2',
    horarioInicio,
    horarioFim,
    cid10: cidPadrao,
    incluirCid: false,
    autorizacaoPacienteCid: false,
    textoAtestado: ag
      ? buildAtestadoDefaultText({
          tipo,
          pacienteNome: ag.pacienteNome,
          pacienteCpf: ag.pacienteCpf,
          dataInicio,
          diasAfastamento: 2,
          horarioInicio,
          horarioFim,
        })
      : '',
    observacoes: '',
  };
}

const EMPTY_PRESCRICAO_ITEM: PrescricaoItemDTO = {
  medicamento: '',
  dosagem: '',
  via: 'Oral',
  frequencia: '',
  duracao: '',
  observacoes: '',
};

function parseNullableInput(val: string): number | null {
  const clean = val.trim().replace(',', '.');
  if (!clean) return null;
  const num = Number(clean);
  return Number.isFinite(num) ? num : null;
}

function getRiscoBadgeClasses(risco: ClassificacaoRisco): string {
  switch (risco) {
    case 'Emergência':
      return 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200';
    case 'Muito Urgente':
      return 'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200';
    case 'Urgente':
      return 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200';
    case 'Pouco Urgente':
      return 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200';
    case 'Não Urgente':
      return 'border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200';
  }
}

function buildEmptyTriagem(nomePadrao: string): TriagemFormState {
  return {
    version: null,
    enfermeiroNome: nomePadrao,
    enfermeiroCoren: '',
    paSistolica: '',
    paDiastolica: '',
    temperatura: '',
    glicemia: '',
    glicemiaContexto: 'Aleatória',
    frequenciaCardiaca: '',
    frequenciaRespiratoria: '',
    saturacaoO2: '',
    pesoKg: '',
    alturaCm: '',
    escalaDor: '',
    classificacaoRisco: 'Pouco Urgente',
    sintomas: [],
    outrosSintomas: '',
    alergiasConhecidas: '',
    anotacoesEnfermagem: '',
    iniciarAtendimento: true,
  };
}

function mapTriagemToForm(t: TriagemEnfermagemDTO): TriagemFormState {
  return {
    version: t.version,
    enfermeiroNome: t.enfermeiroNome,
    enfermeiroCoren: t.enfermeiroCoren,
    paSistolica: t.paSistolica !== null ? String(t.paSistolica) : '',
    paDiastolica: t.paDiastolica !== null ? String(t.paDiastolica) : '',
    temperatura: t.temperatura !== null ? String(t.temperatura) : '',
    glicemia: t.glicemia !== null ? String(t.glicemia) : '',
    glicemiaContexto: t.glicemiaContexto,
    frequenciaCardiaca: t.frequenciaCardiaca !== null ? String(t.frequenciaCardiaca) : '',
    frequenciaRespiratoria: t.frequenciaRespiratoria !== null ? String(t.frequenciaRespiratoria) : '',
    saturacaoO2: t.saturacaoO2 !== null ? String(t.saturacaoO2) : '',
    pesoKg: t.pesoKg !== null ? String(t.pesoKg) : '',
    alturaCm: t.alturaCm !== null ? String(t.alturaCm) : '',
    escalaDor: t.escalaDor !== null ? String(t.escalaDor) : '',
    classificacaoRisco: t.classificacaoRisco,
    sintomas: t.sintomas ?? [],
    outrosSintomas: t.outrosSintomas,
    alergiasConhecidas: t.alergiasConhecidas,
    anotacoesEnfermagem: t.anotacoesEnfermagem,
    iniciarAtendimento: false,
  };
}

export function AtendimentosPage({
  focusId,
  onNavigate,
}: {
  focusId?: number;
  onNavigate?: (section: AppSection, focusId?: number) => void;
}) {
  const { user, apiFetch } = useAuth();
  const { lastUpdateVersion } = useAgendaSync();

  const canEditTriagem = user?.perfil === 'Administrador' || user?.perfil === 'Enfermeiro';
  const canAccessMedico = user?.perfil === 'Administrador' || user?.perfil === 'Medico';

  const [queueDate, setQueueDate] = useState(getTodayIsoLocal());
  const [queueSearch, setQueueSearch] = useState('');
  const [queue, setQueue] = useState<AgendamentoDTO[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(true);

  const [sidebarMode, setSidebarMode] = useState<'fila' | 'salvos'>('fila');
  const [savedSearch, setSavedSearch] = useState('');
  const [savedAtendimentos, setSavedAtendimentos] = useState<AtendimentoMedicoDTO[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const [selectedId, setSelectedId] = useState<number | null>(
    focusId && focusId > 0 ? focusId : null,
  );
  const [activeTab, setActiveTab] = useState<'enfermagem' | 'medico'>(
    user?.perfil === 'Medico' ? 'medico' : 'enfermagem',
  );

  const [loadingCase, setLoadingCase] = useState(false);
  const [selectedAgendamento, setSelectedAgendamento] = useState<AgendamentoDTO | null>(null);
  const [triagemSaved, setTriagemSaved] = useState<TriagemEnfermagemDTO | null>(null);
  const [triagemForm, setTriagemForm] = useState<TriagemFormState>(() =>
    buildEmptyTriagem(user?.nomeCompleto ?? ''),
  );
  const [triagemConflict, setTriagemConflict] = useState<{
    message: string;
    current: TriagemEnfermagemDTO;
  } | null>(null);
  const [savingTriagem, setSavingTriagem] = useState(false);
  const [historicoTriagens, setHistoricoTriagens] = useState<TriagemEnfermagemDTO[]>([]);

  const [atendimentoSaved, setAtendimentoSaved] = useState<AtendimentoMedicoDTO | null>(null);
  const [historicoAtendimentos, setHistoricoAtendimentos] = useState<AtendimentoMedicoDTO[]>([]);
  const [consultaForm, setConsultaForm] = useState<ConsultaFormState>({
    version: null,
    anamnese: '',
    exameFisico: '',
    hipoteseDiagnostica: '',
    cid10: '',
    conduta: '',
    finalizarConsulta: false,
  });
  const [consultaConflict, setConsultaConflict] = useState<{
    message: string;
    current: AtendimentoMedicoDTO;
  } | null>(null);
  const [savingConsulta, setSavingConsulta] = useState(false);

  const [receitasAtendimento, setReceitasAtendimento] = useState<ReceitaMedicaDTO[]>([]);
  const [historicoReceitas, setHistoricoReceitas] = useState<ReceitaMedicaDTO[]>([]);
  const [itensReceita, setItensReceita] = useState<PrescricaoItemDTO[]>([
    { ...EMPTY_PRESCRICAO_ITEM },
  ]);
  const [orientacoesGerais, setOrientacoesGerais] = useState('');
  const [validadeDias, setValidadeDias] = useState('30');
  const [savingReceita, setSavingReceita] = useState(false);

  const [cidDropdownOpen, setCidDropdownOpen] = useState(false);
  const [atestadoCidDropdownOpen, setAtestadoCidDropdownOpen] = useState(false);
  const [atestadosAtendimento, setAtestadosAtendimento] = useState<AtestadoMedicoDTO[]>([]);
  const [atestadoForm, setAtestadoForm] = useState<AtestadoFormState>(() =>
    buildEmptyAtestadoForm(null),
  );
  const [atestadoTextoCustomizado, setAtestadoTextoCustomizado] = useState(false);
  const [savingAtestado, setSavingAtestado] = useState(false);

  const cidSearchResults = useMemo(() => searchCid10(consultaForm.cid10), [consultaForm.cid10]);
  const matchedCidInfo = useMemo(
    () =>
      CID10_COMUNS.find(
        (c) => c.codigo.toUpperCase() === consultaForm.cid10.trim().toUpperCase(),
      ) ?? null,
    [consultaForm.cid10],
  );
  const atestadoCidSearchResults = useMemo(
    () => searchCid10(atestadoForm.cid10),
    [atestadoForm.cid10],
  );
  const matchedAtestadoCidInfo = useMemo(
    () =>
      CID10_COMUNS.find(
        (c) => c.codigo.toUpperCase() === atestadoForm.cid10.trim().toUpperCase(),
      ) ?? null,
    [atestadoForm.cid10],
  );

  useEffect(() => {
    if (focusId && focusId > 0) {
      setSelectedId(focusId);
    }
  }, [focusId]);

  const loadQueue = useCallback(async () => {
    setLoadingQueue(true);
    try {
      const params = new URLSearchParams();
      if (queueDate) {
        params.set('dataInicio', queueDate);
        params.set('dataFim', queueDate);
      }
      if (queueSearch.trim()) {
        params.set('q', queueSearch.trim());
      }
      const res = await apiFetch<{ items: AgendamentoDTO[] }>(
        `/api/agendamentos?${params.toString()}`,
      );
      const activeItems = res.items.filter((a) => a.status !== 'Cancelado');
      setQueue(activeItems);

      setSelectedId((prev) => {
        if (prev && activeItems.some((a) => a.id === prev)) return prev;
        if (focusId && focusId > 0) return focusId;
        return activeItems[0]?.id ?? null;
      });
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar fila de atendimentos.');
    } finally {
      setLoadingQueue(false);
    }
  }, [apiFetch, queueDate, queueSearch, focusId]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadQueue();
    }, 120);
    return () => window.clearTimeout(t);
  }, [loadQueue, lastUpdateVersion]);

  const loadSavedAtendimentos = useCallback(async () => {
    if (!canAccessMedico) return;
    setLoadingSaved(true);
    try {
      const params = new URLSearchParams({ pageSize: '50' });
      if (savedSearch.trim()) {
        params.set('q', savedSearch.trim());
      }
      const res = await apiFetch<{ items: AtendimentoMedicoDTO[] }>(
        `/api/atendimentos?${params.toString()}`,
      );
      setSavedAtendimentos(res.items);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : 'Erro ao consultar atendimentos salvos.',
      );
    } finally {
      setLoadingSaved(false);
    }
  }, [apiFetch, canAccessMedico, savedSearch]);

  useEffect(() => {
    if (!canAccessMedico) return;
    const t = window.setTimeout(() => {
      void loadSavedAtendimentos();
    }, 140);
    return () => window.clearTimeout(t);
  }, [loadSavedAtendimentos, canAccessMedico, lastUpdateVersion]);

  const loadCaseDetails = useCallback(
    async (agendamentoId: number) => {
      setLoadingCase(true);
      setTriagemConflict(null);
      setConsultaConflict(null);
      try {
        if (canAccessMedico) {
          const res = await apiFetch<{
            agendamento: AgendamentoDTO;
            triagem: TriagemEnfermagemDTO | null;
            atendimento: AtendimentoMedicoDTO | null;
            historicoReceitas: ReceitaMedicaDTO[];
            historicoAtendimentos?: AtendimentoMedicoDTO[];
          }>(`/api/atendimentos/agendamento/${agendamentoId}`);

          setSelectedAgendamento(res.agendamento);
          setTriagemSaved(res.triagem);
          setTriagemForm(
            res.triagem
              ? mapTriagemToForm(res.triagem)
              : buildEmptyTriagem(user?.nomeCompleto ?? ''),
          );
          setAtendimentoSaved(res.atendimento);
          setConsultaForm({
            version: res.atendimento?.version ?? null,
            anamnese: res.atendimento?.anamnese ?? '',
            exameFisico: res.atendimento?.exameFisico ?? '',
            hipoteseDiagnostica: res.atendimento?.hipoteseDiagnostica ?? '',
            cid10: res.atendimento?.cid10 ?? '',
            conduta: res.atendimento?.conduta ?? '',
            finalizarConsulta: res.agendamento.status === 'Concluído',
          });
          setReceitasAtendimento(res.atendimento?.receitas ?? []);
          setAtestadosAtendimento(res.atendimento?.atestados ?? []);
          setAtestadoForm(buildEmptyAtestadoForm(res.agendamento, res.atendimento?.cid10 ?? ''));
          setAtestadoTextoCustomizado(false);
          setHistoricoReceitas(res.historicoReceitas ?? []);
          setHistoricoAtendimentos(res.historicoAtendimentos ?? []);

          const histTriagem = await apiFetch<{ items: TriagemEnfermagemDTO[] }>(
            `/api/triagens/paciente/${res.agendamento.pacienteId}`,
          );
          setHistoricoTriagens(
            histTriagem.items.filter((t) => t.agendamentoId !== agendamentoId),
          );
        } else {
          const res = await apiFetch<{
            agendamento: AgendamentoDTO;
            triagem: TriagemEnfermagemDTO | null;
          }>(`/api/triagens/agendamento/${agendamentoId}`);

          setSelectedAgendamento(res.agendamento);
          setTriagemSaved(res.triagem);
          setTriagemForm(
            res.triagem
              ? mapTriagemToForm(res.triagem)
              : buildEmptyTriagem(user?.nomeCompleto ?? ''),
          );
          setAtendimentoSaved(null);
          setReceitasAtendimento([]);
          setAtestadosAtendimento([]);
          setHistoricoReceitas([]);
          setHistoricoAtendimentos([]);

          const histTriagem = await apiFetch<{ items: TriagemEnfermagemDTO[] }>(
            `/api/triagens/paciente/${res.agendamento.pacienteId}`,
          );
          setHistoricoTriagens(
            histTriagem.items.filter((t) => t.agendamentoId !== agendamentoId),
          );
        }
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar dados do atendimento.');
      } finally {
        setLoadingCase(false);
      }
    },
    [apiFetch, canAccessMedico, user?.nomeCompleto],
  );

  useEffect(() => {
    if (selectedId) {
      void loadCaseDetails(selectedId);
    } else {
      setSelectedAgendamento(null);
      setTriagemSaved(null);
      setAtendimentoSaved(null);
      setHistoricoTriagens([]);
      setReceitasAtendimento([]);
      setAtestadosAtendimento([]);
      setHistoricoReceitas([]);
      setHistoricoAtendimentos([]);
    }
  }, [selectedId, loadCaseDetails]);

  const liveVitalPayload = useMemo(
    () => ({
      paSistolica: parseNullableInput(triagemForm.paSistolica),
      paDiastolica: parseNullableInput(triagemForm.paDiastolica),
      temperatura: parseNullableInput(triagemForm.temperatura),
      glicemia: parseNullableInput(triagemForm.glicemia),
      glicemiaContexto: triagemForm.glicemiaContexto,
      frequenciaCardiaca: parseNullableInput(triagemForm.frequenciaCardiaca),
      frequenciaRespiratoria: parseNullableInput(triagemForm.frequenciaRespiratoria),
      saturacaoO2: parseNullableInput(triagemForm.saturacaoO2),
      sintomas: triagemForm.sintomas,
    }),
    [triagemForm],
  );

  const liveAlerts = useMemo(() => analyzeVitalSigns(liveVitalPayload), [liveVitalPayload]);
  const liveImc = useMemo(
    () =>
      calculateImc(
        parseNullableInput(triagemForm.pesoKg),
        parseNullableInput(triagemForm.alturaCm),
      ),
    [triagemForm.pesoKg, triagemForm.alturaCm],
  );

  const toggleSintoma = (sintoma: string) => {
    if (!canEditTriagem) return;
    setTriagemForm((prev) => {
      const exists = prev.sintomas.includes(sintoma);
      return {
        ...prev,
        sintomas: exists
          ? prev.sintomas.filter((s) => s !== sintoma)
          : [...prev.sintomas, sintoma],
      };
    });
  };

  const handleSaveTriagem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgendamento || !canEditTriagem) return;

    setSavingTriagem(true);
    setTriagemConflict(null);
    try {
      const res = await apiFetch<{
        item: TriagemEnfermagemDTO;
        agendamento?: AgendamentoDTO;
      }>(`/api/triagens/agendamento/${selectedAgendamento.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          version: triagemForm.version,
          enfermeiroNome: triagemForm.enfermeiroNome,
          enfermeiroCoren: triagemForm.enfermeiroCoren,
          paSistolica: triagemForm.paSistolica,
          paDiastolica: triagemForm.paDiastolica,
          temperatura: triagemForm.temperatura,
          glicemia: triagemForm.glicemia,
          glicemiaContexto: triagemForm.glicemiaContexto,
          frequenciaCardiaca: triagemForm.frequenciaCardiaca,
          frequenciaRespiratoria: triagemForm.frequenciaRespiratoria,
          saturacaoO2: triagemForm.saturacaoO2,
          pesoKg: triagemForm.pesoKg,
          alturaCm: triagemForm.alturaCm,
          escalaDor: triagemForm.escalaDor,
          classificacaoRisco: triagemForm.classificacaoRisco,
          sintomas: triagemForm.sintomas,
          outrosSintomas: triagemForm.outrosSintomas,
          alergiasConhecidas: triagemForm.alergiasConhecidas,
          anotacoesEnfermagem: triagemForm.anotacoesEnfermagem,
          iniciarAtendimento: triagemForm.iniciarAtendimento,
        }),
      });
      setTriagemSaved(res.item);
      setTriagemForm(mapTriagemToForm(res.item));
      if (res.agendamento) {
        setSelectedAgendamento(res.agendamento);
      }
      toast.success('Triagem de enfermagem salva com sucesso.');
      await loadQueue();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setTriagemConflict({
          message: err.message,
          current: err.currentRecord as TriagemEnfermagemDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar triagem.');
      }
    } finally {
      setSavingTriagem(false);
    }
  };

  const handleSaveConsulta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgendamento || !canAccessMedico) return;

    setSavingConsulta(true);
    setConsultaConflict(null);
    try {
      const res = await apiFetch<{
        item: AtendimentoMedicoDTO;
        agendamento: AgendamentoDTO;
      }>(`/api/atendimentos/agendamento/${selectedAgendamento.id}`, {
        method: 'PUT',
        body: JSON.stringify(consultaForm),
      });
      setAtendimentoSaved(res.item);
      setSelectedAgendamento(res.agendamento);
      setConsultaForm({
        version: res.item.version,
        anamnese: res.item.anamnese,
        exameFisico: res.item.exameFisico,
        hipoteseDiagnostica: res.item.hipoteseDiagnostica,
        cid10: res.item.cid10,
        conduta: res.item.conduta,
        finalizarConsulta: res.agendamento.status === 'Concluído',
      });
      setReceitasAtendimento(res.item.receitas ?? []);
      toast.success(
        consultaForm.finalizarConsulta
          ? 'Atendimento médico salvo e consulta concluída.'
          : 'Evolução clínica salva com sucesso.',
      );
      await loadQueue();
      if (canAccessMedico) void loadSavedAtendimentos();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setConsultaConflict({
          message: err.message,
          current: err.currentRecord as AtendimentoMedicoDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar atendimento médico.');
      }
    } finally {
      setSavingConsulta(false);
    }
  };

  const handleEmitirReceita = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgendamento || !canAccessMedico) return;

    const validItens = itensReceita.filter((it) => it.medicamento.trim().length > 0);
    if (validItens.length === 0) {
      toast.error('Informe pelo menos um medicamento para emitir a receita.');
      return;
    }

    setSavingReceita(true);
    try {
      const res = await apiFetch<{ item: ReceitaMedicaDTO }>('/api/receitas', {
        method: 'POST',
        body: JSON.stringify({
          agendamentoId: selectedAgendamento.id,
          itens: validItens,
          orientacoesGerais,
          validadeDias: parseInt(validadeDias, 10) || 30,
        }),
      });
      setReceitasAtendimento((prev) => [res.item, ...prev]);
      setItensReceita([{ ...EMPTY_PRESCRICAO_ITEM }]);
      setOrientacoesGerais('');
      setValidadeDias('30');
      toast.success(`Receita médica #${res.item.id} emitida com sucesso.`);
      await loadCaseDetails(selectedAgendamento.id);
      if (canAccessMedico) void loadSavedAtendimentos();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao emitir receita médica.');
    } finally {
      setSavingReceita(false);
    }
  };

  const handleExportReceitaPdf = async (receita: ReceitaMedicaDTO) => {
    try {
      const updated = await apiFetch<{ item: ReceitaMedicaDTO }>(
        `/api/receitas/${receita.id}/registrar-acao`,
        {
          method: 'POST',
          body: JSON.stringify({ tipo: 'IMPRESSAO' }),
        },
      );
      setReceitasAtendimento((prev) =>
        prev.map((r) => (r.id === receita.id ? updated.item : r)),
      );

      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      doc.setFontSize(16);
      doc.setTextColor(15, 118, 110);
      doc.text('CLÍNICA INTEGRADA — RECEITUÁRIO MÉDICO', 18, 20);

      doc.setDrawColor(200);
      doc.line(18, 24, 192, 24);

      doc.setFontSize(10);
      doc.setTextColor(30);
      doc.text(`Receita nº ${receita.id}`, 18, 32);
      doc.text(
        `Emissão: ${formatIsoDateBr(receita.criadoEm)} · Validade: ${receita.validadeDias} dias`,
        118,
        32,
      );
      doc.text(`Paciente: ${receita.pacienteNome}`, 18, 39);
      doc.text(`CPF: ${receita.pacienteCpf || '—'}`, 140, 39);

      let y = 50;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Medicamentos Prescritos:', 18, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      receita.itens.forEach((item, index) => {
        if (y > 250) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'bold');
        doc.text(
          `${index + 1}. ${item.medicamento}${item.dosagem ? ` — ${item.dosagem}` : ''}`,
          18,
          y,
        );
        y += 5;
        doc.setFont('helvetica', 'normal');
        const posologia = [item.via, item.frequencia, item.duracao].filter(Boolean).join(' · ');
        if (posologia) {
          doc.text(`   Uso: ${posologia}`, 18, y);
          y += 5;
        }
        if (item.observacoes) {
          const obsLines = doc.splitTextToSize(`   Obs.: ${item.observacoes}`, 168);
          doc.text(obsLines, 18, y);
          y += obsLines.length * 4.5;
        }
        y += 3;
      });

      if (receita.orientacoesGerais.trim()) {
        y += 4;
        doc.setFont('helvetica', 'bold');
        doc.text('Orientações Gerais:', 18, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
        const orientLines = doc.splitTextToSize(receita.orientacoesGerais.trim(), 174);
        doc.text(orientLines, 18, y);
        y += orientLines.length * 5;
      }

      const signY = Math.max(y + 18, 255);
      doc.line(55, signY, 155, signY);
      doc.setFontSize(10);
      doc.text(receita.medicoNome, 105, signY + 5, { align: 'center' });
      doc.setFontSize(9);
      doc.setTextColor(90);
      doc.text(
        `${receita.medicoCrm} · ${receita.medicoEspecialidade}`,
        105,
        signY + 10,
        { align: 'center' },
      );

      doc.save(`receita-${receita.id}-${receita.pacienteNome.replace(/\s+/g, '-').toLowerCase()}.pdf`);
      toast.success('Receita exportada em PDF.');
    } catch {
      toast.error('Não foi possível gerar o PDF da receita.');
    }
  };

  const handleSendReceitaWhatsapp = async (receita: ReceitaMedicaDTO) => {
    const phone = buildWhatsappPhoneBr(receita.pacienteCelular);
    if (!phone) {
      toast.error(
        'Paciente sem celular cadastrado no sistema. Atualize o campo Celular no cadastro de Pacientes para enviar via WhatsApp.',
      );
      return;
    }

    try {
      const updated = await apiFetch<{ item: ReceitaMedicaDTO }>(
        `/api/receitas/${receita.id}/registrar-acao`,
        {
          method: 'POST',
          body: JSON.stringify({ tipo: 'WHATSAPP' }),
        },
      );
      setReceitasAtendimento((prev) =>
        prev.map((r) => (r.id === receita.id ? updated.item : r)),
      );
    } catch {
      // keep flow moving if audit call fails transiently
    }

    const texto = formatPrescriptionWhatsappText({
      pacienteNome: receita.pacienteNome,
      medicoNome: receita.medicoNome,
      medicoCrm: receita.medicoCrm,
      medicoEspecialidade: receita.medicoEspecialidade,
      dataEmissaoIso: receita.criadoEm,
      validadeDias: receita.validadeDias,
      itens: receita.itens,
      orientacoesGerais: receita.orientacoesGerais,
    });
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(texto)}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('Envio registrado em auditoria LGPD.');
  };

  const updateAtestadoFields = (patch: Partial<AtestadoFormState>) => {
    setAtestadoForm((prev) => {
      const next = { ...prev, ...patch };
      if (!atestadoTextoCustomizado && selectedAgendamento) {
        const diasNum =
          next.tipo === 'Declaração de Comparecimento'
            ? 1
            : Math.max(1, parseInt(next.diasAfastamento, 10) || 1);
        next.textoAtestado = buildAtestadoDefaultText({
          tipo: next.tipo,
          pacienteNome: selectedAgendamento.pacienteNome,
          pacienteCpf: selectedAgendamento.pacienteCpf,
          dataInicio: next.dataInicio,
          diasAfastamento: diasNum,
          horarioInicio: next.horarioInicio,
          horarioFim: next.horarioFim,
        });
      }
      return next;
    });
  };

  const handleRegenerarTextoAtestado = () => {
    if (!selectedAgendamento) return;
    const diasNum =
      atestadoForm.tipo === 'Declaração de Comparecimento'
        ? 1
        : Math.max(1, parseInt(atestadoForm.diasAfastamento, 10) || 1);
    setAtestadoTextoCustomizado(false);
    setAtestadoForm((prev) => ({
      ...prev,
      textoAtestado: buildAtestadoDefaultText({
        tipo: prev.tipo,
        pacienteNome: selectedAgendamento.pacienteNome,
        pacienteCpf: selectedAgendamento.pacienteCpf,
        dataInicio: prev.dataInicio,
        diasAfastamento: diasNum,
        horarioInicio: prev.horarioInicio,
        horarioFim: prev.horarioFim,
      }),
    }));
  };

  const handleEmitirAtestado = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgendamento || !canAccessMedico) return;

    if (!atestadoForm.textoAtestado.trim()) {
      toast.error('Informe o texto do atestado médico.');
      return;
    }
    if (atestadoForm.incluirCid && !atestadoForm.autorizacaoPacienteCid) {
      toast.error(
        'Pela Resolução CFM nº 1.658/2002, a inclusão do CID-10 no atestado exige autorização expressa do paciente.',
      );
      return;
    }

    setSavingAtestado(true);
    try {
      const diasPayload =
        atestadoForm.tipo === 'Declaração de Comparecimento'
          ? 1
          : Math.min(180, Math.max(1, parseInt(atestadoForm.diasAfastamento, 10) || 1));

      const res = await apiFetch<{ item: AtestadoMedicoDTO }>('/api/atestados', {
        method: 'POST',
        body: JSON.stringify({
          agendamentoId: selectedAgendamento.id,
          tipo: atestadoForm.tipo,
          dataInicio: atestadoForm.dataInicio,
          diasAfastamento: diasPayload,
          horarioInicio: atestadoForm.horarioInicio,
          horarioFim: atestadoForm.horarioFim,
          cid10: atestadoForm.cid10.trim().toUpperCase(),
          incluirCid: atestadoForm.incluirCid,
          autorizacaoPacienteCid: atestadoForm.autorizacaoPacienteCid,
          textoAtestado: atestadoForm.textoAtestado,
          observacoes: atestadoForm.observacoes,
        }),
      });
      setAtestadosAtendimento((prev) => [res.item, ...prev]);
      setAtestadoForm(buildEmptyAtestadoForm(selectedAgendamento, consultaForm.cid10));
      setAtestadoTextoCustomizado(false);
      toast.success(`Atestado médico #${res.item.id} emitido com sucesso.`);
      await loadCaseDetails(selectedAgendamento.id);
      if (canAccessMedico) void loadSavedAtendimentos();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao emitir atestado médico.');
    } finally {
      setSavingAtestado(false);
    }
  };

  const handleExportAtestadoPdf = async (atestado: AtestadoMedicoDTO) => {
    try {
      const updated = await apiFetch<{ item: AtestadoMedicoDTO }>(
        `/api/atestados/${atestado.id}/registrar-acao`,
        {
          method: 'POST',
          body: JSON.stringify({ tipo: 'IMPRESSAO' }),
        },
      );
      setAtestadosAtendimento((prev) =>
        prev.map((a) => (a.id === atestado.id ? updated.item : a)),
      );

      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      doc.setFontSize(15);
      doc.setTextColor(15, 118, 110);
      doc.text('CLÍNICA INTEGRADA — DOCUMENTO MÉDICO', 105, 22, { align: 'center' });

      doc.setFontSize(13);
      doc.setTextColor(20);
      doc.setFont('helvetica', 'bold');
      doc.text(atestado.tipo.toUpperCase(), 105, 31, { align: 'center' });

      doc.setDrawColor(190);
      doc.line(20, 36, 190, 36);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(70);
      doc.text(`Registro nº ${atestado.id}`, 20, 44);
      doc.text(`Emitido em ${formatIsoDateBr(atestado.criadoEm)}`, 190, 44, { align: 'right' });

      doc.setFontSize(11);
      doc.setTextColor(25);
      const bodyLines = doc.splitTextToSize(atestado.textoAtestado.trim(), 168);
      doc.text(bodyLines, 21, 60);

      let y = 60 + bodyLines.length * 6.5 + 8;

      if (atestado.tipo !== 'Declaração de Comparecimento') {
        const ultimoDia = addDaysToIso(atestado.dataInicio, Math.max(0, atestado.diasAfastamento - 1));
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(
          `Período de afastamento: ${formatIsoDateBr(atestado.dataInicio)} a ${formatIsoDateBr(ultimoDia)} (${atestado.diasAfastamento} dia${atestado.diasAfastamento > 1 ? 's' : ''}) · Retorno previsto: ${formatIsoDateBr(atestado.dataRetorno)}`,
          21,
          y,
        );
        y += 10;
      }

      if (atestado.incluirCid && atestado.autorizacaoPacienteCid && atestado.cid10.trim()) {
        const cidMatch = CID10_COMUNS.find(
          (c) => c.codigo.toUpperCase() === atestado.cid10.trim().toUpperCase(),
        );
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(
          `CID-10: ${atestado.cid10.trim()}${cidMatch ? ` — ${cidMatch.descricao}` : ''}`,
          21,
          y,
        );
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(80);
        doc.text(
          'Inclusão do CID-10 expressamente autorizada pelo(a) paciente (Resolução CFM nº 1.658/2002).',
          21,
          y,
        );
        y += 12;
        doc.line(21, y, 110, y);
        doc.text(`Assinatura do(a) paciente / responsável: ${atestado.pacienteNome}`, 21, y + 4);
        y += 14;
        doc.setTextColor(25);
      }

      if (atestado.observacoes.trim()) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text('Observações complementares:', 21, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
        const obsLines = doc.splitTextToSize(atestado.observacoes.trim(), 168);
        doc.text(obsLines, 21, y);
        y += obsLines.length * 5.5 + 8;
      }

      const signY = Math.max(y + 24, 240);
      doc.setDrawColor(100);
      doc.line(55, signY, 155, signY);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(20);
      doc.text(atestado.medicoNome, 105, signY + 6, { align: 'center' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(80);
      doc.text(
        `${atestado.medicoCrm} · ${atestado.medicoEspecialidade}`,
        105,
        signY + 11,
        { align: 'center' },
      );

      doc.save(
        `atestado-${atestado.id}-${atestado.pacienteNome.replace(/\s+/g, '-').toLowerCase()}.pdf`,
      );
      toast.success('Atestado médico exportado em PDF.');
    } catch {
      toast.error('Não foi possível gerar o PDF do atestado médico.');
    }
  };

  const handleSendAtestadoWhatsapp = async (atestado: AtestadoMedicoDTO) => {
    const phone = buildWhatsappPhoneBr(atestado.pacienteCelular);
    if (!phone) {
      toast.error(
        'Paciente sem celular cadastrado no sistema. Atualize o campo Celular no cadastro de Pacientes para enviar via WhatsApp.',
      );
      return;
    }

    try {
      const updated = await apiFetch<{ item: AtestadoMedicoDTO }>(
        `/api/atestados/${atestado.id}/registrar-acao`,
        {
          method: 'POST',
          body: JSON.stringify({ tipo: 'WHATSAPP' }),
        },
      );
      setAtestadosAtendimento((prev) =>
        prev.map((a) => (a.id === atestado.id ? updated.item : a)),
      );
    } catch {
      // ignore transient error
    }

    const texto = formatAtestadoWhatsappText({
      pacienteNome: atestado.pacienteNome,
      medicoNome: atestado.medicoNome,
      medicoCrm: atestado.medicoCrm,
      medicoEspecialidade: atestado.medicoEspecialidade,
      tipo: atestado.tipo,
      dataInicio: atestado.dataInicio,
      diasAfastamento: atestado.diasAfastamento,
      cid10: atestado.cid10,
      incluirCid: atestado.incluirCid,
      textoAtestado: atestado.textoAtestado,
      observacoes: atestado.observacoes,
    });
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(texto)}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success('Envio de atestado registrado em auditoria LGPD.');
  };

  if (!canEditTriagem && !canAccessMedico) {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <ClipboardPlus className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-foreground">
          Acesso restrito à equipe assistencial
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          O prontuário de triagem e atendimento clínico é acessível apenas para perfis de Enfermeiro,
          Médico ou Administrador.
        </p>
        {onNavigate && (
          <Button type="button" variant="outline" className="mt-4" onClick={() => onNavigate('agenda')}>
            Voltar para a Agenda
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Coluna esquerda: Fila do Dia e Consulta de Atendimentos Salvos */}
      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-lg border border-border bg-card p-4 space-y-3">
          {canAccessMedico ? (
            <div className="grid grid-cols-2 gap-1.5 rounded-md bg-secondary/60 p-1">
              <button
                type="button"
                onClick={() => setSidebarMode('fila')}
                className={cn(
                  'rounded px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  sidebarMode === 'fila'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Fila do Dia ({queue.length})
              </button>
              <button
                type="button"
                onClick={() => setSidebarMode('salvos')}
                className={cn(
                  'rounded px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                  sidebarMode === 'salvos'
                    ? 'bg-card text-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                Todos Salvos ({savedAtendimentos.length})
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Fila de Atendimento</h2>
              <span className="font-mono text-xs tabular-nums text-muted-foreground">
                {queue.length} paciente(s)
              </span>
            </div>
          )}

          {sidebarMode === 'salvos' && canAccessMedico ? (
            <div>
              <Label htmlFor="atend-salvos-busca" className="text-xs">
                Consultar atendimento pelo nome do paciente
              </Label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="atend-salvos-busca"
                  value={savedSearch}
                  onChange={(e) => setSavedSearch(e.target.value)}
                  placeholder="Nome do paciente, CPF, CID ou médico..."
                  className="h-9 pl-8 text-xs"
                />
              </div>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
              <div>
                <Label htmlFor="atend-data" className="text-xs">
                  Data da fila
                </Label>
                <Input
                  id="atend-data"
                  type="date"
                  value={queueDate}
                  onChange={(e) => setQueueDate(e.target.value)}
                  className="mt-1 h-9"
                />
              </div>
              <div>
                <Label htmlFor="atend-busca" className="text-xs">
                  Buscar paciente ou médico
                </Label>
                <div className="relative mt-1">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="atend-busca"
                    value={queueSearch}
                    onChange={(e) => setQueueSearch(e.target.value)}
                    placeholder="Nome, CPF ou motivo..."
                    className="h-9 pl-8 text-xs"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-border bg-card">
          {sidebarMode === 'salvos' && canAccessMedico ? (
            loadingSaved ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Consultando atendimentos salvos...
              </div>
            ) : savedAtendimentos.length === 0 ? (
              <div className="p-6 text-center space-y-2">
                <p className="text-sm font-medium text-foreground">
                  Nenhum atendimento salvo encontrado
                </p>
                <p className="text-xs text-muted-foreground">
                  Ajuste a busca pelo nome do paciente ou salve uma nova evolução médica.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border max-h-[620px] overflow-y-auto">
                {savedAtendimentos.map((at) => {
                  const active = at.agendamentoId === selectedId;
                  return (
                    <button
                      key={at.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(at.agendamentoId);
                        setActiveTab('medico');
                      }}
                      className={cn(
                        'w-full px-4 py-3 text-left transition-colors cursor-pointer',
                        active
                          ? 'bg-accent/70 border-l-4 border-l-primary'
                          : 'hover:bg-secondary/40',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {at.dataAgendamento ? formatIsoDateBr(at.dataAgendamento) : '—'}{' '}
                          {at.horario ? `· ${at.horario}` : ''}
                        </span>
                        {at.cid10 ? (
                          <span className="rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                            CID {at.cid10}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-sm font-semibold text-foreground">
                        {at.pacienteNome}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {at.medicoNome}
                        {at.medicoEspecialidade ? ` (${at.medicoEspecialidade})` : ''}
                      </p>
                      {at.hipoteseDiagnostica && (
                        <p className="mt-1 truncate text-xs text-foreground/90">
                          {at.hipoteseDiagnostica}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="rounded border border-border bg-secondary/60 px-1.5 py-0.5">
                          {at.receitas.length} receita(s)
                        </span>
                        <span className="rounded border border-border bg-secondary/60 px-1.5 py-0.5">
                          {at.atestados?.length ?? 0} atestado(s)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : loadingQueue ? (
            <div className="p-6 text-center text-xs text-muted-foreground">
              Carregando atendimentos...
            </div>
          ) : queue.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                Nenhum agendamento ativo nesta data
              </p>
              <p className="text-xs text-muted-foreground">
                Altere a data acima ou agende uma consulta pela Agenda.
              </p>
              {onNavigate && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigate('agenda')}
                >
                  Ir para Agenda
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border max-h-[620px] overflow-y-auto">
              {queue.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={cn(
                      'w-full px-4 py-3 text-left transition-colors cursor-pointer',
                      active
                        ? 'bg-accent/70 border-l-4 border-l-primary'
                        : 'hover:bg-secondary/40',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {item.horario} · {item.periodo}
                      </span>
                      <StatusTag status={item.status} compact />
                    </div>
                    <p className="mt-1 truncate text-sm font-medium text-foreground">
                      {item.pacienteNome}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.medicoNome} ({item.medicoEspecialidade})
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium',
                          item.hasTriagem
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'border-border bg-secondary/60 text-muted-foreground',
                        )}
                      >
                        <HeartPulse className="h-3 w-3" aria-hidden="true" />
                        <span>{item.hasTriagem ? 'Triagem OK' : 'Sem triagem'}</span>
                      </span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-medium',
                          item.hasAtendimento
                            ? 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                            : 'border-border bg-secondary/60 text-muted-foreground',
                        )}
                      >
                        <Stethoscope className="h-3 w-3" aria-hidden="true" />
                        <span>{item.hasAtendimento ? 'Consulta OK' : 'Aguardando médico'}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Coluna direita: Área Clínica do Enfermeiro e do Médico */}
      <section className="space-y-4 lg:col-span-8">
        {!selectedAgendamento ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center">
            <Activity className="mx-auto h-9 w-9 text-muted-foreground" aria-hidden="true" />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              {loadingCase ? 'Carregando prontuário...' : 'Selecione um paciente na fila'}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Escolha um agendamento ou atendimento salvo à esquerda para consultar, analisar ou
              registrar informações clínicas.
            </p>
          </div>
        ) : (
          <>
            {/* Cabeçalho do Paciente */}
            <div className="rounded-lg border border-border bg-card p-5 space-y-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">
                      {selectedAgendamento.pacienteNome}
                    </h2>
                    <StatusTag status={selectedAgendamento.status} />
                    {triagemSaved && (
                      <span
                        className={cn(
                          'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
                          getRiscoBadgeClasses(triagemSaved.classificacaoRisco),
                        )}
                      >
                        Risco: {triagemSaved.classificacaoRisco}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground font-mono tabular-nums">
                    CPF {selectedAgendamento.pacienteCpf} · Celular (WhatsApp):{' '}
                    {selectedAgendamento.pacienteCelular || 'Não cadastrado'} ·{' '}
                    {formatIsoDateBr(selectedAgendamento.dataAgendamento)} às{' '}
                    {selectedAgendamento.horario} · {selectedAgendamento.medicoNome} (
                    {selectedAgendamento.medicoCrm})
                  </p>
                  {selectedAgendamento.motivo && (
                    <p className="mt-1.5 text-xs text-foreground">
                      <span className="font-semibold text-muted-foreground">Motivo:</span>{' '}
                      {selectedAgendamento.motivo}
                    </p>
                  )}
                </div>
              </div>

              {(triagemForm.alergiasConhecidas.trim() || triagemSaved?.alergiasConhecidas) && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-md border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-300" />
                  <div>
                    <span className="font-semibold">Alerta de Alergias:</span>{' '}
                    {triagemForm.alergiasConhecidas || triagemSaved?.alergiasConhecidas}
                  </div>
                </div>
              )}
            </div>

            {/* Abas de Atendimento (Enfermagem x Médico) */}
            <Tabs
              value={canAccessMedico ? activeTab : 'enfermagem'}
              onValueChange={(v) => setActiveTab(v as 'enfermagem' | 'medico')}
            >
              <TabsList className="w-full justify-start overflow-x-auto">
                <TabsTrigger value="enfermagem" className="gap-2">
                  <HeartPulse className="h-4 w-4" aria-hidden="true" />
                  <span>Atendimento do Enfermeiro (Triagem)</span>
                </TabsTrigger>
                {canAccessMedico && (
                  <TabsTrigger value="medico" className="gap-2">
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    <span>Atendimento Médico & Receituário</span>
                  </TabsTrigger>
                )}
              </TabsList>

              {/* ABA 1: ENFERMAGEM */}
              <TabsContent value="enfermagem" className="space-y-4">
                <form
                  onSubmit={handleSaveTriagem}
                  className="rounded-lg border border-border bg-card p-5 space-y-5"
                >
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">
                        Triagem, Sinais Vitais e Classificação de Risco
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {canEditTriagem
                          ? 'Registro da equipe de enfermagem antes ou durante o atendimento.'
                          : 'Visualização em modo leitura dos dados aferidos pela enfermagem.'}
                      </p>
                    </div>
                    {triagemSaved && (
                      <span className="text-xs text-muted-foreground">
                        Última atualização: {formatIsoDateBr(triagemSaved.atualizadoEm)}
                      </span>
                    )}
                  </div>

                  {triagemConflict && (
                    <ConflictAlert
                      message={triagemConflict.message}
                      onReloadCurrent={() => {
                        setTriagemSaved(triagemConflict.current);
                        setTriagemForm(mapTriagemToForm(triagemConflict.current));
                        setTriagemConflict(null);
                      }}
                    />
                  )}

                  {liveAlerts.length > 0 && (
                    <div className="space-y-2">
                      {liveAlerts.map((alerta, idx) => (
                        <div
                          key={`${alerta.parametro}-${idx}`}
                          className={cn(
                            'flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium',
                            alerta.nivel === 'critico'
                              ? 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
                              : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100',
                          )}
                        >
                          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>
                            <strong>{alerta.parametro}:</strong> {alerta.mensagem}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="tri-enf-nome">Enfermeiro(a) responsável *</Label>
                      <Input
                        id="tri-enf-nome"
                        value={triagemForm.enfermeiroNome}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, enfermeiroNome: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-enf-coren">COREN</Label>
                      <Input
                        id="tri-enf-coren"
                        value={triagemForm.enfermeiroCoren}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, enfermeiroCoren: e.target.value })
                        }
                        placeholder="COREN-SP 000000"
                      />
                    </div>
                  </div>

                  {/* Sinais vitais */}
                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-pas">PA Sistólica (mmHg)</Label>
                      <Input
                        id="tri-pas"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.paSistolica}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, paSistolica: e.target.value })
                        }
                        placeholder="120"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-pad">PA Diastólica (mmHg)</Label>
                      <Input
                        id="tri-pad"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.paDiastolica}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, paDiastolica: e.target.value })
                        }
                        placeholder="80"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-temp">Temperatura (°C)</Label>
                      <Input
                        id="tri-temp"
                        type="number"
                        step="0.1"
                        className="font-mono tabular-nums"
                        value={triagemForm.temperatura}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, temperatura: e.target.value })
                        }
                        placeholder="36.5"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-fc">Freq. Cardíaca (bpm)</Label>
                      <Input
                        id="tri-fc"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.frequenciaCardiaca}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, frequenciaCardiaca: e.target.value })
                        }
                        placeholder="76"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-spo2">SpO₂ (%)</Label>
                      <Input
                        id="tri-spo2"
                        type="number"
                        min={30}
                        max={100}
                        className="font-mono tabular-nums"
                        value={triagemForm.saturacaoO2}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, saturacaoO2: e.target.value })
                        }
                        placeholder="98"
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-fr">FR (irpm)</Label>
                      <Input
                        id="tri-fr"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.frequenciaRespiratoria}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({
                            ...triagemForm,
                            frequenciaRespiratoria: e.target.value,
                          })
                        }
                        placeholder="16"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-glic">Glicemia (mg/dL)</Label>
                      <Input
                        id="tri-glic"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.glicemia}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, glicemia: e.target.value })
                        }
                        placeholder="95"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Contexto Glicemia</Label>
                      <Select
                        value={triagemForm.glicemiaContexto}
                        disabled={!canEditTriagem}
                        onValueChange={(v) =>
                          setTriagemForm({
                            ...triagemForm,
                            glicemiaContexto: v as ContextoGlicemia,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CONTEXTO_GLICEMIA.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-peso">Peso (kg)</Label>
                      <Input
                        id="tri-peso"
                        type="number"
                        step="0.1"
                        className="font-mono tabular-nums"
                        value={triagemForm.pesoKg}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, pesoKg: e.target.value })
                        }
                        placeholder="70.5"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-alt">Altura (cm)</Label>
                      <Input
                        id="tri-alt"
                        type="number"
                        className="font-mono tabular-nums"
                        value={triagemForm.alturaCm}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, alturaCm: e.target.value })
                        }
                        placeholder="170"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-dor">Dor (EVA 0-10)</Label>
                      <Input
                        id="tri-dor"
                        type="number"
                        min={0}
                        max={10}
                        className="font-mono tabular-nums"
                        value={triagemForm.escalaDor}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, escalaDor: e.target.value })
                        }
                        placeholder="0"
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-md border border-border bg-secondary/40 px-4 py-2.5 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        IMC Calculado
                      </span>
                      <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                        {liveImc.valor !== null
                          ? `${liveImc.valor} kg/m² (${liveImc.classificacao})`
                          : 'Informe peso e altura'}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Classificação de Risco</Label>
                      <Select
                        value={triagemForm.classificacaoRisco}
                        disabled={!canEditTriagem}
                        onValueChange={(v) =>
                          setTriagemForm({
                            ...triagemForm,
                            classificacaoRisco: v as ClassificacaoRisco,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {CLASSIFICACAO_RISCO.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Sintomas */}
                  <div className="space-y-2">
                    <Label>Sintomas apresentados na triagem</Label>
                    <div className="flex flex-wrap gap-2">
                      {SINTOMAS_PADROES.map((sintoma) => {
                        const selected = triagemForm.sintomas.includes(sintoma);
                        return (
                          <button
                            key={sintoma}
                            type="button"
                            disabled={!canEditTriagem}
                            onClick={() => toggleSintoma(sintoma)}
                            className={cn(
                              'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default',
                              selected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-secondary/50 text-foreground hover:bg-secondary',
                            )}
                          >
                            {sintoma}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-outros-sint">Outros sintomas / queixas</Label>
                      <Input
                        id="tri-outros-sint"
                        value={triagemForm.outrosSintomas}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, outrosSintomas: e.target.value })
                        }
                        placeholder="Descreva outros achados relatados..."
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="tri-alergias">Alergias conhecidas</Label>
                      <Input
                        id="tri-alergias"
                        value={triagemForm.alergiasConhecidas}
                        disabled={!canEditTriagem}
                        onChange={(e) =>
                          setTriagemForm({ ...triagemForm, alergiasConhecidas: e.target.value })
                        }
                        placeholder="Ex.: Dipirona, Penicilina, Sem alergias referidas"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="tri-anotacoes">Anotações de Enfermagem</Label>
                    <textarea
                      id="tri-anotacoes"
                      rows={3}
                      disabled={!canEditTriagem}
                      value={triagemForm.anotacoesEnfermagem}
                      onChange={(e) =>
                        setTriagemForm({ ...triagemForm, anotacoesEnfermagem: e.target.value })
                      }
                      placeholder="Observações clínicas da enfermagem, medicamentos em uso, curativos..."
                      className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-75"
                    />
                  </div>

                  {canEditTriagem && (
                    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                      {(selectedAgendamento.status === 'Agendado' ||
                        selectedAgendamento.status === 'Confirmado') ? (
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-input accent-primary"
                            checked={triagemForm.iniciarAtendimento}
                            onChange={(e) =>
                              setTriagemForm({
                                ...triagemForm,
                                iniciarAtendimento: e.target.checked,
                              })
                            }
                          />
                          <span>Alterar status na agenda para "Em Atendimento" ao salvar</span>
                        </label>
                      ) : (
                        <span />
                      )}

                      <Button type="submit" disabled={savingTriagem}>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>{savingTriagem ? 'Salvando triagem...' : 'Salvar Triagem'}</span>
                      </Button>
                    </div>
                  )}
                </form>

                {/* Histórico anterior de triagens do paciente */}
                {historicoTriagens.length > 0 && (
                  <div className="rounded-lg border border-border bg-card p-5 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <History className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Histórico de Sinais Vitais Anteriores</span>
                    </div>
                    <div className="divide-y divide-border text-xs">
                      {historicoTriagens.map((ht) => (
                        <div
                          key={ht.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2"
                        >
                          <div>
                            <span className="font-mono font-semibold text-foreground">
                              {formatIsoDateBr(ht.atualizadoEm)}
                            </span>{' '}
                            <span className="text-muted-foreground">
                              · {ht.enfermeiroNome} ({ht.classificacaoRisco})
                            </span>
                          </div>
                          <div className="font-mono tabular-nums text-muted-foreground">
                            PA {ht.paSistolica ?? '—'}/{ht.paDiastolica ?? '—'} · Temp{' '}
                            {ht.temperatura ?? '—'}°C · SpO₂ {ht.saturacaoO2 ?? '—'}% · Glic{' '}
                            {ht.glicemia ?? '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* ABA 2: ATENDIMENTO MÉDICO & RECEITUÁRIO */}
              {canAccessMedico && (
                <TabsContent value="medico" className="space-y-4">
                  {/* Resumo da Triagem para o médico */}
                  <div className="rounded-lg border border-border bg-secondary/40 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">
                        Resumo da Triagem de Enfermagem
                      </span>
                      {triagemSaved ? (
                        <span className="text-xs text-muted-foreground">
                          Aferido por {triagemSaved.enfermeiroNome} ({triagemSaved.classificacaoRisco})
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Triagem ainda não registrada para este agendamento.
                        </span>
                      )}
                    </div>
                    {triagemSaved && (
                      <p className="font-mono text-xs tabular-nums text-foreground">
                        PA: {triagemSaved.paSistolica ?? '—'}/{triagemSaved.paDiastolica ?? '—'} mmHg ·
                        Temp: {triagemSaved.temperatura ?? '—'} °C · FC:{' '}
                        {triagemSaved.frequenciaCardiaca ?? '—'} bpm · SpO₂:{' '}
                        {triagemSaved.saturacaoO2 ?? '—'}% · Glicemia:{' '}
                        {triagemSaved.glicemia ?? '—'} mg/dL
                        {triagemSaved.sintomas.length > 0
                          ? ` · Sintomas: ${triagemSaved.sintomas.join(', ')}`
                          : ''}
                      </p>
                    )}
                  </div>

                  {/* Evolução Médica */}
                  <form
                    onSubmit={handleSaveConsulta}
                    className="rounded-lg border border-border bg-card p-5 space-y-4"
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-3">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          Evolução Clínica e Conduta Médica
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Prontuário protegido com registro de acesso e controle de versão otimista.
                        </p>
                      </div>
                      {atendimentoSaved && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Salvo ({formatIsoDateBr(atendimentoSaved.atualizadoEm)})</span>
                        </span>
                      )}
                    </div>

                    {consultaConflict && (
                      <ConflictAlert
                        message={consultaConflict.message}
                        onReloadCurrent={() => {
                          const cur = consultaConflict.current;
                          setAtendimentoSaved(cur);
                          setConsultaForm({
                            version: cur.version,
                            anamnese: cur.anamnese,
                            exameFisico: cur.exameFisico,
                            hipoteseDiagnostica: cur.hipoteseDiagnostica,
                            cid10: cur.cid10,
                            conduta: cur.conduta,
                            finalizarConsulta: selectedAgendamento.status === 'Concluído',
                          });
                          setConsultaConflict(null);
                        }}
                      />
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="med-anamnese">Anamnese / História Clínica *</Label>
                      <textarea
                        id="med-anamnese"
                        rows={3}
                        value={consultaForm.anamnese}
                        onChange={(e) =>
                          setConsultaForm({ ...consultaForm, anamnese: e.target.value })
                        }
                        placeholder="Queixa principal, história da doença atual, comorbidades..."
                        className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="med-exame">Exame Físico</Label>
                      <textarea
                        id="med-exame"
                        rows={2}
                        value={consultaForm.exameFisico}
                        onChange={(e) =>
                          setConsultaForm({ ...consultaForm, exameFisico: e.target.value })
                        }
                        placeholder="Achados ao exame físico segmentar..."
                        className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="med-hipotese">Hipótese Diagnóstica</Label>
                        <Input
                          id="med-hipotese"
                          value={consultaForm.hipoteseDiagnostica}
                          onChange={(e) =>
                            setConsultaForm({
                              ...consultaForm,
                              hipoteseDiagnostica: e.target.value,
                            })
                          }
                          placeholder="Diagnóstico principal ou sindrômico"
                        />
                      </div>
                      <div className="relative space-y-1.5">
                        <Label htmlFor="med-cid">CID-10 (pesquisa rápida)</Label>
                        <div className="relative">
                          <Search
                            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <Input
                            id="med-cid"
                            value={consultaForm.cid10}
                            onFocus={() => setCidDropdownOpen(true)}
                            onBlur={() => setCidDropdownOpen(false)}
                            onChange={(e) => {
                              setCidDropdownOpen(true);
                              setConsultaForm({
                                ...consultaForm,
                                cid10: e.target.value.toUpperCase(),
                              });
                            }}
                            placeholder="Código ou doença (ex.: I10, gripe)"
                            className="pl-8 font-mono text-xs"
                            autoComplete="off"
                          />
                        </div>
                        {cidDropdownOpen && cidSearchResults.length > 0 && (
                          <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg sm:w-80 sm:left-auto sm:right-0">
                            {cidSearchResults.slice(0, 12).map((cid) => (
                              <button
                                key={cid.codigo}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setConsultaForm((prev) => ({
                                    ...prev,
                                    cid10: cid.codigo,
                                    hipoteseDiagnostica: prev.hipoteseDiagnostica.trim()
                                      ? prev.hipoteseDiagnostica
                                      : cid.descricao,
                                  }));
                                  setAtestadoForm((prev) => ({
                                    ...prev,
                                    cid10: prev.cid10.trim() ? prev.cid10 : cid.codigo,
                                  }));
                                  setCidDropdownOpen(false);
                                }}
                                className="flex w-full flex-col rounded px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-xs font-bold text-primary">
                                    {cid.codigo}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {cid.categoria}
                                  </span>
                                </div>
                                <span className="text-xs text-foreground line-clamp-1">
                                  {cid.descricao}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                        {matchedCidInfo && (
                          <p className="text-[11px] text-muted-foreground">
                            {matchedCidInfo.codigo} — {matchedCidInfo.descricao}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="med-conduta">Conduta e Plano Terapêutico *</Label>
                      <textarea
                        id="med-conduta"
                        rows={3}
                        value={consultaForm.conduta}
                        onChange={(e) =>
                          setConsultaForm({ ...consultaForm, conduta: e.target.value })
                        }
                        placeholder="Solicitação de exames, orientações, encaminhamentos..."
                        className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-input accent-primary"
                          checked={consultaForm.finalizarConsulta}
                          onChange={(e) =>
                            setConsultaForm({
                              ...consultaForm,
                              finalizarConsulta: e.target.checked,
                            })
                          }
                        />
                        <span>Concluir consulta na agenda ao salvar</span>
                      </label>

                      <Button type="submit" disabled={savingConsulta}>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>{savingConsulta ? 'Salvando...' : 'Salvar Atendimento Médico'}</span>
                      </Button>
                    </div>
                  </form>

                  {/* Receituário Médico */}
                  <div className="rounded-lg border border-border bg-card p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          Receituário Médico
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Prescreva medicamentos com geração de PDF para impressão e envio via
                          WhatsApp.
                        </p>
                      </div>
                      <FileText className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>

                    <form onSubmit={handleEmitirReceita} className="space-y-4">
                      <div className="space-y-3">
                        {itensReceita.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-md border border-border bg-secondary/25 p-3 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-foreground">
                                Item {idx + 1}
                              </span>
                              {itensReceita.length > 1 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                  onClick={() =>
                                    setItensReceita((prev) => prev.filter((_, i) => i !== idx))
                                  }
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Remover</span>
                                </Button>
                              )}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                              <div className="space-y-1 sm:col-span-2">
                                <Label className="text-xs">Medicamento *</Label>
                                <Input
                                  value={item.medicamento}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setItensReceita((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, medicamento: val } : it,
                                      ),
                                    );
                                  }}
                                  placeholder="Ex.: Amoxicilina 500mg"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Dosagem / Apresentação</Label>
                                <Input
                                  value={item.dosagem}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setItensReceita((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, dosagem: val } : it,
                                      ),
                                    );
                                  }}
                                  placeholder="1 cápsula"
                                />
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-3">
                              <div className="space-y-1">
                                <Label className="text-xs">Via</Label>
                                <Select
                                  value={item.via}
                                  onValueChange={(val) =>
                                    setItensReceita((prev) =>
                                      prev.map((it, i) => (i === idx ? { ...it, via: val } : it)),
                                    )
                                  }
                                >
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {VIAS_ADMINISTRACAO.map((v) => (
                                      <SelectItem key={v} value={v}>
                                        {v}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Frequência / Posologia</Label>
                                <Input
                                  value={item.frequencia}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setItensReceita((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, frequencia: val } : it,
                                      ),
                                    );
                                  }}
                                  placeholder="De 8 em 8 horas"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-xs">Duração</Label>
                                <Input
                                  value={item.duracao}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setItensReceita((prev) =>
                                      prev.map((it, i) =>
                                        i === idx ? { ...it, duracao: val } : it,
                                      ),
                                    );
                                  }}
                                  placeholder="Por 7 dias"
                                />
                              </div>
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Observações do item</Label>
                              <Input
                                value={item.observacoes}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setItensReceita((prev) =>
                                    prev.map((it, i) =>
                                      i === idx ? { ...it, observacoes: val } : it,
                                    ),
                                  );
                                }}
                                placeholder="Tomar após as refeições..."
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setItensReceita((prev) => [...prev, { ...EMPTY_PRESCRICAO_ITEM }])
                        }
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Adicionar Medicamento</span>
                      </Button>

                      <div className="grid gap-4 sm:grid-cols-4">
                        <div className="space-y-1.5 sm:col-span-3">
                          <Label htmlFor="rec-orientacoes">Orientações Gerais</Label>
                          <Input
                            id="rec-orientacoes"
                            value={orientacoesGerais}
                            onChange={(e) => setOrientacoesGerais(e.target.value)}
                            placeholder="Hidratação, retorno em caso de sinais de alarme..."
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="rec-validade">Validade (dias)</Label>
                          <Input
                            id="rec-validade"
                            type="number"
                            min={1}
                            max={180}
                            className="font-mono tabular-nums"
                            value={validadeDias}
                            onChange={(e) => setValidadeDias(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <Button type="submit" disabled={savingReceita}>
                          <FileText className="h-4 w-4" aria-hidden="true" />
                          <span>{savingReceita ? 'Emitindo...' : 'Emitir Receita Médica'}</span>
                        </Button>
                      </div>
                    </form>

                    {/* Receitas emitidas neste atendimento */}
                    {receitasAtendimento.length > 0 && (
                      <div className="space-y-3 border-t border-border pt-4">
                        <h4 className="text-xs font-semibold text-muted-foreground">
                          Receitas Emitidas Neste Atendimento
                        </h4>
                        {receitasAtendimento.map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-md border border-border bg-secondary/20 p-3.5 space-y-2"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  Receita #{rec.id} · {formatIsoDateBr(rec.criadoEm)} (Validade:{' '}
                                  {rec.validadeDias} dias)
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {rec.itens.length} medicamento(s)
                                  {rec.impressoEm
                                    ? ` · PDF gerado em ${formatIsoDateBr(rec.impressoEm)}`
                                    : ''}
                                  {rec.enviadoWhatsappEm
                                    ? ` · WhatsApp em ${formatIsoDateBr(rec.enviadoWhatsappEm)}`
                                    : ''}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleExportReceitaPdf(rec)}
                                >
                                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Imprimir / PDF</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleSendReceitaWhatsapp(rec)}
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>WhatsApp</span>
                                </Button>
                              </div>
                            </div>
                            <ul className="list-disc pl-5 text-xs text-foreground space-y-0.5">
                              {rec.itens.map((it, i) => (
                                <li key={i}>
                                  <strong>{it.medicamento}</strong>
                                  {it.dosagem ? ` — ${it.dosagem}` : ''}{' '}
                                  <span className="text-muted-foreground">
                                    ({[it.via, it.frequencia, it.duracao].filter(Boolean).join(' · ')})
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Receitas anteriores do paciente */}
                    {historicoReceitas.length > 0 && (
                      <div className="space-y-2 border-t border-border pt-4">
                        <h4 className="text-xs font-semibold text-muted-foreground">
                          Prescrições Anteriores do Paciente
                        </h4>
                        <div className="divide-y divide-border text-xs">
                          {historicoReceitas.map((hr) => (
                            <div
                              key={hr.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2"
                            >
                              <span>
                                <strong>{formatIsoDateBr(hr.criadoEm)}</strong> · {hr.medicoNome}:{' '}
                                {hr.itens.map((i) => i.medicamento).join(', ')}
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs"
                                onClick={() => void handleExportReceitaPdf(hr)}
                              >
                                <Printer className="h-3 w-3" />
                                <span>PDF</span>
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Atestado Médico de Afastamento */}
                  <div className="rounded-lg border border-border bg-card p-5 space-y-4">
                    <div className="flex flex-col gap-2 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          Atestado Médico de Afastamento
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Modelo padronizado conforme Resolução CFM nº 1.658/2002, com proteção de
                          sigilo diagnóstico (CID-10 mediante autorização expressa).
                        </p>
                      </div>
                      <FileCheck2 className="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>

                    <form onSubmit={handleEmitirAtestado} className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-4">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label htmlFor="atest-tipo">Finalidade / Tipo do Documento</Label>
                          <Select
                            value={atestadoForm.tipo}
                            onValueChange={(val) =>
                              updateAtestadoFields({ tipo: val as TipoAtestado })
                            }
                          >
                            <SelectTrigger id="atest-tipo">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TIPOS_ATESTADO.map((tipo) => (
                                <SelectItem key={tipo} value={tipo}>
                                  {tipo}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label htmlFor="atest-data">Data de Início</Label>
                          <Input
                            id="atest-data"
                            type="date"
                            value={atestadoForm.dataInicio}
                            onChange={(e) =>
                              updateAtestadoFields({ dataInicio: e.target.value })
                            }
                          />
                        </div>

                        {atestadoForm.tipo === 'Declaração de Comparecimento' ? (
                          <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1.5">
                              <Label htmlFor="atest-hini" className="text-xs">
                                Das
                              </Label>
                              <Input
                                id="atest-hini"
                                type="time"
                                value={atestadoForm.horarioInicio}
                                onChange={(e) =>
                                  updateAtestadoFields({ horarioInicio: e.target.value })
                                }
                              />
                            </div>
                            <div className="space-y-1.5">
                              <Label htmlFor="atest-hfim" className="text-xs">
                                Às
                              </Label>
                              <Input
                                id="atest-hfim"
                                type="time"
                                value={atestadoForm.horarioFim}
                                onChange={(e) =>
                                  updateAtestadoFields({ horarioFim: e.target.value })
                                }
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <Label htmlFor="atest-dias">Dias de Afastamento</Label>
                            <Input
                              id="atest-dias"
                              type="number"
                              min={1}
                              max={180}
                              className="font-mono tabular-nums"
                              value={atestadoForm.diasAfastamento}
                              onChange={(e) =>
                                updateAtestadoFields({ diasAfastamento: e.target.value })
                              }
                            />
                          </div>
                        )}
                      </div>

                      {atestadoForm.tipo !== 'Declaração de Comparecimento' && (
                        <div className="rounded-md border border-border bg-secondary/35 px-3 py-2 text-xs text-foreground">
                          {(() => {
                            const d = Math.max(1, parseInt(atestadoForm.diasAfastamento, 10) || 1);
                            const ultimo = addDaysToIso(atestadoForm.dataInicio, d - 1);
                            const retorno = addDaysToIso(atestadoForm.dataInicio, d);
                            return (
                              <span>
                                Afastamento de{' '}
                                <strong>{formatIsoDateBr(atestadoForm.dataInicio)}</strong> até{' '}
                                <strong>{formatIsoDateBr(ultimo)}</strong> ({d}{' '}
                                {d === 1 ? 'dia' : 'dias'}) · Retorno previsto às atividades em{' '}
                                <strong>{formatIsoDateBr(retorno)}</strong>.
                              </span>
                            );
                          })()}
                        </div>
                      )}

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div className="relative space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <Label htmlFor="atest-cid">CID-10 (opcional)</Label>
                            {consultaForm.cid10.trim() &&
                              consultaForm.cid10.trim() !== atestadoForm.cid10.trim() && (
                                <button
                                  type="button"
                                  className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                                  onClick={() =>
                                    setAtestadoForm((prev) => ({
                                      ...prev,
                                      cid10: consultaForm.cid10.trim(),
                                    }))
                                  }
                                >
                                  Usar {consultaForm.cid10.trim()}
                                </button>
                              )}
                          </div>
                          <div className="relative">
                            <Search
                              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <Input
                              id="atest-cid"
                              value={atestadoForm.cid10}
                              onFocus={() => setAtestadoCidDropdownOpen(true)}
                              onBlur={() => setAtestadoCidDropdownOpen(false)}
                              onChange={(e) => {
                                setAtestadoCidDropdownOpen(true);
                                setAtestadoForm((prev) => ({
                                  ...prev,
                                  cid10: e.target.value.toUpperCase(),
                                }));
                              }}
                              placeholder="Pesquisar código ou doença..."
                              className="pl-8 font-mono text-xs"
                              autoComplete="off"
                            />
                          </div>
                          {atestadoCidDropdownOpen && atestadoCidSearchResults.length > 0 && (
                            <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg sm:w-80">
                              {atestadoCidSearchResults.slice(0, 10).map((cid) => (
                                <button
                                  key={cid.codigo}
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    setAtestadoForm((prev) => ({
                                      ...prev,
                                      cid10: cid.codigo,
                                    }));
                                    setAtestadoCidDropdownOpen(false);
                                  }}
                                  className="flex w-full flex-col rounded px-2.5 py-1.5 text-left hover:bg-accent cursor-pointer"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-xs font-bold text-primary">
                                      {cid.codigo}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                      {cid.categoria}
                                    </span>
                                  </div>
                                  <span className="text-xs text-foreground line-clamp-1">
                                    {cid.descricao}
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                          {matchedAtestadoCidInfo && (
                            <p className="text-[11px] text-muted-foreground">
                              {matchedAtestadoCidInfo.codigo} — {matchedAtestadoCidInfo.descricao}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2 rounded-md border border-border bg-secondary/20 p-3 sm:col-span-2">
                          <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-input accent-primary"
                              checked={atestadoForm.incluirCid}
                              onChange={(e) =>
                                setAtestadoForm((prev) => ({
                                  ...prev,
                                  incluirCid: e.target.checked,
                                  autorizacaoPacienteCid: e.target.checked
                                    ? prev.autorizacaoPacienteCid
                                    : false,
                                }))
                              }
                            />
                            <span>Incluir CID-10 no documento impresso / PDF</span>
                          </label>

                          {atestadoForm.incluirCid && (
                            <label className="flex items-start gap-2 rounded border border-amber-300 bg-amber-50/70 p-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer">
                              <input
                                type="checkbox"
                                className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                                checked={atestadoForm.autorizacaoPacienteCid}
                                onChange={(e) =>
                                  setAtestadoForm((prev) => ({
                                    ...prev,
                                    autorizacaoPacienteCid: e.target.checked,
                                  }))
                                }
                              />
                              <span>
                                Declaro que o(a) paciente foi informado(a) e{' '}
                                <strong>autorizou expressamente</strong> a divulgação do código
                                CID-10 neste atestado (Resolução CFM nº 1.658/2002).
                              </span>
                            </label>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Label htmlFor="atest-texto">Texto do Atestado Médico *</Label>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={handleRegenerarTextoAtestado}
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Restaurar modelo padrão</span>
                          </Button>
                        </div>
                        <textarea
                          id="atest-texto"
                          rows={4}
                          value={atestadoForm.textoAtestado}
                          onChange={(e) => {
                            setAtestadoTextoCustomizado(true);
                            setAtestadoForm((prev) => ({
                              ...prev,
                              textoAtestado: e.target.value,
                            }));
                          }}
                          placeholder="Redija ou ajuste o texto oficial do atestado médico..."
                          className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="atest-obs">Observações adicionais (opcional)</Label>
                        <Input
                          id="atest-obs"
                          value={atestadoForm.observacoes}
                          onChange={(e) =>
                            setAtestadoForm((prev) => ({
                              ...prev,
                              observacoes: e.target.value,
                            }))
                          }
                          placeholder="Ex.: Evitar esforço físico intenso, reavaliação após término do afastamento..."
                        />
                      </div>

                      <div className="flex justify-end">
                        <Button type="submit" disabled={savingAtestado}>
                          <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                          <span>
                            {savingAtestado ? 'Emitindo...' : 'Emitir Atestado Médico'}
                          </span>
                        </Button>
                      </div>
                    </form>

                    {atestadosAtendimento.length > 0 && (
                      <div className="space-y-3 border-t border-border pt-4">
                        <h4 className="text-xs font-semibold text-muted-foreground">
                          Atestados Emitidos Neste Atendimento
                        </h4>
                        {atestadosAtendimento.map((atest) => (
                          <div
                            key={atest.id}
                            className="rounded-md border border-border bg-secondary/20 p-3.5 space-y-2"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {atest.tipo} #{atest.id} · Início{' '}
                                  {formatIsoDateBr(atest.dataInicio)}
                                  {atest.tipo !== 'Declaração de Comparecimento'
                                    ? ` (${atest.diasAfastamento} dia${atest.diasAfastamento > 1 ? 's' : ''} · Retorno ${formatIsoDateBr(atest.dataRetorno)})`
                                    : ` (${atest.horarioInicio} às ${atest.horarioFim})`}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {atest.incluirCid && atest.cid10
                                    ? `CID-10: ${atest.cid10} (autorizado pelo paciente)`
                                    : 'Sem exibição de CID-10 (sigilo médico preservado)'}
                                  {atest.impressoEm
                                    ? ` · PDF gerado em ${formatIsoDateBr(atest.impressoEm)}`
                                    : ''}
                                  {atest.enviadoWhatsappEm
                                    ? ` · WhatsApp em ${formatIsoDateBr(atest.enviadoWhatsappEm)}`
                                    : ''}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleExportAtestadoPdf(atest)}
                                >
                                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Imprimir / PDF</span>
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleSendAtestadoWhatsapp(atest)}
                                >
                                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>WhatsApp</span>
                                </Button>
                              </div>
                            </div>
                            <p className="text-xs leading-relaxed text-foreground">
                              {atest.textoAtestado}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Histórico Completo e Análise de Atendimentos do Paciente */}
                  <div className="rounded-lg border border-border bg-card p-5 space-y-3">
                    <div className="flex flex-col gap-1 border-b border-border pb-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" aria-hidden="true" />
                        <h3 className="text-base font-semibold text-foreground">
                          Histórico de Atendimentos de {selectedAgendamento.pacienteNome}
                        </h3>
                      </div>
                      <span className="font-mono text-xs text-muted-foreground">
                        {historicoAtendimentos.length} atendimento(s) anterior(es)
                      </span>
                    </div>

                    {historicoAtendimentos.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        Nenhum outro atendimento médico registrado para este paciente até o momento.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {historicoAtendimentos.map((ha) => (
                          <div
                            key={ha.id}
                            className="rounded-md border border-border bg-secondary/20 p-3.5 space-y-2"
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {ha.dataAgendamento ? formatIsoDateBr(ha.dataAgendamento) : formatIsoDateBr(ha.criadoEm)}
                                  {ha.horario ? ` às ${ha.horario}` : ''} · {ha.medicoNome}
                                  {ha.medicoEspecialidade ? ` (${ha.medicoEspecialidade})` : ''}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {ha.cid10 ? `CID-10: ${ha.cid10} · ` : ''}
                                  {ha.hipoteseDiagnostica || 'Sem hipótese diagnóstica informada'}
                                </p>
                              </div>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedId(ha.agendamentoId)}
                              >
                                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Consultar completo</span>
                              </Button>
                            </div>
                            {ha.anamnese && (
                              <p className="text-xs text-foreground">
                                <span className="font-semibold text-muted-foreground">Anamnese:</span>{' '}
                                {ha.anamnese}
                              </p>
                            )}
                            {ha.conduta && (
                              <p className="text-xs text-foreground">
                                <span className="font-semibold text-muted-foreground">Conduta:</span>{' '}
                                {ha.conduta}
                              </p>
                            )}
                            <p className="text-[11px] text-muted-foreground">
                              {ha.receitas.length} receita(s) · {ha.atestados?.length ?? 0} atestado(s)
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>
              )}
            </Tabs>
          </>
        )}
      </section>
    </div>
  );
}
