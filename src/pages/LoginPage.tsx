import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Moon, ShieldCheck, Stethoscope, Sun, User } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button.tsx';
import { Input } from '../components/ui/input.tsx';
import { Label } from '../components/ui/label.tsx';
import { ApiError, useAuth } from '../contexts/AuthContext.tsx';

export function LoginPage() {
  const { needsBootstrap, login, bootstrapAdmin, theme, toggleTheme } = useAuth();

  const [nomeUsuario, setNomeUsuario] = useState('');
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      if (needsBootstrap) {
        await bootstrapAdmin({ nomeUsuario, nomeCompleto, senha, confirmarSenha });
        toast.success('Administrador inicial configurado com sucesso.');
      } else {
        await login(nomeUsuario, senha);
        toast.success('Sessão iniciada com segurança.');
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Não foi possível concluir a autenticação.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="flex items-center justify-between border-b border-border bg-card px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            Clínica Integrada
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Tema claro</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Tema escuro</span>
            </>
          )}
        </Button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-card shadow-sm md:grid-cols-12">
          <div className="flex flex-col justify-between border-b border-border bg-secondary/40 p-8 md:col-span-5 md:border-b-0 md:border-r">
            <div className="space-y-4">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Gestão Assistencial e Agendamento Clínico
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Plataforma centralizada para recepção, corpo clínico e administração com controle de acesso por perfil, agenda sincronizada em tempo real e conformidade LGPD.
              </p>
            </div>

            <div className="mt-8 space-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Perfis de acesso disponíveis</p>
              <p>Administrador · Médico · Recepcionista</p>
            </div>
          </div>

          <div className="p-8 md:col-span-7">
            <div className="mb-6 space-y-1.5">
              <h2 className="text-xl font-semibold text-foreground">
                {needsBootstrap ? 'Primeiro Acesso — Criar Administrador' : 'Acessar o Sistema'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {needsBootstrap
                  ? 'Defina a conta principal de administração para começar a gerenciar a clínica e cadastrar os demais usuários.'
                  : 'Informe suas credenciais corporativas para abrir sua sessão.'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {needsBootstrap && (
                <div className="space-y-1.5">
                  <Label htmlFor="nomeCompleto">Nome completo</Label>
                  <Input
                    id="nomeCompleto"
                    value={nomeCompleto}
                    onChange={(e) => setNomeCompleto(e.target.value)}
                    placeholder="Ex.: Dra. Helena Martins"
                    required
                    autoComplete="name"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="nomeUsuario">Usuário de acesso</Label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="nomeUsuario"
                    className="pl-9"
                    value={nomeUsuario}
                    onChange={(e) => setNomeUsuario(e.target.value)}
                    placeholder={needsBootstrap ? 'Ex.: admin' : 'Digite seu usuário'}
                    required
                    autoComplete="username"
                    autoFocus
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="senha">Senha</Label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="senha"
                    type={showPass ? 'text' : 'password'}
                    className="pl-9 pr-10"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder={needsBootstrap ? 'Mínimo de 6 caracteres' : 'Digite sua senha'}
                    required
                    autoComplete={needsBootstrap ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {needsBootstrap && (
                <div className="space-y-1.5">
                  <Label htmlFor="confirmarSenha">Confirmar senha</Label>
                  <Input
                    id="confirmarSenha"
                    type={showPass ? 'text' : 'password'}
                    value={confirmarSenha}
                    onChange={(e) => setConfirmarSenha(e.target.value)}
                    placeholder="Repita a senha"
                    required
                    autoComplete="new-password"
                  />
                </div>
              )}

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading
                  ? 'Validando...'
                  : needsBootstrap
                    ? 'Criar Administrador e Entrar'
                    : 'Entrar no Sistema'}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
