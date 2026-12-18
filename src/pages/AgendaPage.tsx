import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  Pencil,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AppSection } from '../components/AppShell.tsx';
import { ConflictAlert } from '../components/ConflictAlert.tsx';
import { StatusTag, getCalendarBlockClasses } from '../components/StatusTag.tsx';
import { Button } from '../components/ui/button.tsx';
import { ConfirmDialog } from '../components/ui/confirm-dialog.tsx';
import { Input } from '../components/ui/input.tsx';
import { Label } from '../components/ui/label.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select.tsx';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet.tsx';
import { useAgendaSync } from '../contexts/AgendaSyncContext.tsx';
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import { cn } from '../lib/utils.ts';
import {
  HORARIOS_PADRAO,
  STATUS_AGENDAMENTO,
  TURNOS_TRABALHO,
  formatIsoDateBr,
  getTodayIsoLocal,
  inferPeriodoFromHorario,
  type AgendamentoDTO,
  type MedicoDTO,
  type PacienteDTO,
  type StatusAgendamento,
  type TurnoTrabalho,
} from '../shared/clinic.ts';

type CalendarView = 'dia' | 'semana' | 'mes' | 'lista';

interface AgendaFormState {
  id: number | null;
  version: number;
  pacienteId: number;
  medicoId: number;
  dataAgendamento: string;
  horario: string;
  periodo: TurnoTrabalho;
  motivo: string;
  status: StatusAgendamento;
}

function parseIsoDateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(iso: string, days: number): string {
  const d = parseIsoDateLocal(iso);
  d.setDate(d.getDate() + days);
  return toIsoDateLocal(d);
}

function getWeekDays(anchorIso: string): string[] {
  const d = parseIsoDateLocal(anchorIso);
  const dow = d.getDay(); // 0=Dom
  const mondayOffset = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(d);
    cur.setDate(d.getDate() + i);
    return toIsoDateLocal(cur);
  });
}

function getMonthGridDays(anchorIso: string): string[] {
  const d = parseIsoDateLocal(anchorIso);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const startOffset = first.getDay() === 0 ? -6 : 1 - first.getDay();
  const gridStart = new Date(first);
  gridStart.setDate(first.getDate() + startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const cur = new Date(gridStart);
    cur.setDate(gridStart.getDate() + i);
    return toIsoDateLocal(cur);
  });
}

const WEEKDAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function AgendaPage({
  focusId,
  onNavigate,
}: {
  focusId?: number;
  onNavigate?: (section: AppSection, focusId?: number) => void;
}) {
  const { user, apiFetch } = useAuth();
  const { lastUpdateVersion } = useAgendaSync();
  const canOpenAtendimento =
    user?.perfil === 'Administrador' || user?.perfil === 'Medico' || user?.perfil === 'Enfermeiro';

  const [view, setView] = useState<CalendarView>('semana');
  const [anchorDate, setAnchorDate] = useState<string>(getTodayIsoLocal());
  const [searchQuery, setSearchQuery] = useState('');
  const [medicoFilter, setMedicoFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const [appointments, setAppointments] = useState<AgendamentoDTO[]>([]);
  const [medicos, setMedicos] = useState<MedicoDTO[]>([]);
  const [pacientes, setPacientes] = useState<PacienteDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState<{ message: string; current: AgendamentoDTO } | null>(
    null,
  );
  const [slotError, setSlotError] = useState<string | null>(null);
  const [form, setForm] = useState<AgendaFormState>({
    id: null,
    version: 1,
    pacienteId: 0,
    medicoId: 0,
    dataAgendamento: getTodayIsoLocal(),
    horario: '09:00',
    periodo: 'Manhã',
    motivo: '',
    status: 'Agendado',
  });

  const [cancelTarget, setCancelTarget] = useState<AgendamentoDTO | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const dateRange = useMemo(() => {
    if (view === 'dia') {
      return { start: anchorDate, end: anchorDate };
    }
    if (view === 'semana') {
      const days = getWeekDays(anchorDate);
      return { start: days[0], end: days[6] };
    }
    if (view === 'mes') {
      const days = getMonthGridDays(anchorDate);
      return { start: days[0], end: days[days.length - 1] };
    }
    // Lista: janela de 60 dias em torno da data âncora
    return { start: addDaysIso(anchorDate, -15), end: addDaysIso(anchorDate, 45) };
  }, [view, anchorDate]);

  const loadCatalogs = useCallback(async () => {
    try {
      const [medRes, pacRes] = await Promise.all([
        apiFetch<{ items: MedicoDTO[] }>('/api/medicos?ativo=true&pageSize=100'),
        apiFetch<{ items: PacienteDTO[] }>('/api/pacientes?pageSize=100'),
      ]);
      setMedicos(medRes.items);
      setPacientes(pacRes.items);
    } catch {
      // handled on main request
    }
  }, [apiFetch]);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        dataInicio: dateRange.start,
        dataFim: dateRange.end,
      });
      if (medicoFilter !== 'ALL') params.set('medicoId', medicoFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const res = await apiFetch<{ items: AgendamentoDTO[] }>(
        `/api/agendamentos?${params.toString()}`,
      );
      setAppointments(res.items);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar agenda.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, dateRange, medicoFilter, statusFilter, searchQuery]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadAppointments();
    }, 120);
    return () => window.clearTimeout(t);
  }, [loadAppointments, lastUpdateVersion]);

  const openNewModal = useCallback(
    (prefillDate?: string, prefillHorario?: string) => {
      const h = prefillHorario || '09:00';
      setForm({
        id: null,
        version: 1,
        pacienteId: pacientes[0]?.id ?? 0,
        medicoId: medicos[0]?.id ?? 0,
        dataAgendamento: prefillDate || anchorDate,
        horario: h,
        periodo: inferPeriodoFromHorario(h),
        motivo: '',
        status: 'Agendado',
      });
      setPatientSearch('');
      setConflict(null);
      setSlotError(null);
      setSheetOpen(true);
    },
    [anchorDate, medicos, pacientes],
  );

  const openEditModal = useCallback((a: AgendamentoDTO) => {
    setForm({
      id: a.id,
      version: a.version,
      pacienteId: a.pacienteId,
      medicoId: a.medicoId,
      dataAgendamento: a.dataAgendamento,
      horario: a.horario,
      periodo: a.periodo,
      motivo: a.motivo,
      status: a.status,
    });
    setPatientSearch('');
    setConflict(null);
    setSlotError(null);
    setSheetOpen(true);
  }, []);

  useEffect(() => {
    if (focusId === -1) {
      openNewModal();
    } else if (focusId && focusId > 0) {
      const existing = appointments.find((a) => a.id === focusId);
      if (existing) {
        openEditModal(existing);
      } else {
        void apiFetch<{ item: AgendamentoDTO }>(`/api/agendamentos/${focusId}`)
          .then((res) => {
            setAnchorDate(res.item.dataAgendamento);
            openEditModal(res.item);
          })
          .catch(() => undefined);
      }
    }
  }, [focusId, appointments, openNewModal, openEditModal, apiFetch]);

  const handleNavigateRange = (direction: -1 | 1) => {
    if (view === 'dia') {
      setAnchorDate((d) => addDaysIso(d, direction));
    } else if (view === 'semana' || view === 'lista') {
      setAnchorDate((d) => addDaysIso(d, direction * 7));
    } else {
      const cur = parseIsoDateLocal(anchorDate);
      cur.setMonth(cur.getMonth() + direction);
      setAnchorDate(toIsoDateLocal(cur));
    }
  };

  const rangeLabel = useMemo(() => {
    const dt = parseIsoDateLocal(anchorDate);
    if (view === 'dia') {
      return dt.toLocaleDateString('pt-BR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    }
    if (view === 'mes') {
      return dt.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    }
    return `${formatIsoDateBr(dateRange.start)} a ${formatIsoDateBr(dateRange.end)}`;
  }, [anchorDate, view, dateRange]);

  const filteredPacientes = useMemo(() => {
    const q = patientSearch.trim().toLowerCase();
    if (!q) return pacientes;
    return pacientes.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        p.cpf.includes(q) ||
        p.nomeMae.toLowerCase().includes(q),
    );
  }, [pacientes, patientSearch]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflict(null);
    setSlotError(null);

    if (!form.pacienteId || !form.medicoId) {
      toast.error('Selecione o paciente e o médico.');
      return;
    }

    setSaving(true);
    try {
      if (form.id === null) {
        await apiFetch('/api/agendamentos', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Agendamento gravado com sucesso.');
      } else {
        await apiFetch(`/api/agendamentos/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Agendamento atualizado.');
      }
      setSheetOpen(false);
      await loadAppointments();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (err.code === 'SLOT_OCCUPIED') {
          setSlotError(err.message);
        } else if (err.currentRecord) {
          setConflict({
            message: err.message,
            current: err.currentRecord as AgendamentoDTO,
          });
        } else {
          toast.error(err.message);
        }
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao gravar agendamento.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/agendamentos/${cancelTarget.id}/cancelar`, {
        method: 'PATCH',
        body: JSON.stringify({ version: cancelTarget.version }),
      });
      toast.success('Agendamento cancelado.');
      setCancelTarget(null);
      setSheetOpen(false);
      await loadAppointments();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao cancelar agendamento.');
      await loadAppointments();
    } finally {
      setCancelling(false);
    }
  };

  const byDate = useMemo(() => {
    const map = new Map<string, AgendamentoDTO[]>();
    for (const a of appointments) {
      const list = map.get(a.dataAgendamento) ?? [];
      list.push(a);
      map.set(a.dataAgendamento, list);
    }
    return map;
  }, [appointments]);

  const weekDays = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const monthDays = useMemo(() => getMonthGridDays(anchorDate), [anchorDate]);
  const currentMonth = parseIsoDateLocal(anchorDate).getMonth();
  const todayIso = getTodayIsoLocal();

  return (
    <div className="space-y-5">
      {/* Cabeçalho e Ações */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-card p-1">
            {(['dia', 'semana', 'mes', 'lista'] as CalendarView[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer',
                  view === mode
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {mode === 'mes' ? 'Mês' : mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => handleNavigateRange(-1)}
              aria-label="Período anterior"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setAnchorDate(todayIso)}
            >
              Hoje
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => handleNavigateRange(1)}
              aria-label="Próximo período"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <span className="text-sm font-semibold capitalize text-foreground">
            {rangeLabel}
          </span>
        </div>

        <Button type="button" onClick={() => openNewModal()}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo Agendamento</span>
        </Button>
      </div>

      {/* Filtros + Legenda de Status */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar paciente, médico ou motivo..."
              className="pl-9"
            />
          </div>

          <Select value={medicoFilter} onValueChange={setMedicoFilter}>
            <SelectTrigger aria-label="Filtrar por médico">
              <SelectValue placeholder="Todos os médicos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os médicos</SelectItem>
              {medicos.map((m) => (
                <SelectItem key={m.id} value={String(m.id)}>
                  {m.nome} ({m.especialidade})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger aria-label="Filtrar por status">
              <SelectValue placeholder="Todos os status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os status</SelectItem>
              {STATUS_AGENDAMENTO.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="text-xs font-medium text-muted-foreground mr-1">Legenda:</span>
          {STATUS_AGENDAMENTO.map((st) => (
            <StatusTag key={st} status={st} compact />
          ))}
        </div>
      </div>

      {/* Visão Dia */}
      {view === 'dia' && (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border bg-secondary/40 px-5 py-3">
            <span className="text-sm font-semibold text-foreground">
              Grade do dia {formatIsoDateBr(anchorDate)}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => openNewModal(anchorDate, '09:00')}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Agendar neste dia</span>
            </Button>
          </div>
          <div className="divide-y divide-border">
            {HORARIOS_PADRAO.map((slot) => {
              const slotItems = (byDate.get(anchorDate) ?? []).filter((a) => a.horario === slot);
              return (
                <div
                  key={slot}
                  className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center"
                >
                  <div className="w-20 shrink-0 font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                    {slot}
                  </div>
                  <div className="flex flex-1 flex-wrap gap-2">
                    {slotItems.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => openNewModal(anchorDate, slot)}
                        className="text-xs text-muted-foreground/80 hover:text-primary hover:underline cursor-pointer"
                      >
                        + Horário livre (clique para agendar)
                      </button>
                    ) : (
                      slotItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openEditModal(item)}
                          className={cn(
                            'flex flex-1 min-w-[240px] items-center justify-between gap-3 rounded-md border px-3 py-2 text-left transition-colors cursor-pointer',
                            getCalendarBlockClasses(item.status),
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{item.pacienteNome}</p>
                            <p className="truncate text-xs opacity-85">
                              {item.medicoNome} · {item.medicoEspecialidade}
                            </p>
                          </div>
                          <StatusTag status={item.status} compact />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Visão Semana */}
      {view === 'semana' && (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((dayIso, idx) => {
            const list = byDate.get(dayIso) ?? [];
            const isToday = dayIso === todayIso;
            return (
              <div
                key={dayIso}
                className={cn(
                  'flex min-h-[260px] flex-col rounded-lg border bg-card',
                  isToday ? 'border-primary' : 'border-border',
                )}
              >
                <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground">
                      {WEEKDAY_SHORT[idx]}
                    </p>
                    <p
                      className={cn(
                        'font-mono text-sm font-semibold tabular-nums',
                        isToday ? 'text-primary' : 'text-foreground',
                      )}
                    >
                      {formatIsoDateBr(dayIso).slice(0, 5)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openNewModal(dayIso, '09:00')}
                    className="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                    title={`Agendar em ${formatIsoDateBr(dayIso)}`}
                    aria-label={`Agendar em ${formatIsoDateBr(dayIso)}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 space-y-2 p-2">
                  {loading ? (
                    <div className="h-12 animate-pulse rounded bg-secondary" />
                  ) : list.length === 0 ? (
                    <p className="py-6 text-center text-[11px] text-muted-foreground">
                      Sem consultas
                    </p>
                  ) : (
                    list.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => openEditModal(a)}
                        className={cn(
                          'w-full rounded-md border p-2 text-left text-xs transition-colors cursor-pointer',
                          getCalendarBlockClasses(a.status),
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-semibold tabular-nums">{a.horario}</span>
                          <span className="truncate text-[10px] font-medium">{a.status}</span>
                        </div>
                        <p className="mt-1 truncate font-medium">{a.pacienteNome}</p>
                        <p className="truncate text-[11px] opacity-80">{a.medicoNome}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visão Mês */}
      {view === 'mes' && (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="grid grid-cols-7 border-b border-border bg-secondary/50 text-center text-xs font-semibold text-muted-foreground">
            {WEEKDAY_SHORT.map((d) => (
              <div key={d} className="py-2.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-border">
            {monthDays.map((dayIso) => {
              const dt = parseIsoDateLocal(dayIso);
              const inMonth = dt.getMonth() === currentMonth;
              const isToday = dayIso === todayIso;
              const dayItems = byDate.get(dayIso) ?? [];
              return (
                <div
                  key={dayIso}
                  className={cn(
                    'min-h-[116px] p-2 transition-colors',
                    !inMonth && 'bg-secondary/25 text-muted-foreground',
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setAnchorDate(dayIso);
                        setView('dia');
                      }}
                      className={cn(
                        'font-mono text-xs font-semibold tabular-nums rounded px-1.5 py-0.5 hover:bg-secondary cursor-pointer',
                        isToday && 'bg-primary text-primary-foreground hover:bg-primary',
                      )}
                    >
                      {dt.getDate()}
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewModal(dayIso, '09:00')}
                      className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
                      aria-label={`Novo agendamento em ${formatIsoDateBr(dayIso)}`}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="space-y-1">
                    {dayItems.slice(0, 3).map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => openEditModal(a)}
                        className={cn(
                          'block w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] cursor-pointer',
                          getCalendarBlockClasses(a.status),
                        )}
                      >
                        <span className="font-mono font-medium tabular-nums">{a.horario}</span>{' '}
                        {a.pacienteNome}
                      </button>
                    ))}
                    {dayItems.length > 3 && (
                      <button
                        type="button"
                        onClick={() => {
                          setAnchorDate(dayIso);
                          setView('dia');
                        }}
                        className="w-full text-left text-[11px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        +{dayItems.length - 3} consultas
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Visão Lista */}
      {view === 'lista' && (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Data e Hora</th>
                  <th className="px-4 py-3">Paciente</th>
                  <th className="px-4 py-3">Médico</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Motivo</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                      Nenhum agendamento localizado neste intervalo.
                    </td>
                  </tr>
                ) : (
                  appointments.map((a) => (
                    <tr key={a.id} className="hover:bg-secondary/40">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums whitespace-nowrap">
                        <p className="font-semibold text-foreground">
                          {formatIsoDateBr(a.dataAgendamento)} · {a.horario}
                        </p>
                        <p className="text-muted-foreground">{a.periodo}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{a.pacienteNome}</p>
                        <p className="font-mono text-xs tabular-nums text-muted-foreground">
                          {a.pacienteCpf}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-foreground">{a.medicoNome}</p>
                        <p className="text-xs text-muted-foreground">{a.medicoEspecialidade}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusTag status={a.status} />
                          {a.hasTriagem && (
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                              Triagem
                            </span>
                          )}
                          {a.hasAtendimento && (
                            <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                              Consulta
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-muted-foreground">
                        {a.motivo || '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {canOpenAtendimento && onNavigate && a.status !== 'Cancelado' && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => onNavigate('atendimentos', a.id)}
                            >
                              <ClipboardPlus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Atender</span>
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(a)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </Button>
                          {a.status !== 'Cancelado' && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => setCancelTarget(a)}
                            >
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Cancelar</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Drawer lateral de Agendamento */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {form.id === null ? 'Novo Agendamento' : `Editar Agendamento #${form.id}`}
            </SheetTitle>
            <SheetDescription>
              Vínculo direto por ID de paciente e médico com validação de conflito de horário.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
            <SheetBody className="space-y-4">
              {conflict && (
                <ConflictAlert
                  message={conflict.message}
                  onReloadCurrent={() => {
                    const c = conflict.current;
                    setForm({
                      id: c.id,
                      version: c.version,
                      pacienteId: c.pacienteId,
                      medicoId: c.medicoId,
                      dataAgendamento: c.dataAgendamento,
                      horario: c.horario,
                      periodo: c.periodo,
                      motivo: c.motivo,
                      status: c.status,
                    });
                    setConflict(null);
                  }}
                />
              )}

              {slotError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
                >
                  {slotError}
                </div>
              )}

              <div className="space-y-2">
                <Label>Paciente *</Label>
                <Input
                  value={patientSearch}
                  onChange={(e) => setPatientSearch(e.target.value)}
                  placeholder="Filtrar paciente por nome ou CPF..."
                  className="h-9 text-xs"
                />
                <Select
                  value={form.pacienteId ? String(form.pacienteId) : ''}
                  onValueChange={(v) => setForm({ ...form, pacienteId: Number(v) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um paciente" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredPacientes.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>
                        {p.nome} ({p.cpf})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Médico *</Label>
                <Select
                  value={form.medicoId ? String(form.medicoId) : ''}
                  onValueChange={(v) => setForm({ ...form, medicoId: Number(v) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um médico" />
                  </SelectTrigger>
                  <SelectContent>
                    {medicos.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.nome} — {m.especialidade}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="age-data">Data *</Label>
                  <Input
                    id="age-data"
                    type="date"
                    value={form.dataAgendamento}
                    onChange={(e) => setForm({ ...form, dataAgendamento: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="age-hora">Horário *</Label>
                  <Input
                    id="age-hora"
                    type="time"
                    className="font-mono tabular-nums"
                    value={form.horario}
                    onChange={(e) => {
                      const h = e.target.value;
                      setForm({
                        ...form,
                        horario: h,
                        periodo: inferPeriodoFromHorario(h),
                      });
                    }}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Período *</Label>
                  <Select
                    value={form.periodo}
                    onValueChange={(v) => setForm({ ...form, periodo: v as TurnoTrabalho })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TURNOS_TRABALHO.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.id !== null && (
                <div className="space-y-1.5">
                  <Label>Status da consulta</Label>
                  <Select
                    value={form.status}
                    onValueChange={(v) => setForm({ ...form, status: v as StatusAgendamento })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_AGENDAMENTO.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="age-motivo">Motivo / Observações</Label>
                <textarea
                  id="age-motivo"
                  rows={3}
                  value={form.motivo}
                  onChange={(e) => setForm({ ...form, motivo: e.target.value })}
                  placeholder="Descreva a queixa principal ou observação de recepção..."
                  className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
            </SheetBody>

            <SheetFooter className="sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {form.id !== null && canOpenAtendimento && onNavigate && form.status !== 'Cancelado' && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const targetId = form.id!;
                      setSheetOpen(false);
                      onNavigate('atendimentos', targetId);
                    }}
                  >
                    <ClipboardPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Abrir Atendimento</span>
                  </Button>
                )}
                {form.id !== null && form.status !== 'Cancelado' && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => {
                      const currentItem = appointments.find((a) => a.id === form.id);
                      if (currentItem) setCancelTarget(currentItem);
                    }}
                  >
                    <CalendarIcon className="h-4 w-4" aria-hidden="true" />
                    <span>Cancelar Consulta</span>
                  </Button>
                )}
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                  Fechar
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving
                    ? 'Gravando...'
                    : form.id === null
                      ? 'Confirmar Agendamento'
                      : 'Salvar Alterações'}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
        title="Cancelar agendamento"
        description={
          cancelTarget
            ? `Deseja cancelar a consulta de "${cancelTarget.pacienteNome}" com ${cancelTarget.medicoNome} em ${formatIsoDateBr(cancelTarget.dataAgendamento)} às ${cancelTarget.horario}? O horário ficará disponível imediatamente para outro paciente.`
            : ''
        }
        confirmLabel="Confirmar Cancelamento"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
