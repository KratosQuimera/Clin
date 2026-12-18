import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './ui/button.tsx';

interface ConflictAlertProps {
  message: string;
  onReloadCurrent: () => void;
}

export function ConflictAlert({ message, onReloadCurrent }: ConflictAlertProps) {
  return (
    <div
      role="alert"
      className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
        <div className="flex-1 space-y-2">
          <p className="font-medium">Conflito de edição simultânea</p>
          <p className="text-xs leading-relaxed opacity-90">{message}</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onReloadCurrent}
            className="h-8 bg-card"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Recarregar dados atuais</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
