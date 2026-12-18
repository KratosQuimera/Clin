import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  FileBarChart2,
  HeartPulse,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Stethoscope,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useAgendaSync } from '../contexts/AgendaSyncContext.tsx';
import { cn } from '../lib/utils.ts';
import type { AgendamentoDTO, MedicoDTO, PacienteDTO } from '../shared/clinic.ts';
import { formatIsoDateBr } from '../shared/clinic.ts';
import { Button } from './ui/button.tsx';
import { Input } from './ui/input.tsx';

export type AppSection =
  | 'painel'
  | 'agenda'
  | 'atendimentos'
  | 'pacientes'
  | 'medicos'
  | 'enfermeiros'
  | 'relatorios'
  | 'usuarios';

interface NavItem {
  id: AppSection;
  label: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
  allowedRoles?: Array<'Administrador' | 'Medico' | 'Enfermeiro' | 'Recepcionista'>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'painel', label: 'Painel Inicial', icon: LayoutDashboard },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  {
    id: 'atendimentos',
    label: 'Atendimentos',
    icon: ClipboardPlus,
    allowedRoles: ['Administrador', 'Medico', 'Enfermeiro'],
  },
  { id: 'pacientes', label: 'Pacientes', icon: Users },
  { id: 'medicos', label: 'Médicos', icon: Stethoscope },
  { id: 'enfermeiros', label: 'Enfermeiros', icon: HeartPulse },
  { id: 'relatorios', label: 'Relatórios', icon: FileBarChart2 },
  { id: 'usuarios', label: 'Usuários e LGPD', icon: ShieldCheck, adminOnly: true },
];

interface GlobalSearchResult {
  pacientes: PacienteDTO[];
  medicos: MedicoDTO[];
  agendamentos: AgendamentoDTO[];
}

interface AppShellProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection, focusId?: number) => void;
  children: React.ReactNode;
}

export function AppShell({ activeSection, onNavigate, children }: AppShellProps) {
  const { user, logout, theme, toggleTheme, apiFetch } = useAuth();
  const { connected } = useAgendaSync();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<GlobalSearchResult | null>(null);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const visibleNav = NAV_ITEMS.filter((item) => {
    if (item.adminOnly && user?.perfil !== 'Administrador') return false;
    if (item.allowedRoles && (!user || !item.allowedRoles.includes(user.perfil))) return false;
    return true;
  });

  const currentItem = NAV_ITEMS.find((i) => i.id === activeSection) ?? NAV_ITEMS[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults(null);
      setSearchLoading(false);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await apiFetch<GlobalSearchResult>(
          `/api/busca?q=${encodeURIComponent(q)}`,
        );
        setSearchResults(res);
      } catch {
        setSearchResults(null);
      } finally {
        setSearchLoading(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchQuery, apiFetch]);

  const handleSelectNav = (id: AppSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const SidebarBody = ({ isMobile = false }: { isMobile?: boolean }) => (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Stethoscope className="h-4 w-4" aria-hidden="true" />
            </div>
            {(!collapsed || isMobile) && (
              <span className="font-display text-base font-bold tracking-tight whitespace-nowrap text-foreground">
                Clínica Integrada
              </span>
            )}
          </div>
          {!isMobile ? (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={collapsed ? 'Expandir menu lateral' : 'Recolher menu lateral'}
              title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Menu principal" className="space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                title={collapsed && !isMobile ? item.label : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                  active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                  collapsed && !isMobile && 'justify-center px-2',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {(!collapsed || isMobile) && (
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-border p-3">
        {(!collapsed || isMobile) && user && (
          <div className="mb-3 rounded-md bg-secondary/60 px-3 py-2.5">
            <p className="truncate text-sm font-medium text-foreground">{user.nomeCompleto}</p>
            <p className="truncate text-xs text-muted-foreground">
              {user.perfil} · {user.nomeUsuario}
            </p>
          </div>
        )}
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={logout}
          className={cn('w-full', collapsed && !isMobile && 'px-0')}
          title="Sair do sistema"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Sair</span>}
        </Button>
      </div>
    </div>
  );

  const hasResults =
    searchResults &&
    (searchResults.pacientes.length > 0 ||
      searchResults.medicos.length > 0 ||
      searchResults.agendamentos.length > 0);

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Menu lateral fixo no desktop */}
      <aside
        className={cn(
          'hidden md:flex md:flex-col md:shrink-0 border-r border-border bg-card transition-[width] duration-200',
          collapsed ? 'md:w-[70px]' : 'md:w-[252px]',
        )}
      >
        <SidebarBody />
      </aside>

      {/* Menu lateral móvel */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-xl">
            <SidebarBody isMobile />
          </aside>
        </div>
      )}

      {/* Área principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-2 text-muted-foreground hover:bg-secondary hover:text-foreground md:hidden"
              aria-label="Abrir menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-semibold text-foreground sm:text-lg">
                {currentItem.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Busca Global */}
            <div ref={searchBoxRef} className="relative w-44 sm:w-72 md:w-80">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Busca global..."
                aria-label="Busca global de pacientes, médicos e agenda"
                className="h-9 pl-9 pr-7 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults(null);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Limpar busca"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute right-0 top-11 z-40 w-[min(92vw,24rem)] rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-lg">
                  {searchLoading ? (
                    <p className="px-3 py-4 text-xs text-muted-foreground">Buscando registros...</p>
                  ) : !hasResults ? (
                    <p className="px-3 py-4 text-xs text-muted-foreground">
                      Nenhum resultado encontrado para "{searchQuery}".
                    </p>
                  ) : (
                    <div className="max-h-80 space-y-2 overflow-y-auto">
                      {searchResults.pacientes.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                            Pacientes
                          </p>
                          {searchResults.pacientes.map((p) => (
                            <button
                              key={`pac-${p.id}`}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                onNavigate('pacientes', p.id);
                              }}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-secondary cursor-pointer"
                            >
                              <span className="font-medium truncate">{p.nome}</span>
                              <span className="ml-2 shrink-0 font-mono tabular-nums text-muted-foreground">
                                {p.cpf}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.medicos.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                            Médicos
                          </p>
                          {searchResults.medicos.map((m) => (
                            <button
                              key={`med-${m.id}`}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                onNavigate('medicos', m.id);
                              }}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-secondary cursor-pointer"
                            >
                              <span className="font-medium truncate">{m.nome}</span>
                              <span className="ml-2 shrink-0 text-muted-foreground">
                                {m.especialidade}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {searchResults.agendamentos.length > 0 && (
                        <div>
                          <p className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                            Agendamentos
                          </p>
                          {searchResults.agendamentos.map((a) => (
                            <button
                              key={`age-${a.id}`}
                              type="button"
                              onClick={() => {
                                setSearchOpen(false);
                                onNavigate('agenda', a.id);
                              }}
                              className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-secondary cursor-pointer"
                            >
                              <span className="truncate font-medium">
                                {a.pacienteNome} · {a.medicoNome}
                              </span>
                              <span className="ml-2 shrink-0 font-mono tabular-nums text-muted-foreground">
                                {formatIsoDateBr(a.dataAgendamento)} {a.horario}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <span
              className="hidden lg:inline-flex items-center gap-1.5 text-xs text-muted-foreground whitespace-nowrap"
              title="Sincronização em tempo real da agenda"
            >
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  connected ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-500',
                )}
                aria-hidden="true"
              />
              <span>{connected ? 'Agenda em tempo real' : 'Reconectando'}</span>
            </span>

            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-9 w-9"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              title={theme === 'dark' ? 'Tema claro' : 'Tema escuro'}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
