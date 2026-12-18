import { CheckCircle2, Clock, PlayCircle, UserX, XCircle, CalendarCheck2 } from 'lucide-react';
import type { StatusAgendamento } from '../shared/clinic.ts';
import { cn } from '../lib/utils.ts';

const STATUS_CONFIG: Record<
  StatusAgendamento,
  { classes: string; icon: typeof Clock }
> = {
  Agendado: {
    classes: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/60 dark:text-sky-200',
    icon: Clock,
  },
  Confirmado: {
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-200',
    icon: CalendarCheck2,
  },
  'Em Atendimento': {
    classes: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-200',
    icon: PlayCircle,
  },
  Concluído: {
    classes: 'border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
    icon: CheckCircle2,
  },
  Cancelado: {
    classes: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200',
    icon: XCircle,
  },
  Faltou: {
    classes: 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    icon: UserX,
  },
};

export function StatusTag({
  status,
  compact = false,
}: {
  status: StatusAgendamento;
  compact?: boolean;
}) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.Agendado;
  const Icon = cfg.icon;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border font-medium',
        compact ? 'px-1.5 py-0.5 text-[11px]' : 'px-2 py-0.5 text-xs',
        cfg.classes,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function getCalendarBlockClasses(status: StatusAgendamento): string {
  switch (status) {
    case 'Agendado':
      return 'border-sky-200 bg-sky-50/90 text-sky-900 hover:bg-sky-100 dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-100 dark:hover:bg-sky-900/70';
    case 'Confirmado':
      return 'border-emerald-200 bg-emerald-50/90 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-100 dark:hover:bg-emerald-900/70';
    case 'Em Atendimento':
      return 'border-amber-200 bg-amber-50/90 text-amber-900 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-100 dark:hover:bg-amber-900/70';
    case 'Concluído':
      return 'border-slate-200 bg-slate-100/90 text-slate-700 hover:bg-slate-200/80 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800';
    case 'Cancelado':
      return 'border-rose-200 bg-rose-50/80 text-rose-800 line-through opacity-75 hover:opacity-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200';
    case 'Faltou':
      return 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300';
  }
}
