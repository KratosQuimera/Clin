import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConflictAlert } from '../components/ConflictAlert.tsx';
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
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import {
  ATENDIMENTO_MEDICO_OPCOES,
  ESPECIALIDADES_MEDICAS,
  type EspecialidadeMedica,
  type MedicoDTO,
} from '../shared/clinic.ts';

interface MedicoForm {
  id: number | null;
  version: number;
  nome: string;
  crm: string;
  especialidade: EspecialidadeMedica;
  atendimento: string;
  ativo: boolean;
}

const EMPTY_FORM: MedicoForm = {
  id: null,
  version: 1,
  nome: '',
  crm: '',
  especialidade: 'Clínica Médica',
  atendimento: 'Ambulatório / Consultório',
  ativo: true,
};

export function MedicosPage({ focusId }: { focusId?: number }) {
  const { user, apiFetch } = useAuth();
  const canEdit = user?.perfil === 'Administrador';

  const [items, setItems] = useState<MedicoDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [query, setQuery] = useState('');
  const [espFilter, setEspFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<MedicoForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState<{ message: string; current: MedicoDTO } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<MedicoDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMedicos = useCallback(async () => {
    setLoading(true);
    try {
      const esp = espFilter === 'ALL' ? '' : espFilter;
      const res = await apiFetch<{ items: MedicoDTO[]; total: number }>(
        `/api/medicos?q=${encodeURIComponent(query)}&especialidade=${encodeURIComponent(esp)}&page=${page}&pageSize=${pageSize}`,
      );
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar médicos.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, query, espFilter, page]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadMedicos();
    }, 150);
    return () => window.clearTimeout(t);
  }, [loadMedicos]);

  useEffect(() => {
    if (focusId && items.length > 0 && canEdit) {
      const found = items.find((m) => m.id === focusId);
      if (found) {
        setForm({
          id: found.id,
          version: found.version,
          nome: found.nome,
          crm: found.crm,
          especialidade: found.especialidade,
          atendimento: found.atendimento || 'Ambulatório / Consultório',
          ativo: found.ativo,
        });
        setConflict(null);
        setSheetOpen(true);
      }
    }
  }, [focusId, items, canEdit]);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setConflict(null);
    setSheetOpen(true);
  };

  const openEdit = (m: MedicoDTO) => {
    setForm({
      id: m.id,
      version: m.version,
      nome: m.nome,
      crm: m.crm,
      especialidade: m.especialidade,
      atendimento: m.atendimento || 'Ambulatório / Consultório',
      ativo: m.ativo,
    });
    setConflict(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflict(null);
    setSaving(true);
    try {
      if (form.id === null) {
        await apiFetch('/api/medicos', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Médico cadastrado com sucesso.');
      } else {
        await apiFetch(`/api/medicos/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Cadastro do médico atualizado.');
      }
      setSheetOpen(false);
      await loadMedicos();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setConflict({
          message: err.message,
          current: err.currentRecord as MedicoDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar médico.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/medicos/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Médico excluído com sucesso.');
      setDeleteTarget(null);
      await loadMedicos();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao excluir médico.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Corpo clínico habilitado para atendimentos e vinculação direta à agenda por registro.
        </p>
        {canEdit && (
          <Button type="button" onClick={openNew}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Médico</span>
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Buscar por nome ou CRM..."
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-56">
          <Select
            value={espFilter}
            onValueChange={(v) => {
              setEspFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por especialidade">
              <SelectValue placeholder="Todas especialidades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todas especialidades</SelectItem>
              {ESPECIALIDADES_MEDICAS.map((esp) => (
                <SelectItem key={esp} value={esp}>
                  {esp}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">CRM</th>
                <th className="px-4 py-3">Especialidade</th>
                <th className="px-4 py-3">Atendimento</th>
                <th className="px-4 py-3">Situação</th>
                {canEdit && <th className="px-4 py-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3.5" colSpan={canEdit ? 6 : 5}>
                      <div className="h-4 w-2/3 rounded bg-secondary" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 6 : 5} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Nenhum médico encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                items.map((m) => (
                  <tr key={m.id} className="transition-colors hover:bg-secondary/40">
                    <td className="px-4 py-3 font-medium text-foreground">{m.nome}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {m.crm}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{m.especialidade}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{m.atendimento}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          m.ativo
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-muted-foreground'
                        }
                      >
                        {m.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(m)}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(m)}
                            aria-label={`Excluir ${m.nome}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {total} {total === 1 ? 'médico' : 'médicos'} · Página {page} de {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Anterior</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span>Próxima</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </div>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{form.id === null ? 'Cadastrar Médico' : 'Editar Médico'}</SheetTitle>
            <SheetDescription>
              Informe o nome profissional, registro no CRM e especialidade de atuação.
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
                      nome: c.nome,
                      crm: c.crm,
                      especialidade: c.especialidade,
                      atendimento: c.atendimento || 'Ambulatório / Consultório',
                      ativo: c.ativo,
                    });
                    setConflict(null);
                  }}
                />
              )}

              <div className="space-y-1.5">
                <Label htmlFor="med-nome">Nome completo *</Label>
                <Input
                  id="med-nome"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  placeholder="Ex.: Dr. Marcos Vinícius"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="med-crm">CRM *</Label>
                <Input
                  id="med-crm"
                  className="font-mono tabular-nums"
                  value={form.crm}
                  onChange={(e) => setForm({ ...form, crm: e.target.value })}
                  placeholder="Ex.: CRM-SP 142890"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Especialidade *</Label>
                <Select
                  value={form.especialidade}
                  onValueChange={(v) =>
                    setForm({ ...form, especialidade: v as EspecialidadeMedica })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ESPECIALIDADES_MEDICAS.map((esp) => (
                      <SelectItem key={esp} value={esp}>
                        {esp}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="med-atendimento">Atendimento *</Label>
                <Input
                  id="med-atendimento"
                  list="med-atendimento-opcoes"
                  value={form.atendimento}
                  onChange={(e) => setForm({ ...form, atendimento: e.target.value })}
                  placeholder="Ex.: Ambulatório / Consultório 01"
                  required
                />
                <datalist id="med-atendimento-opcoes">
                  {ATENDIMENTO_MEDICO_OPCOES.map((op) => (
                    <option key={op} value={op} />
                  ))}
                </datalist>
                <p className="text-[11px] text-muted-foreground">
                  Escolha uma opção sugerida ou informe o local/modalidade de atendimento médico.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  id="med-ativo"
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <Label htmlFor="med-ativo" className="cursor-pointer">
                  Cadastro ativo para novos agendamentos
                </Label>
              </div>
            </SheetBody>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : form.id === null ? 'Salvar Médico' : 'Salvar Alterações'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Excluir médico"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir o médico "${deleteTarget.nome}"? Médicos com consultas na agenda devem ser apenas inativados.`
            : ''
        }
        confirmLabel="Excluir Médico"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
