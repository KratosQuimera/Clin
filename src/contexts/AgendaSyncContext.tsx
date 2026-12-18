import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from './AuthContext.tsx';

export interface AgendaChangedEvent {
  type: 'agenda:changed';
  action: 'created' | 'updated' | 'cancelled' | 'status_changed';
  appointmentId: number;
  actorName: string;
  timestamp: string;
}

type Listener = (event: AgendaChangedEvent) => void;

interface AgendaSyncContextValue {
  connected: boolean;
  lastUpdateVersion: number;
  subscribe: (fn: Listener) => () => void;
}

const AgendaSyncContext = createContext<AgendaSyncContextValue>({
  connected: false,
  lastUpdateVersion: 0,
  subscribe: () => () => undefined,
});

export function AgendaSyncProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [lastUpdateVersion, setLastUpdateVersion] = useState(0);
  const listenersRef = useRef<Set<Listener>>(new Set());

  const subscribe = useCallback((fn: Listener) => {
    listenersRef.current.add(fn);
    return () => {
      listenersRef.current.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (!token || !user) {
      setConnected(false);
      return;
    }

    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let closedByCleanup = false;

    const connect = () => {
      if (closedByCleanup) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws/agenda?token=${encodeURIComponent(token)}`;
      ws = new WebSocket(url);

      ws.onopen = () => {
        setConnected(true);
      };

      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(String(msg.data)) as AgendaChangedEvent | { type: string };
          if (data.type === 'agenda:changed') {
            const evt = data as AgendaChangedEvent;
            setLastUpdateVersion((v) => v + 1);
            for (const listener of listenersRef.current) {
              listener(evt);
            }
            if (evt.actorName && evt.actorName !== user.nomeCompleto) {
              const verb =
                evt.action === 'created'
                  ? 'criou um agendamento'
                  : evt.action === 'cancelled'
                    ? 'cancelou um agendamento'
                    : 'atualizou um agendamento';
              toast.info(`Agenda sincronizada: ${evt.actorName} ${verb}.`);
            }
          }
        } catch {
          // ignore malformed payload
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closedByCleanup = true;
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
      }
      ws?.close();
      setConnected(false);
    };
  }, [token, user]);

  return (
    <AgendaSyncContext.Provider value={{ connected, lastUpdateVersion, subscribe }}>
      {children}
    </AgendaSyncContext.Provider>
  );
}

export function useAgendaSync(): AgendaSyncContextValue {
  return useContext(AgendaSyncContext);
}
