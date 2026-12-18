import { useCallback, useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Filter } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';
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
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import {
  ESPECIALIDADES_MEDICAS,
  STATUS_AGENDAMENTO,
  formatIsoDateBr,
  getTodayIsoLocal,
  type AgendamentoDTO,
  type MedicoDTO,
  type PacienteDTO,
} from '../shared/clinic.ts';

interface ReportResponse {
  items: AgendamentoDTO[];
  resumo: {
    total: number;
    porStatus: Record<string, number>;
  };
}

function monthRangeDefault() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
  return {
    inicio: `${y}-${m}-01`,
    fim: `${y}-${m}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function RelatoriosPage() {
  const { apiFetch, token, user } = useAuth();
  const defaults = monthRangeDefault();

  const [dataInicio, setDataInicio] = useState(defaults.inicio);
  const [dataFim, setDataFim] = useState(defaults.fim);
  const [medicoId, setMedicoId] = useState('ALL');
  const [pacienteId, setPacienteId] = useState('ALL');
  const [especialidade, setEspecialidade] = useState('ALL');
  const [status, setStatus] = useState('ALL');

  const [medicos, setMedicos] = useState<MedicoDTO[]>([]);
  const [pacientes, setPacientes] = useState<PacienteDTO[]>([]);
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportingCsv, setExportingCsv] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const [mRes, pRes] = await Promise.all([
          apiFetch<{ items: MedicoDTO[] }>('/api/medicos?pageSize=100'),
          apiFetch<{ items: PacienteDTO[] }>('/api/pacientes?pageSize=100'),
        ]);
        setMedicos(mRes.items);
        setPacientes(pRes.items);
      } catch {
        // ignore catalog error
      }
    })();
  }, [apiFetch]);

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (dataInicio) params.set('dataInicio', dataInicio);
    if (dataFim) params.set('dataFim', dataFim);
    if (medicoId !== 'ALL') params.set('medicoId', medicoId);
    if (pacienteId !== 'ALL') params.set('pacienteId', pacienteId);
    if (especialidade !== 'ALL') params.set('especialidade', especialidade);
    if (status !== 'ALL') params.set('status', status);
    return params.toString();
  }, [dataInicio, dataFim, medicoId, pacienteId, especialidade, status]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildQueryString();
      const res = await apiFetch<ReportResponse>(`/api/relatorios/agendamentos?${qs}`);
      setReport(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao gerar relatório.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, buildQueryString]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    if (!token) return;
    setExportingCsv(true);
    try {
      const qs = buildQueryString();
      const res = await fetch(`/api/relatorios/agendamentos/csv?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('Falha ao baixar CSV.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-agendamentos-${getTodayIsoLocal()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Arquivo CSV exportado.');
    } catch {
      toast.error('Não foi possível exportar o arquivo CSV.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleExportPdf = async () => {
    const rows = report?.items ?? [];
    try {
      await apiFetch('/api/relatorios/agendamentos/audit-pdf', {
        method: 'POST',
        body: JSON.stringify({ total: rows.length }),
      });

      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      doc.setFontSize(15);
      doc.text('Clínica Integrada — Relatório de Agendamentos', 14, 16);

      doc.setFontSize(9);
      doc.setTextColor(90);
      const periodoTexto = `Período: ${dataInicio ? formatIsoDateBr(dataInicio) : 'Início'} a ${dataFim ? formatIsoDateBr(dataFim) : 'Atual'}`;
      doc.text(
        `${periodoTexto}  |  Emitido por: ${user?.nomeCompleto ?? ''}  |  Total: ${rows.length} registros`,
        14,
        22,
      );

      autoTable(doc, {
        startY: 27,
        head: [['Data', 'Hora', 'Período', 'Paciente', 'CPF', 'Médico', 'Especialidade', 'Status', 'Motivo']],
        body: rows.map((r) => [
          formatIsoDateBr(r.dataAgendamento),
          r.horario,
          r.periodo,
          r.pacienteNome,
          r.pacienteCpf,
          r.medicoNome,
          r.medicoEspecialidade,
          r.status,
          r.motivo || '-',
        ]),
        styles: { fontSize: 8, cellPadding: 2.2 },
        headStyles: { fillColor: [15, 118, 110], textColor: 255 },
        alternateRowStyles: { fillColor: [248, 250, 252] },
      });

      doc.save(`relatorio-agendamentos-${getTodayIsoLocal()}.pdf`);
      toast.success('Relatório PDF gerado com sucesso.');
    } catch {
      toast.error('Falha ao gerar PDF.');
    }
  };

  const rows = report?.items ?? [];
  const resumo = report?.resumo;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Relatório gerencial de agendamentos com filtros combinados e exportação auditada pela LGPD.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleExportCsv}
            disabled={exportingCsv || loading}
          >
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            <span>{exportingCsv ? 'Exportando...' : 'Exportar CSV'}</span>
          </Button>
          <Button type="button" onClick={handleExportPdf} disabled={loading}>
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Exportar PDF</span>
          </Button>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filtros do Relatório</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="rel-inicio">Data inicial</Label>
            <Input
              id="rel-inicio"
              type="date"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rel-fim">Data final</Label>
            <Input
              id="rel-fim"
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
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

          <div className="space-y-1.5">
            <Label>Médico</Label>
            <Select value={medicoId} onValueChange={setMedicoId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos os médicos</SelectItem>
                {medicos.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Especialidade</Label>
            <Select value={especialidade} onValueChange={setEspecialidade}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todas especialidades</SelectItem>
                {ESPECIALIDADES_MEDICAS.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>Paciente</Label>
            <Select value={pacienteId} onValueChange={setPacienteId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos os pacientes</SelectItem>
                {pacientes.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Resumo quantitativo */}
      {resumo && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4 lg:grid-cols-7">
          <div className="rounded-lg border border-border bg-card px-4 py-3">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
              {resumo.total}
            </p>
          </div>
          {STATUS_AGENDAMENTO.map((st) => (
            <div key={st} className="rounded-lg border border-border bg-card px-4 py-3">
              <p className="truncate text-xs text-muted-foreground">{st}</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-foreground">
                {resumo.porStatus[st] ?? 0}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tabela de pré-visualização */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="text-sm font-semibold text-foreground">
            Pré-visualização ({rows.length} registros)
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exportações registradas em auditoria LGPD</span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Data / Hora</th>
                <th className="px-4 py-3">Paciente</th>
                <th className="px-4 py-3">Médico</th>
                <th className="px-4 py-3">Especialidade</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    Carregando dados do relatório...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    Nenhum agendamento encontrado para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="hover:bg-secondary/30">
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums whitespace-nowrap">
                      {formatIsoDateBr(r.dataAgendamento)} · {r.horario} ({r.periodo})
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-foreground">{r.pacienteNome}</p>
                      <p className="font-mono text-xs tabular-nums text-muted-foreground">
                        {r.pacienteCpf}
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{r.medicoNome}</td>
                    <td className="px-4 py-2.5 text-xs text-muted-foreground">
                      {r.medicoEspecialidade}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag status={r.status} compact />
                    </td>
                    <td className="max-w-xs truncate px-4 py-2.5 text-xs text-muted-foreground">
                      {r.motivo || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
