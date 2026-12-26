import { cached } from './db.js';
import { proxied } from './media.js';
import type { NormalizedTrack } from './types.js';

export const JIOSAAVN_PREFIX = 'jsvn:';

const API = (process.env.ZUDO_JIOSAAVN_API_BASE ?? 'https://saavn.dev/api').replace(/\/$/, '');

interface SaavnImage {
  quality?: string;
  url?: string;
}

interface SaavnDownload {
  quality?: string;
  url?: string;
}

interface SaavnArtist {
  id?: string;
  name?: string;
}

interface SaavnAlbum {
  id?: string;
  name?: string;
  url?: string;
}

interface SaavnSong {
  id?: string;
  name?: string;
  title?: string;
  primaryArtists?: string;
  primaryArtistsId?: string;
  artist?: string;
  artists?: SaavnArtist[];
  album?: SaavnAlbum | string;
  year?: string | number;
  duration?: number | string;
  playCount?: number | string;
  plays?: number | string;
  image?: SaavnImage[] | string;
  downloadUrl?: SaavnDownload[] | string;
  url?: string;
  permalink?: string;
  language?: string;
}

async function get<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, {
      signal: AbortSignal.timeout(10_000),
      headers: { accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function unpackList<T>(value: T[] | { [key: string]: T } | undefined): T[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return Object.values(value) as T[];
  return [];
}

function firstUrl(value: SaavnImage[] | SaavnDownload[] | string | undefined, preferred = ''): string {
  if (typeof value === 'string') return value;
  const list = unpackList(value);
  if (!list.length) return '';
  if (preferred) {
    const exact = list.find((item) => String(item.quality ?? '').toLowerCase().includes(preferred));
    if (exact?.url) return exact.url;
  }
  return list.at(-1)?.url ?? list[0]?.url ?? '';
}

function streamUrl(value: SaavnDownload[] | string | undefined): string {
  if (typeof value === 'string') return value;
  const list = unpackList(value);
  if (!list.length) return '';
  const preferred = list.find((item) => /320/.test(String(item.quality ?? ''))) ??
    list.find((item) => /160/.test(String(item.quality ?? '')));
  return preferred?.url ?? list.at(-1)?.url ?? list[0]?.url ?? '';
}

function normalizeSong(raw: SaavnSong): NormalizedTrack | null {
  if (!raw?.id) return null;
  const name = String(raw.name ?? raw.title ?? '').trim();
  if (!name) return null;

  const artistName = String(raw.primaryArtists ?? raw.artist ?? '').trim() ||
    unpackList(raw.artists).map((artist) => artist.name).filter(Boolean).join(', ') ||
    'Unknown artist';
  const artistIdValue = raw.primaryArtistsId ?? unpackList(raw.artists).map((artist) => artist.id).filter(Boolean).join(',') ?? '';
  const artwork = firstUrl(raw.image, '500x500') || firstUrl(raw.image);
  const fullStreamUrl = streamUrl(raw.downloadUrl);
  if (!fullStreamUrl) return null;

  const albumName = typeof raw.album === 'string' ? raw.album : raw.album?.name ?? '';
  const duration = Number(raw.duration ?? 0);
  const plays = Number(raw.playCount ?? raw.plays ?? 0);

  return {
    id: `${JIOSAAVN_PREFIX}${raw.id}`,
    title: name,
    artistId: `${JIOSAAVN_PREFIX}artist:${artistIdValue || artistName}`,
    artistName,
    artistHandle: artistName,
    artwork: artwork ? proxied(artwork) : '',
    duration: Number.isFinite(duration) ? duration : 0,
    genre: raw.language ? String(raw.language) : albumName,
    mood: 'Full song',
    plays: Number.isFinite(plays) ? plays : 0,
    releaseDate: raw.year ? String(raw.year) : null,
    permalink: raw.url ?? raw.permalink ?? null,
    streamUrl: `/api/stream/${encodeURIComponent(`${JIOSAAVN_PREFIX}${raw.id}`)}`,
  };
}

interface SearchResponse {
  success?: boolean;
  data?: {
    results?: SaavnSong[];
  } | SaavnSong[];
  results?: SaavnSong[];
}

interface SongResponse {
  success?: boolean;
  data?: SaavnSong | SaavnSong[];
  results?: SaavnSong[];
}

function songResults(body: SearchResponse | SongResponse | null): SaavnSong[] {
  if (!body) return [];
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.data)) return body.data;
  if (body.data && 'results' in body.data && Array.isArray(body.data.results)) return body.data.results;
  if (body.data && !Array.isArray(body.data) && 'id' in body.data) return [body.data];
  return [];
}

export async function searchJioSaavn(query: string, limit = 12): Promise<NormalizedTrack[]> {
  return cached(`jiosaavn:search:${query.toLowerCase()}:${limit}`, 10 * 60_000, async () => {
    const body = await get<SearchResponse>(
      `/search/songs?query=${encodeURIComponent(query)}&page=1&limit=${limit}`,
    );
    return songResults(body)
      .map(normalizeSong)
      .filter((track): track is NormalizedTrack => Boolean(track))
      .slice(0, limit);
  });
}

export async function fetchJioSaavnTrack(id: string): Promise<NormalizedTrack | null> {
  const songId = id.replace(JIOSAAVN_PREFIX, '');
  return cached(`jiosaavn:song:${songId}`, 30 * 60_000, async () => {
    let body = await get<SongResponse>(`/songs/${encodeURIComponent(songId)}`);
    if (!songResults(body).length) {
      body = await get<SongResponse>(`/songs?id=${encodeURIComponent(songId)}`);
    }
    const raw = songResults(body)[0];
    return raw ? normalizeSong(raw) : null;
  });
}

export async function resolveJioSaavnStream(trackId: string): Promise<string | null> {
  const track = await fetchJioSaavnTrack(trackId);
  return track?.streamUrl ?? null;
}
