import { AUDIUS_APP_NAME } from './config.js';
import { cached } from './db.js';
import { proxied } from './media.js';
import type { NormalizedArtist, NormalizedTrack } from './types.js';

const DISCOVERY = 'https://api.audius.co';
let hostsCache: { hosts: string[]; at: number } = { hosts: [DISCOVERY], at: 0 };

async function hosts(): Promise<string[]> {
  if (Date.now() - hostsCache.at < 10 * 60_000 && hostsCache.hosts.length) return hostsCache.hosts;
  try {
    const res = await fetch(DISCOVERY, { signal: AbortSignal.timeout(6000) });
    const body = (await res.json()) as { data?: string[] };
    const list = (body.data ?? []).filter(Boolean);
    if (list.length) hostsCache = { hosts: list, at: Date.now() };
  } catch {
    hostsCache = { hosts: hostsCache.hosts, at: Date.now() - 9 * 60_000 };
  }
  return hostsCache.hosts;
}

interface AudiusImage {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
  '2000x'?: string;
}

export interface AudiusTrack {
  id: string;
  title: string;
  duration: number;
  genre: string;
  mood: string;
  play_count: number;
  release_date: string | null;
  permalink: string | null;
  artwork?: AudiusImage | null;
  user?: AudiusUser | null;
  is_streamable?: boolean;
  is_delete?: boolean;
  is_unlisted?: boolean;
}

export interface AudiusUser {
  id: string;
  name: string;
  handle: string;
  bio: string | null;
  follower_count: number;
  track_count: number;
  is_verified: boolean;
  location: string | null;
  profile_picture?: AudiusImage | null;
  cover_photo?: AudiusImage | null;
}

interface ApiOptions {
  timeoutMs?: number;
  attempts?: number;
}

async function apiGet<T>(
  pathname: string,
  params: Record<string, string | number | boolean | undefined> = {},
  { timeoutMs = 9000, attempts = 1 }: ApiOptions = {},
): Promise<T> {
  const search = new URLSearchParams({ app_name: AUDIUS_APP_NAME });
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const list = await hosts();
  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    for (const host of list) {
      try {
        const res = await fetch(`${host}${pathname}?${search}`, {
          signal: AbortSignal.timeout(timeoutMs),
          headers: { accept: 'application/json' },
        });
        if (!res.ok) {
          lastError = new Error(`Audius ${pathname} -> ${res.status}`);
          continue;
        }
        return (await res.json()) as T;
      } catch (error) {
        lastError = error;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Audius unreachable');
}

const pickImage = (image?: AudiusImage | null, size: keyof AudiusImage = '480x480') =>
  image?.[size] ?? image?.['1000x1000'] ?? image?.['150x150'] ?? image?.['2000x'] ?? '';

/** Artwork is served through our own proxy so flaky CDN hosts don't break the UI. */


export function normalizeTrack(raw: AudiusTrack): NormalizedTrack {
  return {
    id: raw.id,
    title: raw.title?.trim() || 'Untitled',
    artistId: raw.user?.id ?? '',
    artistName: raw.user?.name || raw.user?.handle || 'Unknown artist',
    artistHandle: raw.user?.handle ?? '',
    artwork: proxied(pickImage(raw.artwork)),
    duration: Math.round(raw.duration ?? 0),
    genre: raw.genre || '',
    mood: raw.mood || '',
    plays: raw.play_count ?? 0,
    releaseDate: raw.release_date ?? null,
    permalink: raw.permalink ?? null,
    streamUrl: `/api/stream/${raw.id}`,
  };
}

export function normalizeArtist(raw: AudiusUser): NormalizedArtist {
  return {
    id: raw.id,
    name: raw.name || raw.handle,
    handle: raw.handle,
    avatar: proxied(pickImage(raw.profile_picture, '1000x1000')),
    cover: proxied(pickImage(raw.cover_photo, '2000x')),
    bio: (raw.bio ?? '').slice(0, 900),
    followers: raw.follower_count ?? 0,
    trackCount: raw.track_count ?? 0,
    verified: Boolean(raw.is_verified),
    location: raw.location ?? null,
  };
}

const usable = (track: AudiusTrack) => Boolean(track?.id && track.is_streamable !== false && !track.is_delete && !track.is_unlisted);

export async function fetchTrending(genre?: string, limit = 30): Promise<NormalizedTrack[]> {
  const key = `audius:trending:${genre ?? 'all'}:${limit}`;
  return cached(key, 10 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusTrack[] }>('/v1/tracks/trending', {
      limit,
      with_users: true,
      ...(genre ? { genre } : {}),
    });
    return (body.data ?? []).filter(usable).map(normalizeTrack);
  });
}

