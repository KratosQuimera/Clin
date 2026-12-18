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
  ATENDIMENTO_ENFERMAGEM_OPCOES,
  SETORES_ENFERMAGEM,
  TURNOS_TRABALHO,
  type EnfermeiroDTO,
  type SetorEnfermagem,
  type TurnoTrabalho,
} from '../shared/clinic.ts';

interface EnfermeiroForm {
  id: number | null;
  version: number;
  nome: string;
  coren: string;
  setor: SetorEnfermagem;
  turno: TurnoTrabalho;
  atendimento: string;
  ativo: boolean;
}

const EMPTY_FORM: EnfermeiroForm = {
  id: null,
  version: 1,
  nome: '',
  coren: '',
  setor: 'Internação Adulto',
  turno: 'Manhã',
  atendimento: 'Triagem e Classificação de Risco',
  ativo: true,
};

export function EnfermeirosPage() {
  const { user, apiFetch } = useAuth();
  const canEdit = user?.perfil === 'Administrador';

  const [items, setItems] = useState<EnfermeiroDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [query, setQuery] = useState('');
  const [setorFilter, setSetorFilter] = useState<string>('ALL');
  const [turnoFilter, setTurnoFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<EnfermeiroForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState<{ message: string; current: EnfermeiroDTO } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EnfermeiroDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEnfermeiros = useCallback(async () => {
    setLoading(true);
    try {
      const setor = setorFilter === 'ALL' ? '' : setorFilter;
      const turno = turnoFilter === 'ALL' ? '' : turnoFilter;
      const res = await apiFetch<{ items: EnfermeiroDTO[]; total: number }>(
        `/api/enfermeiros?q=${encodeURIComponent(query)}&setor=${encodeURIComponent(setor)}&turno=${encodeURIComponent(turno)}&page=${page}&pageSize=${pageSize}`,
      );
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar enfermeiros.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, query, setorFilter, turnoFilter, page]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadEnfermeiros();
    }, 150);
    return () => window.clearTimeout(t);
  }, [loadEnfermeiros]);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setConflict(null);
    setSheetOpen(true);
  };

  const openEdit = (enf: EnfermeiroDTO) => {
    setForm({
      id: enf.id,
      version: enf.version,
      nome: enf.nome,
      coren: enf.coren,
      setor: enf.setor,
      turno: enf.turno,
      atendimento: enf.atendimento || 'Triagem e Classificação de Risco',
      ativo: enf.ativo,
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
        await apiFetch('/api/enfermeiros', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Enfermeiro cadastrado com sucesso.');
      } else {
        await apiFetch(`/api/enfermeiros/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Cadastro do enfermeiro atualizado.');
      }
      setSheetOpen(false);
      await loadEnfermeiros();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setConflict({
          message: err.message,
          current: err.currentRecord as EnfermeiroDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar enfermeiro.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/enfermeiros/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Enfermeiro excluído com sucesso.');
      setDeleteTarget(null);
      await loadEnfermeiros();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao excluir enfermeiro.');
    } finally {
      setDeleting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Equipe de enfermagem distribuída por setor assistencial e turno de trabalho.
        </p>
        {canEdit && (
          <Button type="button" onClick={openNew}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Enfermeiro</span>
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 lg:flex-row lg:items-center">
        <div className="relative flex-1">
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
            placeholder="Buscar por nome ou COREN..."
            className="pl-9"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:w-[420px]">
          <Select
            value={setorFilter}
            onValueChange={(v) => {
              setSetorFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por setor">
              <SelectValue placeholder="Todos os setores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os setores</SelectItem>
              {SETORES_ENFERMAGEM.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={turnoFilter}
            onValueChange={(v) => {
              setTurnoFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Filtrar por turno">
              <SelectValue placeholder="Todos os turnos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Todos os turnos</SelectItem>
              {TURNOS_TRABALHO.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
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
                <th className="px-4 py-3">COREN</th>
                <th className="px-4 py-3">Setor</th>
                <th className="px-4 py-3">Turno</th>
                <th className="px-4 py-3">Atendimento</th>
                <th className="px-4 py-3">Situação</th>
                {canEdit && <th className="px-4 py-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3.5" colSpan={canEdit ? 7 : 6}>
                      <div className="h-4 w-2/3 rounded bg-secondary" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="px-4 py-12 text-center text-sm text-muted-foreground">
                    Nenhum enfermeiro encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                items.map((enf) => (
                  <tr key={enf.id} className="transition-colors hover:bg-secondary/40">
                    <td className="px-4 py-3 font-medium text-foreground">{enf.nome}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {enf.coren}
                    </td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{enf.setor}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{enf.turno}</td>
                    <td className="px-4 py-3 text-sm text-foreground">{enf.atendimento}</td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={
                          enf.ativo
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-muted-foreground'
                        }
                      >
                        {enf.ativo ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(enf)}>
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteTarget(enf)}
                            aria-label={`Excluir ${enf.nome}`}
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
            {total} {total === 1 ? 'enfermeiro' : 'enfermeiros'} · Página {page} de {totalPages}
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
            <SheetTitle>{form.id === null ? 'Cadastrar Enfermeiro' : 'Editar Enfermeiro'}</SheetTitle>
            <SheetDescription>
              Informe o nome, registro COREN, setor e turno de atuação.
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
                      coren: c.coren,
                      setor: c.setor,
                      turno: c.turno,
                      atendimento: c.atendimento || 'Triagem e Classificação de Risco',
                      ativo: c.ativo,
                    });
                    setConflict(null);
                  }}
                />
              )}

              <div className="space-y-1.5">
                <Label htmlFor="enf-nome">Nome completo *</Label>
                <Input
                  id="enf-nome"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enf-coren">COREN *</Label>
                <Input
                  id="enf-coren"
                  className="font-mono tabular-nums"
                  value={form.coren}
                  onChange={(e) => setForm({ ...form, coren: e.target.value })}
                  placeholder="Ex.: COREN-SP 412980"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Setor *</Label>
                <Select
                  value={form.setor}
                  onValueChange={(v) => setForm({ ...form, setor: v as SetorEnfermagem })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SETORES_ENFERMAGEM.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Turno *</Label>
                <Select
                  value={form.turno}
                  onValueChange={(v) => setForm({ ...form, turno: v as TurnoTrabalho })}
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

              <div className="space-y-1.5">
                <Label htmlFor="enf-atendimento">Atendimento *</Label>
                <Input
                  id="enf-atendimento"
                  list="enf-atendimento-opcoes"
                  value={form.atendimento}
                  onChange={(e) => setForm({ ...form, atendimento: e.target.value })}
                  placeholder="Ex.: Triagem e Classificação de Risco"
                  required
                />
                <datalist id="enf-atendimento-opcoes">
                  {ATENDIMENTO_ENFERMAGEM_OPCOES.map((op) => (
                    <option key={op} value={op} />
                  ))}
                </datalist>
                <p className="text-[11px] text-muted-foreground">
                  Escolha uma opção sugerida ou informe a área/frente de atendimento de enfermagem.
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  id="enf-ativo"
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <Label htmlFor="enf-ativo" className="cursor-pointer">
                  Profissional ativo na escala
                </Label>
              </div>
            </SheetBody>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : form.id === null ? 'Salvar Enfermeiro' : 'Salvar Alterações'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Excluir enfermeiro"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir o cadastro de "${deleteTarget.nome}"?`
            : ''
        }
        confirmLabel="Excluir Enfermeiro"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
