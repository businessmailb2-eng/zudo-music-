import { cached } from './db.js';
import type { NormalizedTrack } from './types.js';

const API = 'https://api.openverse.org/v1/audio/';

/** Namespaced ids so the stream route can resolve Creative Commons audio. */
export const OPENVERSE_PREFIX = 'ov:';

interface OvAudio {
  id: string;
  title?: string;
  creator?: string | null;
  duration?: number | null;
  url?: string;
  thumbnail?: string | null;
  license?: string;
  license_version?: string;
  foreign_landing_url?: string | null;
}

const MIN_DURATION_MS = 90_000;

function toTrack(raw: OvAudio): NormalizedTrack | null {
  if (!raw?.id || !raw.url || !raw.title) return null;
  const duration = Math.round((raw.duration ?? 0) / 1000);
  if (duration < MIN_DURATION_MS / 1000) return null;
  const thumb = raw.thumbnail ?? '';
  const thumbHost = thumb ? new URL(thumb, 'https://api.openverse.org').hostname : '';
  return {
    id: `${OPENVERSE_PREFIX}${raw.id}`,
    title: raw.title,
    artistId: '',
    artistName: raw.creator?.trim() || 'Creative Commons artist',
    artistHandle: '',
    artwork: thumbHost === 'api.openverse.org' ? `/api/image?u=${encodeURIComponent(thumb)}` : '',
    duration,
    genre: raw.license ? `CC ${raw.license.toUpperCase()} ${raw.license_version ?? ''}`.trim() : 'CC',
    mood: 'Creative Commons',
    plays: 0,
    releaseDate: null,
    permalink: raw.foreign_landing_url ?? null,
    streamUrl: `/api/stream/${encodeURIComponent(`${OPENVERSE_PREFIX}${raw.id}`)}`,
  };
}

async function get<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(12_000),
      headers: { accept: 'application/json', 'user-agent': 'ZUDO-MUSIC/1.0 (+https://github.com/businessmailb2-eng/zudo-music-)' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Full-length Creative Commons audio aggregated by Openverse (no key required). */
export async function searchCcAudio(query: string, limit = 15, source = 'jamendo'): Promise<NormalizedTrack[]> {
  const key = `openverse:${source}:${query.toLowerCase()}:${limit}`;
  return cached(key, 60 * 60_000, async () => {
    const params = new URLSearchParams({ q: query, page_size: String(limit * 2), source, mature: 'false' });
    const body = await get<{ results?: OvAudio[] }>(`${API}?${params}`);
    return (body?.results ?? [])
      .map(toTrack)
      .filter((track): track is NormalizedTrack => Boolean(track))
      .slice(0, limit);
  });
}

export async function resolveCcAudio(trackId: string): Promise<string | null> {
  const id = trackId.replace(OPENVERSE_PREFIX, '');
  const body = await get<OvAudio>(`${API}${encodeURIComponent(id)}/`);
  return body?.url ?? null;
}
