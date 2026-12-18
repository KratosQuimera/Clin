import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { createClinicApp } from './server/app.ts';
import { verifyAuthToken } from './server/auth.ts';
import { openClinicDatabase } from './server/db.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const db = openClinicDatabase();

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

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws/agenda' });

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url || '/ws/agenda', `http://${req.headers.host || 'localhost'}`);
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

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Clínica Integrada ativo na porta ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar servidor:', err);
  process.exit(1);
});
