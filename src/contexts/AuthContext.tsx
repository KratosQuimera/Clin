import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { UsuarioDTO } from '../shared/clinic.ts';

export class ApiError extends Error {
  status: number;
  code: string;
  currentRecord?: unknown;

  constructor(status: number, code: string, message: string, currentRecord?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.currentRecord = currentRecord;
  }
}

export type ThemeMode = 'light' | 'dark';

interface AuthContextValue {
  token: string | null;
  user: UsuarioDTO | null;
  needsBootstrap: boolean;
  authReady: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  login: (nomeUsuario: string, senha: string) => Promise<void>;
  bootstrapAdmin: (payload: {
    nomeUsuario: string;
    nomeCompleto: string;
    senha: string;
    confirmarSenha: string;
  }) => Promise<void>;
  logout: () => void;
  apiFetch: <T = unknown>(url: string, init?: RequestInit) => Promise<T>;
  refreshAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const THEME_PREF_KEY = 'clinica_theme_pref';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Token mantido estritamente em memória React (nunca em localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UsuarioDTO | null>(null);
  const [needsBootstrap, setNeedsBootstrap] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_PREF_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_PREF_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status');
      if (res.ok) {
        const data = (await res.json()) as { needsBootstrap: boolean };
        setNeedsBootstrap(Boolean(data.needsBootstrap));
      }
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshAuthStatus();
  }, [refreshAuthStatus]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const login = useCallback(async (nomeUsuario: string, senha: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomeUsuario, senha }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiError(
        res.status,
        body.error || 'LOGIN_ERROR',
        body.message || 'Falha ao autenticar.',
      );
    }
    setToken(body.token);
    setUser(body.user);
    setNeedsBootstrap(false);
  }, []);

  const bootstrapAdmin = useCallback(
    async (payload: {
      nomeUsuario: string;
      nomeCompleto: string;
      senha: string;
      confirmarSenha: string;
    }) => {
      const res = await fetch('/api/auth/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new ApiError(
          res.status,
          body.error || 'BOOTSTRAP_ERROR',
          body.message || 'Não foi possível concluir a configuração inicial.',
        );
      }
      setToken(body.token);
      setUser(body.user);
      setNeedsBootstrap(false);
    },
    [],
  );

  const apiFetch = useCallback(
    async <T = unknown>(url: string, init: RequestInit = {}): Promise<T> => {
      const headers = new Headers(init.headers);
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, { ...init, headers });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        throw new ApiError(401, 'UNAUTHORIZED', 'Sua sessão expirou. Faça login novamente.');
      }
      if (res.status === 204) {
        return undefined as T;
      }
      const text = await res.text();
      let parsed: Record<string, unknown> = {};
      if (text) {
        try {
          parsed = JSON.parse(text) as Record<string, unknown>;
        } catch {
          parsed = { message: text };
        }
      }
      if (!res.ok) {
        throw new ApiError(
          res.status,
          String(parsed.error || 'API_ERROR'),
          String(parsed.message || 'Erro ao processar solicitação.'),
          parsed.currentRecord,
        );
      }
      return parsed as T;
    },
    [token],
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        needsBootstrap,
        authReady,
        theme,
        toggleTheme,
        login,
        bootstrapAdmin,
        logout,
        apiFetch,
        refreshAuthStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }
  return ctx;
}
