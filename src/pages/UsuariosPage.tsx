import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs.tsx';
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';
import {
  PERFIS_USUARIO,
  type AuditLogDTO,
  type PerfilUsuario,
  type UsuarioDTO,
} from '../shared/clinic.ts';

interface UsuarioForm {
  id: number | null;
  version: number;
  nomeUsuario: string;
  nomeCompleto: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  senha: string;
  confirmarSenha: string;
}

const EMPTY_FORM: UsuarioForm = {
  id: null,
  version: 1,
  nomeUsuario: '',
  nomeCompleto: '',
  perfil: 'Recepcionista',
  ativo: true,
  senha: '',
  confirmarSenha: '',
};

export function UsuariosPage() {
  const { user, apiFetch } = useAuth();
  const [tab, setTab] = useState<'usuarios' | 'auditoria'>('usuarios');

  // Usuários state
  const [users, setUsers] = useState<UsuarioDTO[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [usersPage, setUsersPage] = useState(1);
  const [query, setQuery] = useState('');
  const [perfilFilter, setPerfilFilter] = useState('ALL');
  const [loadingUsers, setLoadingUsers] = useState(true);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState<UsuarioForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState<{ message: string; current: UsuarioDTO } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UsuarioDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Auditoria LGPD state
  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(1);
  const [logQuery, setLogQuery] = useState('');
  const [logAction, setLogAction] = useState('ALL');
  const [loadingLogs, setLoadingLogs] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const perfil = perfilFilter === 'ALL' ? '' : perfilFilter;
      const res = await apiFetch<{ items: UsuarioDTO[]; total: number }>(
        `/api/usuarios?q=${encodeURIComponent(query)}&perfil=${encodeURIComponent(perfil)}&page=${usersPage}&pageSize=10`,
      );
      setUsers(res.items);
      setUsersTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar usuários.');
    } finally {
      setLoadingUsers(false);
    }
  }, [apiFetch, query, perfilFilter, usersPage]);

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const acao = logAction === 'ALL' ? '' : logAction;
      const res = await apiFetch<{ items: AuditLogDTO[]; total: number }>(
        `/api/auditoria?q=${encodeURIComponent(logQuery)}&acao=${encodeURIComponent(acao)}&page=${logsPage}&pageSize=15`,
      );
      setLogs(res.items);
      setLogsTotal(res.total);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao carregar auditoria LGPD.');
    } finally {
      setLoadingLogs(false);
    }
  }, [apiFetch, logQuery, logAction, logsPage]);

  useEffect(() => {
    if (tab === 'usuarios') {
      const t = window.setTimeout(() => void loadUsers(), 150);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => void loadLogs(), 150);
    return () => window.clearTimeout(t);
  }, [tab, loadUsers, loadLogs]);

  if (user?.perfil !== 'Administrador') {
    return (
      <div className="rounded-lg border border-border bg-card p-8 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-muted-foreground" />
        <h2 className="mt-3 text-base font-semibold">Acesso restrito a Administradores</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Seu perfil atual ({user?.perfil}) não tem permissão para gerenciar contas de acesso ou consultar logs de auditoria.
        </p>
      </div>
    );
  }

  const openNew = () => {
    setForm(EMPTY_FORM);
    setConflict(null);
    setSheetOpen(true);
  };

  const openEdit = (u: UsuarioDTO) => {
    setForm({
      id: u.id,
      version: u.version,
      nomeUsuario: u.nomeUsuario,
      nomeCompleto: u.nomeCompleto,
      perfil: u.perfil,
      ativo: u.ativo,
      senha: '',
      confirmarSenha: '',
    });
    setConflict(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflict(null);

    if (form.id === null && form.senha.length < 6) {
      toast.error('Informe uma senha com no mínimo 6 caracteres.');
      return;
    }
    if (form.senha && form.senha !== form.confirmarSenha) {
      toast.error('A confirmação da senha não confere.');
      return;
    }

    setSaving(true);
    try {
      if (form.id === null) {
        await apiFetch('/api/usuarios', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Usuário criado com senha criptografada.');
      } else {
        await apiFetch(`/api/usuarios/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Usuário atualizado com sucesso.');
      }
      setSheetOpen(false);
      await loadUsers();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && err.currentRecord) {
        setConflict({
          message: err.message,
          current: err.currentRecord as UsuarioDTO,
        });
      } else {
        toast.error(err instanceof ApiError ? err.message : 'Erro ao salvar usuário.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/usuarios/${deleteTarget.id}`, { method: 'DELETE' });
      toast.success('Usuário removido.');
      setDeleteTarget(null);
      await loadUsers();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Erro ao excluir usuário.');
    } finally {
      setDeleting(false);
    }
  };

  const usersPages = Math.max(1, Math.ceil(usersTotal / 10));
  const logsPages = Math.max(1, Math.ceil(logsTotal / 15));

  return (
    <div className="space-y-5">
      <Tabs value={tab} onValueChange={(v) => setTab(v as 'usuarios' | 'auditoria')}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="usuarios">Usuários e Perfis</TabsTrigger>
            <TabsTrigger value="auditoria">Auditoria LGPD</TabsTrigger>
          </TabsList>

          {tab === 'usuarios' && (
            <Button type="button" onClick={openNew}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Novo Usuário</span>
            </Button>
          )}
        </div>

        <TabsContent value="usuarios" className="space-y-4">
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
                  setUsersPage(1);
                }}
                placeholder="Buscar por nome ou login..."
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={perfilFilter}
                onValueChange={(v) => {
                  setPerfilFilter(v);
                  setUsersPage(1);
                }}
              >
                <SelectTrigger aria-label="Filtrar por perfil">
                  <SelectValue placeholder="Todos os perfis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todos os perfis</SelectItem>
                  {PERFIS_USUARIO.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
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
                    <th className="px-4 py-3">Nome Completo</th>
                    <th className="px-4 py-3">Login de Acesso</th>
                    <th className="px-4 py-3">Perfil</th>
                    <th className="px-4 py-3">Situação</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        Carregando usuários...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        Nenhum usuário encontrado.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="transition-colors hover:bg-secondary/40">
                        <td className="px-4 py-3 font-medium text-foreground">{u.nomeCompleto}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {u.nomeUsuario}
                        </td>
                        <td className="px-4 py-3 text-sm text-foreground">{u.perfil}</td>
                        <td className="px-4 py-3 text-xs">
                          <span
                            className={
                              u.ativo
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'font-medium text-muted-foreground'
                            }
                          >
                            {u.ativo ? 'Ativo' : 'Inativo'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(u)}>
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Editar</span>
                            </Button>
                            {u.id !== user?.id && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(u)}
                                aria-label={`Excluir ${u.nomeUsuario}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {usersTotal} registros · Página {usersPage} de {usersPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Anterior</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={usersPage >= usersPages}
                  onClick={() => setUsersPage((p) => Math.min(usersPages, p + 1))}
                >
                  <span>Próxima</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="auditoria" className="space-y-4">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={logQuery}
                onChange={(e) => {
                  setLogQuery(e.target.value);
                  setLogsPage(1);
                }}
                placeholder="Filtrar por usuário ou descrição..."
                className="pl-9"
              />
            </div>
            <div className="w-full sm:w-52">
              <Select
                value={logAction}
                onValueChange={(v) => {
                  setLogAction(v);
                  setLogsPage(1);
                }}
              >
                <SelectTrigger aria-label="Filtrar por ação">
                  <SelectValue placeholder="Todas as ações" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Todas as ações</SelectItem>
                  <SelectItem value="VIEW">Visualização (VIEW)</SelectItem>
                  <SelectItem value="CREATE">Criação (CREATE)</SelectItem>
                  <SelectItem value="UPDATE">Alteração (UPDATE)</SelectItem>
                  <SelectItem value="DELETE">Exclusão (DELETE)</SelectItem>
                  <SelectItem value="EXPORT">Exportação (EXPORT)</SelectItem>
                  <SelectItem value="LOGIN">Login (LOGIN)</SelectItem>
                  <SelectItem value="LOGIN_FAIL">Falha Login (LOGIN_FAIL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-secondary/50 text-xs font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Data / Hora</th>
                    <th className="px-4 py-3">Usuário</th>
                    <th className="px-4 py-3">Ação</th>
                    <th className="px-4 py-3">Entidade</th>
                    <th className="px-4 py-3">Detalhes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loadingLogs ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        Carregando trilha de auditoria...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-muted-foreground">
                        Nenhum evento registrado para este filtro.
                      </td>
                    </tr>
                  ) : (
                    logs.map((l) => (
                      <tr key={l.id} className="hover:bg-secondary/30">
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                          {new Date(l.criadoEm).toLocaleString('pt-BR')}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-foreground">
                          {l.usuarioLogin}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs font-medium text-primary">
                          {l.acao}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-muted-foreground">
                          {l.entidade}
                          {l.entidadeId ? ` #${l.entidadeId}` : ''}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-foreground">{l.detalhes}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {logsTotal} eventos · Página {logsPage} de {logsPages}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={logsPage <= 1}
                  onClick={() => setLogsPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Anterior</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={logsPage >= logsPages}
                  onClick={() => setLogsPage((p) => Math.min(logsPages, p + 1))}
                >
                  <span>Próxima</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{form.id === null ? 'Novo Usuário' : 'Editar Usuário'}</SheetTitle>
            <SheetDescription>
              Senhas são armazenadas com BCrypt no servidor e nunca são exibidas novamente.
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
                      nomeUsuario: c.nomeUsuario,
                      nomeCompleto: c.nomeCompleto,
                      perfil: c.perfil,
                      ativo: c.ativo,
                      senha: '',
                      confirmarSenha: '',
                    });
                    setConflict(null);
                  }}
                />
              )}

              <div className="space-y-1.5">
                <Label htmlFor="usu-nome">Nome completo *</Label>
                <Input
                  id="usu-nome"
                  value={form.nomeCompleto}
                  onChange={(e) => setForm({ ...form, nomeCompleto: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="usu-login">Login de acesso *</Label>
                <Input
                  id="usu-login"
                  value={form.nomeUsuario}
                  onChange={(e) => setForm({ ...form, nomeUsuario: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Perfil de acesso *</Label>
                <Select
                  value={form.perfil}
                  onValueChange={(v) => setForm({ ...form, perfil: v as PerfilUsuario })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERFIS_USUARIO.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="usu-senha">
                    {form.id === null ? 'Senha *' : 'Nova senha (opcional)'}
                  </Label>
                  <Input
                    id="usu-senha"
                    type="password"
                    value={form.senha}
                    onChange={(e) => setForm({ ...form, senha: e.target.value })}
                    placeholder={form.id === null ? 'Mínimo 6 caracteres' : 'Manter atual'}
                    required={form.id === null}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="usu-conf">Confirmar senha</Label>
                  <Input
                    id="usu-conf"
                    type="password"
                    value={form.confirmarSenha}
                    onChange={(e) => setForm({ ...form, confirmarSenha: e.target.value })}
                    required={form.id === null || form.senha.length > 0}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  id="usu-ativo"
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                  className="h-4 w-4 rounded border-input accent-primary"
                />
                <Label htmlFor="usu-ativo" className="cursor-pointer">
                  Conta ativa para login
                </Label>
              </div>
            </SheetBody>

            <SheetFooter>
              <Button type="button" variant="outline" onClick={() => setSheetOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : form.id === null ? 'Criar Usuário' : 'Salvar Alterações'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Excluir usuário"
        description={
          deleteTarget
            ? `Tem certeza que deseja excluir o usuário "${deleteTarget.nomeUsuario}"?`
            : ''
        }
        confirmLabel="Excluir Usuário"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
