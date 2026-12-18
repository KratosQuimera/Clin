import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConflictAlert } from '../components/ConflictAlert.tsx';
import { Button } from '../components/ui/button.tsx';
import { ConfirmDialog } from '../components/ui/confirm-dialog.tsx';
import { Input } from '../components/ui/input.tsx';
import { Label } from '../components/ui/label.tsx';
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
  formatCep,
  formatCpf,
  formatIsoDateBr,
  formatPhone,
  isValidCpf,
  isValidIsoDate,
  onlyDigits,
  type PacienteDTO,
} from '../shared/clinic.ts';

interface PacienteFormState {
  id: number | null;
  version: number;
  nome: string;
  nomeMae: string;
  nomePai: string;
  dataNascimento: string;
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
}

const EMPTY_FORM: PacienteFormState = {
  id: null,
  version: 1,
  nome: '',
  nomeMae: '',
  nomePai: '',
  dataNascimento: '',
  cpf: '',
  rg: '',
  telResidencial: '',
  telCelular: '',
  cep: '',
  rua: '',
  numero: '',
  complemento: '',
  bairro: '',
  cidade: '',
  uf: '',
};

function dtoToForm(p: PacienteDTO): PacienteFormState {
  return {
    id: p.id,
    version: p.version,
    nome: p.nome,
    nomeMae: p.nomeMae,
    nomePai: p.nomePai,
    dataNascimento: p.dataNascimento,
    cpf: formatCpf(p.cpf),
    rg: p.rg,
    telResidencial: p.telResidencial,
    telCelular: p.telCelular,
    cep: formatCep(p.cep),
    rua: p.rua,
    numero: p.numero,
    complemento: p.complemento,
    bairro: p.bairro,
    cidade: p.cidade,
    uf: p.uf,
  };
}

