import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  Plus,
  Stethoscope,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import type { AppSection } from '../components/AppShell.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { Button } from '../components/ui/button.tsx';
import { useAgendaSync } from '../contexts/AgendaSyncContext.tsx';
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import {
  formatIsoDateBr,
  type AgendamentoDTO,
  type StatusAgendamento,
} from '../shared/clinic.ts';

interface DashboardResponse {
  resumoHoje: {
    dataHoje: string;
    totalHoje: number;
    agendadosHoje: number;
    confirmadosHoje: number;
    emAtendimentoHoje: number;
    concluidosHoje: number;
    canceladosHoje: number;
    totalPacientes: number;
    totalMedicos: number;
    totalEnfermeiros: number;
  };
  consultasHoje: AgendamentoDTO[];
  proximosHorarios: AgendamentoDTO[];
}

export function DashboardPage({
  onNavigate,
}: {
  onNavigate: (section: AppSection, focusId?: number) => void;
}) {
  const { user, apiFetch } = useAuth();
  const { lastUpdateVersion } = useAgendaSync();

  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiFetch<DashboardResponse>('/api/dashboard');
      setData(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar painel.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, lastUpdateVersion]);

  const changeQuickStatus = async (item: AgendamentoDTO, nextStatus: StatusAgendamento) => {
    setUpdatingId(item.id);
    try {
      await apiFetch(`/api/agendamentos/${item.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, version: item.version }),
      });
      toast.success(`Status atualizado para "${nextStatus}".`);
      await loadDashboard();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Não foi possível atualizar o status.');
      await loadDashboard();
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-border bg-card" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-lg border border-border bg-card" />
      </div>
    );
  }

  const { resumoHoje, consultasHoje, proximosHorarios } = data;
  const canOpenAtendimento =
    user?.perfil === 'Administrador' || user?.perfil === 'Medico' || user?.perfil === 'Enfermeiro';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            Olá, {user?.nomeCompleto}
          </h2>
          <p className="text-sm text-muted-foreground">
            Resumo assistencial de hoje ({formatIsoDateBr(resumoHoje.dataHoje)})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" onClick={() => onNavigate('agenda')}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span>Ver Calendário</span>
          </Button>
          <Button type="button" onClick={() => onNavigate('agenda', -1)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Agendamento</span>
          </Button>
        </div>
      </div>

      {/* Faixa de KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Consultas Hoje</span>
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {resumoHoje.totalHoje}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {resumoHoje.confirmadosHoje} confirmadas · {resumoHoje.emAtendimentoHoje} em atendimento
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Concluídas Hoje</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {resumoHoje.concluidosHoje}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {resumoHoje.agendadosHoje} aguardando confirmação
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Pacientes Cadastrados</span>
            <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {resumoHoje.totalPacientes}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Base protegida pela LGPD</p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Equipe Clínica Ativa</span>
            <Stethoscope className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-foreground">
            {resumoHoje.totalMedicos + resumoHoje.totalEnfermeiros}
          </p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {resumoHoje.totalMedicos} médicos · {resumoHoje.totalEnfermeiros} enfermeiros
          </p>
        </div>
      </div>

      {/* Consultas do dia + Próximos horários */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-border bg-card lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">Consultas de Hoje</h3>
              <p className="text-xs text-muted-foreground">
                Acompanhamento em tempo real da fila do dia
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('agenda')}
            >
              <span>Abrir agenda</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </div>

          {consultasHoje.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-foreground">Sem consultas marcadas para hoje</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Acesse a agenda para registrar novos atendimentos.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {consultasHoje.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="mt-0.5 shrink-0 font-mono text-sm font-semibold tabular-nums text-foreground">
                      {c.horario}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {c.pacienteNome}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.medicoNome} · {c.medicoEspecialidade}
                      </p>
                      {c.motivo && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {c.motivo}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {c.hasTriagem && (
                      <span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                        Triagem OK
                      </span>
                    )}
                    {c.hasAtendimento && (
                      <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
                        Consulta OK
                      </span>
                    )}
                    <StatusTag status={c.status} compact />
                    {canOpenAtendimento && c.status !== 'Cancelado' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2 text-xs"
                        onClick={() => onNavigate('atendimentos', c.id)}
                      >
                        <ClipboardPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Atender</span>
                      </Button>
                    )}
                    {c.status === 'Agendado' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        disabled={updatingId === c.id}
                        onClick={() => void changeQuickStatus(c, 'Confirmado')}
                      >
                        Confirmar
                      </Button>
                    )}
                    {c.status === 'Confirmado' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        disabled={updatingId === c.id}
                        onClick={() => void changeQuickStatus(c, 'Em Atendimento')}
                      >
                        Iniciar
                      </Button>
                    )}
                    {c.status === 'Em Atendimento' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-xs"
                        disabled={updatingId === c.id}
                        onClick={() => void changeQuickStatus(c, 'Concluído')}
                      >
                        Concluir
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-border bg-card lg:col-span-5">
          <div className="border-b border-border px-5 py-4">
            <h3 className="text-base font-semibold text-foreground">Próximos Horários</h3>
            <p className="text-xs text-muted-foreground">
              Próximos atendimentos ativos programados
            </p>
          </div>

          {proximosHorarios.length === 0 ? (
            <div className="px-5 py-12 text-center text-xs text-muted-foreground">
              Nenhum atendimento futuro pendente.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {proximosHorarios.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate('agenda', item.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-secondary/40 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {item.pacienteNome}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.medicoNome} · {item.periodo}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="inline-flex items-center gap-1 font-mono text-xs font-medium tabular-nums text-foreground">
                      <Clock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                      <span>
                        {formatIsoDateBr(item.dataAgendamento)} {item.horario}
                      </span>
                    </p>
                    <div className="mt-1">
                      <StatusTag status={item.status} compact />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
