import { cached } from './db.js';
import type { NormalizedTrack } from './types.js';

const API = 'https://api.deezer.com';

/** Deezer ids are namespaced so the stream route can tell them apart from Audius ids. */
export const DEEZER_PREFIX = 'dz:';

interface DzTrack {
  id: number;
  title: string;
  duration: number;
  preview?: string;
  link?: string;
  rank?: number;
  artist?: { id: number; name: string };
  album?: { id: number; title: string; cover_xl?: string; cover_big?: string; cover_medium?: string };
}

function toTrack(raw: DzTrack): NormalizedTrack | null {
  if (!raw?.id || !raw.preview) return null;
  const cover = raw.album?.cover_xl ?? raw.album?.cover_big ?? raw.album?.cover_medium ?? '';
  return {
    id: `${DEEZER_PREFIX}${raw.id}`,
    title: raw.title,
    artistId: `${DEEZER_PREFIX}artist:${raw.artist?.id ?? 0}`,
    artistName: raw.artist?.name ?? 'Unknown artist',
    artistHandle: '',
    artwork: cover ? `/api/image?u=${encodeURIComponent(cover)}` : '',
    duration: 30,
    genre: '',
    mood: 'Preview',
    plays: raw.rank ?? 0,
    releaseDate: null,
    permalink: raw.link ?? null,
    streamUrl: `/api/stream/${encodeURIComponent(`${DEEZER_PREFIX}${raw.id}`)}`,
  };
}

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      signal: AbortSignal.timeout(8000),
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Deezer search is fuzzy; keep only results whose title or artist echoes the query. */
function matchesQuery(track: NormalizedTrack, query: string): boolean {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2);
  if (!tokens.length) return true;
  const haystack = `${track.title} ${track.artistName}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

/** Official 30-second previews from the public Deezer API — no key, no audio hosting on our side. */
export async function searchPreviews(query: string, limit = 12): Promise<NormalizedTrack[]> {
  return cached(`deezer:search:${query.toLowerCase()}:${limit}`, 10 * 60_000, async () => {
    const body = await get<{ data: DzTrack[] }>(`/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    return (body?.data ?? [])
      .map(toTrack)
      .filter((track): track is NormalizedTrack => Boolean(track))
      .filter((track) => matchesQuery(track, query));
  });
}

/** Resolve an artist by name, then pull their real top tracks — far cleaner than fuzzy search. */
export async function artistTopTracks(name: string, limit = 15): Promise<NormalizedTrack[]> {
  return cached(`deezer:artist-top:${name.toLowerCase()}:${limit}`, 30 * 60_000, async () => {
    const tokens = name
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((token) => token.length > 2);
    const found = await get<{ data: { id: number; name: string }[] }>(`/search/artist?q=${encodeURIComponent(name)}&limit=5`);
    // Deezer's artist search is fuzzy; only trust a result whose name actually echoes the query.
    const match = (found?.data ?? []).find((candidate) => {
      const artistName = (candidate.name ?? '').toLowerCase();
      return tokens.length === 0 || tokens.some((token) => artistName.includes(token));
    });
    const artistId = match?.id;
    if (!artistId) return [];
    const top = await get<{ data: DzTrack[] }>(`/artist/${artistId}/top?limit=${limit}`);
    return (top?.data ?? []).map(toTrack).filter((track): track is NormalizedTrack => Boolean(track));
  });
}

export async function previewStreamUrl(trackId: string): Promise<string | null> {
  const body = await get<DzTrack>(`/track/${encodeURIComponent(trackId.replace(DEEZER_PREFIX, ''))}`);
  return body?.preview ?? null;
}