export function PacientesPage({ focusId }: { focusId?: number }) {
  const { apiFetch } = useAuth();

  const [items, setItems] = useState<PacienteDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<PacienteFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [conflict, setConflict] = useState<{ message: string; current: PacienteDTO } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<PacienteDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPacientes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ items: PacienteDTO[]; total: number }>(
        `/api/pacientes?q=${encodeURIComponent(query)}&page=${page}&pageSize=${pageSize}`,
      );
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar pacientes.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, query, page]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadPacientes();
    }, 150);
    return () => window.clearTimeout(t);
  }, [loadPacientes]);

  const openEditById = useCallback(
    async (id: number) => {
      try {
        // Registra VIEW na trilha LGPD no servidor
        const res = await apiFetch<{ item: PacienteDTO }>(`/api/pacientes/${id}`);
        setForm(dtoToForm(res.item));
        setConflict(null);
        setSheetOpen(true);
      } catch (err) {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao abrir ficha do paciente.');
      }
    },
    [apiFetch],
  );

  useEffect(() => {
    if (focusId) {
      void openEditById(focusId);
    }
  }, [focusId, openEditById]);

  const openNew = () => {
    setForm(EMPTY_FORM);
    setConflict(null);
    setSheetOpen(true);
  };

  const lookupCep = async (cepValue: string) => {
    const digits = onlyDigits(cepValue);
    if (digits.length !== 8) {
      toast.error('Informe os 8 dígitos do CEP para consultar.');
      return;
    }
    setCepLoading(true);
    try {
      const data = await apiFetch<{
        cep: string;
        rua: string;
        complemento: string;
        bairro: string;
        cidade: string;
        uf: string;
      }>(`/api/cep/${digits}`);
      setForm((prev) => ({
        ...prev,
        cep: data.cep || formatCep(digits),
        rua: data.rua || prev.rua,
        bairro: data.bairro || prev.bairro,
        cidade: data.cidade || prev.cidade,
        uf: data.uf || prev.uf,
        complemento: data.complemento || prev.complemento,
      }));
      toast.success('Endereço preenchido pelo CEP.');
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : 'Falha ao consultar CEP. Você pode preencher o endereço manualmente.',
      );
    } finally {
      setCepLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflict(null);

    if (form.nome.trim().length < 2) {
      toast.error('Informe o nome completo do paciente.');
      return;
    }
    if (form.nomeMae.trim().length < 2) {
      toast.error('Informe o nome da mãe.');
      return;
    }
    if (!isValidIsoDate(form.dataNascimento)) {
      toast.error('Informe uma data de nascimento válida.');
      return;
    }
    if (!isValidCpf(form.cpf)) {
      toast.error('CPF inválido. Verifique os 11 dígitos informados.');
      return;
    }

    setSaving(true);
    try {
      if (form.id === null) {
        await apiFetch('/api/pacientes', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Paciente cadastrado com sucesso.');
      } else {
        await apiFetch(`/api/pacientes/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Cadastro do paciente atualizado.');
      }
      setSheetOpen(false);
      await loadPacientes();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setConflict({
          message: err.message,
          current: err.currentRecord as PacienteDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar paciente.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/pacientes/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Paciente excluído com sucesso.');
      setDeleteTarget(null);
      await loadPacientes();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Não foi possível excluir paciente.');
    } finally {
      setDeleting(false);
    }
  };

  const cpfDigits = onlyDigits(form.cpf);
  const cpfFeedback =
    cpfDigits.length === 11
      ? isValidCpf(cpfDigits)
        ? 'valid'
        : 'invalid'
      : 'incomplete';

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Cadastro completo com validação de CPF, preenchimento via CEP e registro de auditoria LGPD.
          </p>
        </div>
        <Button type="button" onClick={openNew}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Novo Paciente</span>
        </Button>
      </div>

      {/* Barra de busca */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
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
            placeholder="Buscar por nome, CPF ou nome da mãe..."
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldAlert className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Acessos e edições registrados em auditoria LGPD</span>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Paciente</th>
                <th className="px-4 py-3">CPF</th>
                <th className="px-4 py-3">Nascimento</th>
                <th className="px-4 py-3">Telefone</th>
                <th className="px-4 py-3">Cidade / UF</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-4 py-3.5" colSpan={6}>
                      <div className="h-4 w-3/4 rounded bg-secondary" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <p className="text-sm font-medium text-foreground">
                      Nenhum paciente encontrado
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Ajuste os termos de busca ou cadastre um novo paciente.
                    </p>
                  </td>
                </tr>
              ) : (
                items.map((p) => (
                  <tr
                    key={p.id}
                    className="transition-colors hover:bg-secondary/40"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">Mãe: {p.nomeMae}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {p.cpf}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatIsoDateBr(p.dataNascimento)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                      {p.telCelular || p.telResidencial || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {p.cidade ? `${p.cidade}${p.uf ? ` / ${p.uf}` : ''}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditById(p.id)}
                          aria-label={`Editar ${p.nome}`}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Editar</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Excluir ${p.nome}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {total} {total === 1 ? 'registro' : 'registros'} · Página {page} de {totalPages}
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

      {/* Painel lateral de cadastro/edição */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>
              {form.id === null ? 'Cadastrar Paciente' : 'Editar Ficha do Paciente'}
            </SheetTitle>
            <SheetDescription>
              Preencha os dados pessoais, documentos e endereço completo.
            </SheetDescription>
          </SheetHeader>

          <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
            <SheetBody className="space-y-6">
              {conflict && (
                <ConflictAlert
                  message={conflict.message}
                  onReloadCurrent={() => {
                    setForm(dtoToForm(conflict.current));
                    setConflict(null);
                  }}
                />
              )}

              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Identificação e Filiação
                </h3>

                <div className="space-y-1.5">
                  <Label htmlFor="pac-nome">Nome completo *</Label>
                  <Input
                    id="pac-nome"
                    value={form.nome}
                    onChange={(e) => setForm({ ...form, nome: e.target.value })}
                    required
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-mae">Nome da mãe *</Label>
                    <Input
                      id="pac-mae"
                      value={form.nomeMae}
                      onChange={(e) => setForm({ ...form, nomeMae: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-pai">Nome do pai</Label>
                    <Input
                      id="pac-pai"
                      value={form.nomePai}
                      onChange={(e) => setForm({ ...form, nomePai: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-nasc">Nascimento *</Label>
                    <Input
                      id="pac-nasc"
                      type="date"
                      value={form.dataNascimento}
                      onChange={(e) => setForm({ ...form, dataNascimento: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-cpf">CPF *</Label>
                    <Input
                      id="pac-cpf"
                      className="font-mono tabular-nums"
                      value={form.cpf}
                      onChange={(e) => setForm({ ...form, cpf: formatCpf(e.target.value) })}
                      placeholder="000.000.000-00"
                      required
                    />
                    {cpfFeedback === 'invalid' && (
                      <p className="text-[11px] text-destructive">Dígitos do CPF inválidos</p>
                    )}
                    {cpfFeedback === 'valid' && (
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">CPF válido</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-rg">RG</Label>
                    <Input
                      id="pac-rg"
                      className="font-mono tabular-nums"
                      value={form.rg}
                      onChange={(e) => setForm({ ...form, rg: e.target.value })}
                      placeholder="00.000.000-0"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-cel">Celular</Label>
                    <Input
                      id="pac-cel"
                      className="font-mono tabular-nums"
                      value={form.telCelular}
                      onChange={(e) => setForm({ ...form, telCelular: formatPhone(e.target.value) })}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-tel">Telefone residencial</Label>
                    <Input
                      id="pac-tel"
                      className="font-mono tabular-nums"
                      value={form.telResidencial}
                      onChange={(e) =>
                        setForm({ ...form, telResidencial: formatPhone(e.target.value) })
                      }
                      placeholder="(11) 3333-4444"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-border pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Endereço Completo
                </h3>

                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1.5">
                    <Label htmlFor="pac-cep">CEP</Label>
                    <Input
                      id="pac-cep"
                      className="font-mono tabular-nums"
                      value={form.cep}
                      onChange={(e) => {
                        const formatted = formatCep(e.target.value);
                        setForm((prev) => ({ ...prev, cep: formatted }));
                        if (onlyDigits(formatted).length === 8) {
                          void lookupCep(formatted);
                        }
                      }}
                      placeholder="00000-000"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={cepLoading || onlyDigits(form.cep).length !== 8}
                    onClick={() => void lookupCep(form.cep)}
                  >
                    {cepLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <MapPin className="h-4 w-4" />
                    )}
                    <span>Buscar CEP</span>
                  </Button>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5 sm:col-span-3">
                    <Label htmlFor="pac-rua">Rua / Logradouro</Label>
                    <Input
                      id="pac-rua"
                      value={form.rua}
                      onChange={(e) => setForm({ ...form, rua: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-num">Número</Label>
                    <Input
                      id="pac-num"
                      value={form.numero}
                      onChange={(e) => setForm({ ...form, numero: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-comp">Complemento</Label>
                    <Input
                      id="pac-comp"
                      value={form.complemento}
                      onChange={(e) => setForm({ ...form, complemento: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-bairro">Bairro</Label>
                    <Input
                      id="pac-bairro"
                      value={form.bairro}
                      onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-4">
                  <div className="space-y-1.5 sm:col-span-3">
                    <Label htmlFor="pac-cidade">Cidade</Label>
                    <Input
                      id="pac-cidade"
                      value={form.cidade}
                      onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pac-uf">UF</Label>
                    <Input
                      id="pac-uf"
                      maxLength={2}
                      value={form.uf}
                      onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                      placeholder="SP"
                    />
                  </div>
                </div>
              </div>
            </SheetBody>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : form.id === null ? 'Salvar Paciente' : 'Salvar Alterações'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Excluir cadastro de paciente"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir o paciente "${deleteTarget.nome}"? Esta ação será registrada no log de auditoria LGPD.`
            : ''
        }
        confirmLabel="Excluir Paciente"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
