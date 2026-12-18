import { useCallback, useState } from 'react';
import { Toaster } from 'sonner';
import { AppShell, type AppSection } from './components/AppShell.tsx';
import { AgendaSyncProvider } from './contexts/AgendaSyncContext.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { AgendaPage } from './pages/AgendaPage.tsx';
import { AtendimentosPage } from './pages/AtendimentosPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { EnfermeirosPage } from './pages/EnfermeirosPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { MedicosPage } from './pages/MedicosPage.tsx';
import { PacientesPage } from './pages/PacientesPage.tsx';
import { RelatoriosPage } from './pages/RelatoriosPage.tsx';
import { UsuariosPage } from './pages/UsuariosPage.tsx';

function ClinicWorkspace() {
  const { user, authReady, theme } = useAuth();
  const [section, setSection] = useState<AppSection>('painel');
  const [focusId, setFocusId] = useState<number | undefined>(undefined);

  const handleNavigate = useCallback((nextSection: AppSection, nextFocusId?: number) => {
    setSection(nextSection);
    setFocusId(nextFocusId);
  }, []);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Carregando sistema...
      </div>
    );
  }

  return (
    <>
      <Toaster richColors position="top-right" theme={theme} />
      {!user ? (
        <LoginPage />
      ) : (
        <AgendaSyncProvider>
          <AppShell activeSection={section} onNavigate={handleNavigate}>
            {section === 'painel' && <DashboardPage onNavigate={handleNavigate} />}
            {section === 'agenda' && <AgendaPage focusId={focusId} onNavigate={handleNavigate} />}
            {section === 'atendimentos' && (
              <AtendimentosPage focusId={focusId} onNavigate={handleNavigate} />
            )}
            {section === 'pacientes' && <PacientesPage focusId={focusId} />}
            {section === 'medicos' && <MedicosPage focusId={focusId} />}
            {section === 'enfermeiros' && <EnfermeirosPage />}
            {section === 'relatorios' && <RelatoriosPage />}
            {section === 'usuarios' && <UsuariosPage />}
          </AppShell>
        </AgendaSyncProvider>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ClinicWorkspace />
    </AuthProvider>
  );
}