export async function searchTracks(query: string, limit = 24): Promise<NormalizedTrack[]> {
  const key = `audius:search:tracks:${query.toLowerCase()}:${limit}`;
  return cached(key, 5 * 60_000, async () => {
    // Search is the slowest upstream endpoint; give it room and one retry.
    const body = await apiGet<{ data: AudiusTrack[] }>(
      '/v1/tracks/search',
      { query, limit, with_users: true },
      { timeoutMs: 15_000, attempts: 2 },
    );
    return (body.data ?? []).filter(usable).map(normalizeTrack);
  });
}

export async function searchArtists(query: string, limit = 12): Promise<NormalizedArtist[]> {
  const key = `audius:search:artists:${query.toLowerCase()}:${limit}`;
  return cached(key, 5 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusUser[] }>('/v1/users/search', { query, limit }, { timeoutMs: 15_000, attempts: 2 });
    return (body.data ?? []).filter((u) => u?.id && !u.handle?.includes('/')).map(normalizeArtist);
  });
}

export async function fetchTrack(id: string): Promise<NormalizedTrack | null> {
  const key = `audius:track:${id}`;
  return cached(key, 30 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusTrack }>(`/v1/tracks/${encodeURIComponent(id)}`, { with_users: true });
    if (!body.data || !usable(body.data)) return null;
    return normalizeTrack(body.data);
  });
}

export async function fetchArtist(id: string): Promise<NormalizedArtist | null> {
  const key = `audius:user:${id}`;
  return cached(key, 30 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusUser }>(`/v1/users/${encodeURIComponent(id)}`);
    return body.data ? normalizeArtist(body.data) : null;
  });
}

export async function fetchArtistTracks(id: string, limit = 25): Promise<NormalizedTrack[]> {
  const key = `audius:user-tracks:${id}:${limit}`;
  return cached(key, 10 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusTrack[] }>(`/v1/users/${encodeURIComponent(id)}/tracks`, {
      limit,
      sort: 'plays',
      with_users: true,
    });
    return (body.data ?? []).filter(usable).map(normalizeTrack);
  });
}

export async function fetchRelatedArtists(id: string): Promise<NormalizedArtist[]> {
  const key = `audius:related-users:${id}`;
  return cached(key, 30 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusUser[] }>(`/v1/users/${encodeURIComponent(id)}/related`);
    return (body.data ?? []).filter((u) => u?.id).slice(0, 10).map(normalizeArtist);
  }).catch(() => []);
}

export function streamEndpoint(id: string): string {
  return `${DISCOVERY}/v1/tracks/${encodeURIComponent(id)}/stream?app_name=${encodeURIComponent(AUDIUS_APP_NAME)}`;
}

export async function resolveStream(id: string): Promise<string | null> {
  const res = await fetch(streamEndpoint(id), { redirect: 'manual', signal: AbortSignal.timeout(9000) });
  const location = res.headers.get('location');
  if (location) return location;
  if (res.ok) return streamEndpoint(id);
  return null;
}

export async function fetchTrendingArtists(limit = 12): Promise<NormalizedArtist[]> {
  return cached(`audius:trending-artists:${limit}`, 20 * 60_000, async () => {
    const body = await apiGet<{ data: AudiusTrack[] }>('/v1/tracks/trending', { limit: 60, with_users: true });
    const seen = new Map<string, AudiusUser>();
    for (const track of body.data ?? []) {
      if (!usable(track) || !track.user?.id || seen.has(track.user.id)) continue;
      seen.set(track.user.id, track.user);
    }
    return [...seen.values()].slice(0, limit).map(normalizeArtist);
  });
}
