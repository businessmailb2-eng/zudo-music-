import { lookup } from 'node:dns/promises';
import { Router } from 'express';

export const imageRouter = Router();

const cache = new Map<string, { body: Buffer; type: string; at: number }>();
const MAX_ENTRIES = 240;
const TTL_MS = 1000 * 60 * 60 * 12;

const PRIVATE_PATTERNS = [
  /^10\./,
  /^127\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^0\./,
  /^::1$/,
  /^f[cd][0-9a-f]{2}:/i,
  /^fe80:/i,
];

const isPublic = (address: string) => !PRIVATE_PATTERNS.some((pattern) => pattern.test(address));

async function assertSafe(target: URL): Promise<boolean> {
  if (target.protocol !== 'https:') return false;
  if (target.port && target.port !== '443') return false;
  const allowlisted = /(^|\.)dzcdn\.net$/i.test(target.hostname);
  if (!allowlisted && !target.pathname.includes('/content/') && !target.pathname.startsWith('/v1/')) return false;
  const addresses = await lookup(target.hostname, { all: true }).catch(() => []);
  return addresses.length > 0 && addresses.every((entry) => isPublic(entry.address));
}

imageRouter.get('/', async (req, res) => {
  const raw = typeof req.query.u === 'string' ? req.query.u : '';
  if (!raw) return res.status(400).json({ error: 'Missing image url' });

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return res.status(400).json({ error: 'Invalid image url' });
  }
  if (!(await assertSafe(target))) return res.status(403).json({ error: 'Image host not allowed' });

  const hit = cache.get(raw);
  if (hit && Date.now() - hit.at < TTL_MS) {
    res.setHeader('Content-Type', hit.type);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.end(hit.body);
  }

  try {
    const upstream = await fetch(target, {
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; ZUDO-Music/1.0)', accept: 'image/*' },
    });
    if (!upstream.ok) return res.status(upstream.status === 404 ? 404 : 502).end();
    const type = upstream.headers.get('content-type') ?? 'image/jpeg';
    if (!type.startsWith('image/')) return res.status(415).end();
    const body = Buffer.from(await upstream.arrayBuffer());
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
    cache.set(raw, { body, type, at: Date.now() });
    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.end(body);
  } catch {
    return res.status(502).end();
  }
});
