import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '../..');

export const PORT = Number(process.env.PORT ?? 4000);
export const DATA_DIR = process.env.ZUDO_DATA_DIR ?? (process.env.VERCEL ? '/tmp/zudo-data' : path.join(ROOT, 'data'));
export const WEB_DIST = process.env.ZUDO_WEB_DIST ?? path.join(ROOT, 'web', 'dist');

mkdirSync(DATA_DIR, { recursive: true });

function loadSecret(): string {
  if (process.env.ZUDO_JWT_SECRET) return process.env.ZUDO_JWT_SECRET;
  const file = path.join(DATA_DIR, 'jwt.secret');
  if (existsSync(file)) return readFileSync(file, 'utf8').trim();
  const secret = randomBytes(48).toString('hex');
  writeFileSync(file, secret, { mode: 0o600 });
  return secret;
}

export const JWT_SECRET = loadSecret();
export const AUDIUS_APP_NAME = process.env.ZUDO_AUDIUS_APP_NAME ?? 'ZUDO_MUSIC';
export const TOKEN_TTL_DAYS = 90;
export const IS_PROD = process.env.NODE_ENV === 'production';
