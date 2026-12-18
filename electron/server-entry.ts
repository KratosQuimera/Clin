import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { createClinicApp } from '../server/app.ts';
import { verifyAuthToken } from '../server/auth.ts';
import { openClinicDatabase } from '../server/db.ts';

export interface DesktopServerOptions {
  staticDir: string;
  dbPath: string;
  preferredPort?: number;
}

export interface DesktopServerHandle {
  port: number;
  url: string;
  close: () => Promise<void>;
}

function listenOnPort(server: http.Server, port: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const onError = (err: NodeJS.ErrnoException) => {
      server.removeListener('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.removeListener('error', onError);
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        resolve(addr.port);
      } else {
        resolve(port);
      }
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, '127.0.0.1');
  });
}

export async function startDesktopServer(
  options: DesktopServerOptions,
): Promise<DesktopServerHandle> {
  const db = openClinicDatabase(options.dbPath);
  const clients = new Set<WebSocket>();

  const broadcastAgenda = (event: {
    type: 'agenda:changed';
    action: 'created' | 'updated' | 'cancelled' | 'status_changed';
    appointmentId: number;
    actorName: string;
    timestamp: string;
  }) => {
    const payload = JSON.stringify(event);
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    }
  };

  const app = createClinicApp(db, { broadcastAgenda });
  app.use(express.static(options.staticDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(options.staticDir, 'index.html'));
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/agenda' });

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url || '/ws/agenda', `http://${req.headers.host || '127.0.0.1'}`);
      const token = url.searchParams.get('token') || '';
      const payload = verifyAuthToken(token);
      if (!payload) {
        ws.close(1008, 'Token inválido');
        return;
      }
      clients.add(ws);
      ws.send(JSON.stringify({ type: 'ws:connected', user: payload.nomeUsuario }));
      ws.on('close', () => {
        clients.delete(ws);
      });
    } catch {
      ws.close(1008, 'Conexão inválida');
    }
  });

  const preferred = options.preferredPort ?? 3000;
  let boundPort: number;
  try {
    boundPort = await listenOnPort(server, preferred);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EADDRINUSE' && preferred !== 0) {
      boundPort = await listenOnPort(server, 0);
    } else {
      db.close();
      throw err;
    }
  }

  return {
    port: boundPort,
    url: `http://127.0.0.1:${boundPort}`,
    close: async () => {
      for (const client of clients) {
        try {
          client.close();
        } catch {
          // ignore
        }
      }
      await new Promise<void>((resolve) => {
        wss.close(() => {
          server.close(() => {
            try {
              db.close();
            } catch {
              // ignore
            }
            resolve();
          });
        });
      });
    },
  };
}
