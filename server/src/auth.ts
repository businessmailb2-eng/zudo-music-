import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { JWT_SECRET, TOKEN_TTL_DAYS } from './config.js';
import { db } from './db.js';

export interface PublicUser {
  id: string;
  email: string | null;
  displayName: string;
  avatarSeed: string;
  isGuest: boolean;
  createdAt: number;
}

const b64url = (input: Buffer | string) =>
  Buffer.from(input).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromB64url = (input: string) => Buffer.from(input.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

export function signToken(userId: string): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(
    JSON.stringify({ sub: userId, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_DAYS * 86400 }),
  );
  const signature = b64url(createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest());
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;
  const expected = b64url(createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest());
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(fromB64url(payload).toString('utf8')) as { sub?: string; exp?: number };
    if (!claims.sub || !claims.exp || claims.exp * 1000 < Date.now()) return null;
    return claims.sub;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export function getUser(id: string) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as
    | { id: string; email: string | null; display_name: string; avatar_seed: string; is_guest: number; created_at: number }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    avatarSeed: row.avatar_seed,
    isGuest: Boolean(row.is_guest),
    createdAt: row.created_at,
  } satisfies PublicUser;
}

export function createUser(opts: { email?: string | null; password?: string | null; displayName?: string; isGuest?: boolean }): PublicUser {
  const id = randomUUID();
  const displayName = opts.displayName?.trim() || (opts.isGuest ? 'Listener' : opts.email?.split('@')[0] || 'Listener');
  db.prepare(
    'INSERT INTO users (id, email, password_hash, display_name, avatar_seed, is_guest, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(
    id,
    opts.email ?? null,
    opts.password ? hashPassword(opts.password) : null,
    displayName.slice(0, 40),
    randomBytes(4).toString('hex'),
    opts.isGuest ? 1 : 0,
    Date.now(),
  );
  return getUser(id)!;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith('Bearer ')) {
    const userId = verifyToken(header.slice(7));
    if (userId && getUser(userId)) req.userId = userId;
  }
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const userId = header?.startsWith('Bearer ') ? verifyToken(header.slice(7)) : null;
  if (!userId || !getUser(userId)) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.userId = userId;
  next();
}
