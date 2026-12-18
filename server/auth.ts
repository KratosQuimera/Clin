import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import type { PerfilUsuario } from '../src/shared/clinic.ts';

export interface AuthTokenPayload {
  sub: number;
  nomeUsuario: string;
  nomeCompleto: string;
  perfil: PerfilUsuario;
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthTokenPayload;
}

let cachedFallbackSecret: string | null = null;

function getSigningSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (!cachedFallbackSecret) {
    cachedFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return cachedFallbackSecret;
}

function base64UrlEncode(data: Buffer | string): string {
  const buf = typeof data === 'string' ? Buffer.from(data, 'utf8') : data;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return Buffer.from(padded, 'base64');
}

export function signAuthToken(user: {
  id: number;
  nomeUsuario: string;
  nomeCompleto: string;
  perfil: PerfilUsuario;
}): string {
  const payload: AuthTokenPayload = {
    sub: user.id,
    nomeUsuario: user.nomeUsuario,
    nomeCompleto: user.nomeCompleto,
    perfil: user.perfil,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12, // 12 horas
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest();
  return `${data}.${base64UrlEncode(sig)}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, sigB64] = parts;
    const data = `${headerB64}.${payloadB64}`;
    const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(data).digest();
    const actualSig = base64UrlDecode(sigB64);
    if (expectedSig.length !== actualSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, actualSig)) return null;

    const decoded = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as AuthTokenPayload;
    if (!decoded || typeof decoded.sub !== 'number' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim() || null;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' });
    return;
  }
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão expirada ou inválida.' });
    return;
  }
  req.authUser = payload;
  next();
}

export function requireRoles(...roles: PerfilUsuario[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sessão não autenticada.' });
      return;
    }
    if (!roles.includes(req.authUser.perfil)) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'Acesso negado: seu perfil não possui permissão para esta operação.',
      });
      return;
    }
    next();
  };
}
