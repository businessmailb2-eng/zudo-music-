import { db, cached, getArtistRow, getTrackRow, rowToTrack, upsertArtist, upsertTracks } from './db.js';
import {
  fetchArtist,
  fetchArtistTracks,
  fetchRelatedArtists,
  fetchTrack,
  fetchTrending,
  fetchTrendingArtists,
  searchArtists,
} from './audius.js';
import { searchPreviews } from './deezer.js';
import { buildIndia, indiaRail, tracksForQueries } from './india.js';
import { JIOSAAVN_PREFIX, fetchJioSaavnTrack, searchJioSaavn } from './jiosaavn.js';
import type { Mix, NormalizedArtist, NormalizedTrack, Section } from './types.js';

export const MIXES: Omit<Mix, 'artwork'>[] = [
  { id: 'neon-nocturne', title: 'Neon Nocturne', subtitle: 'After-hours electronics', genre: 'Electronic', accent: '#a855f7' },
  { id: 'velvet-frequencies', title: 'Velvet Frequencies', subtitle: 'Slow-burn soul & R&B', genre: 'R&B/Soul', accent: '#e879f9' },
  { id: 'midnight-lofi', title: 'Midnight Lo-Fi', subtitle: 'Study, drift, repeat', genre: 'Lo-Fi', accent: '#8b5cf6' },
  { id: 'chrome-house', title: 'Chrome House', subtitle: 'Glossy four-on-the-floor', genre: 'House', accent: '#c084fc' },
  { id: 'machina', title: 'Machina', subtitle: 'Industrial-grade techno', genre: 'Techno', accent: '#7c3aed' },
  { id: 'zero-gravity', title: 'Zero Gravity', subtitle: 'Ambient weightlessness', genre: 'Ambient', accent: '#94a3b8' },
  { id: 'streetlight', title: 'Streetlight', subtitle: 'Late-night rap rotation', genre: 'Hip-Hop/Rap', accent: '#d946ef' },
  { id: 'prism-pop', title: 'Prism Pop', subtitle: 'Hooks that refract light', genre: 'Pop', accent: '#f0abfc' },
  { id: 'deep-signal', title: 'Deep Signal', subtitle: 'Downtempo frequencies', genre: 'Downtempo', accent: '#a78bfa' },
  { id: 'mumbai-monsoon', title: 'Mumbai Monsoon', subtitle: 'Filmi rain and bass', genre: 'Bollywood', accent: '#f472b6', queries: ['bollywood', 'hindi song', 'filmi'] },
  { id: 'punjab-bass', title: 'Punjab Bass', subtitle: 'Bhangra drums, heavy low-end', genre: 'Punjabi', accent: '#fbbf24', queries: ['punjabi', 'bhangra', 'punjabi songs'] },
  { id: 'chennai-chrome', title: 'Chennai Chrome', subtitle: 'Tamil and Telugu heat', genre: 'Tamil', accent: '#22d3ee', queries: ['tamil', 'telugu', 'malayalam'] },
];

function artistFromTrack(track: NormalizedTrack): NormalizedArtist {
  return {
    id: track.artistId,
    name: track.artistName,
    handle: track.artistHandle,
    avatar: '',
    cover: '',
    bio: '',
    followers: 0,
    trackCount: 0,
    verified: false,
    location: null,
  };
}

export function rememberTracks(tracks: NormalizedTrack[]): NormalizedTrack[] {
  const unique = new Map<string, NormalizedTrack>();
  for (const track of tracks) if (track?.id) unique.set(track.id, track);
  const list = [...unique.values()];
  upsertTracks(list);
  for (const track of list) {
    if (track.artistId && !getArtistRow(track.artistId)) upsertArtist(artistFromTrack(track));
  }
  return list;
}

export async function ensureTrack(id: string): Promise<NormalizedTrack | null> {
  const row = getTrackRow(id);
  if (row) return rowToTrack(row);
  if (id.startsWith(JIOSAAVN_PREFIX)) {
    const track = await fetchJioSaavnTrack(id);
    if (!track) return null;
    rememberTracks([track]);
    return track;
  }
  const track = await fetchTrack(id);
  if (!track) return null;
  rememberTracks([track]);
  return track;
}

export async function ensureTracks(ids: string[]): Promise<NormalizedTrack[]> {
  const found = new Map<string, NormalizedTrack>();
  const missing: string[] = [];
  for (const id of ids) {
    const row = getTrackRow(id);
    if (row) found.set(id, rowToTrack(row));
    else if (id.startsWith(JIOSAAVN_PREFIX)) {
      const track = await fetchJioSaavnTrack(id);
      if (track) found.set(id, track);
    }
    else missing.push(id);
  }
  const resolved = await Promise.allSettled(missing.slice(0, 30).map((id) => fetchTrack(id)));
  for (const result of resolved) {
    if (result.status === 'fulfilled' && result.value) found.set(result.value.id, result.value);
  }
  rememberTracks([...found.values()]);
  return ids.map((id) => found.get(id)).filter((t): t is NormalizedTrack => Boolean(t));
}

export async function getMixes(): Promise<Mix[]> {
  return cached('zudo:mixes', 20 * 60_000, async () => {
    const results = await Promise.allSettled(
      MIXES.map((mix) => (mix.queries ? tracksForQueries(mix.queries, 6) : fetchTrending(mix.genre, 6))),
    );
    return MIXES.map((mix, index) => {
      const result = results[index];
      const tracks = result.status === 'fulfilled' ? result.value : [];
      return { ...mix, artwork: tracks[0]?.artwork ?? '' };
    });
  });
}

export interface HomePayload {
  hero: NormalizedTrack | null;
  greeting: string;
  sections: Section[];
}

export function hasListeningSignals(userId: string): boolean {
  const row = db
    .prepare(`
      SELECT (SELECT COUNT(*) FROM likes WHERE user_id = ?) +
             (SELECT COUNT(*) FROM plays WHERE user_id = ?) +
             (SELECT COUNT(*) FROM follows WHERE user_id = ?) AS n
    `)
    .get(userId, userId, userId) as { n: number };
  return row.n > 0;
}

export async function buildHome(userId?: string): Promise<HomePayload> {
  const trendingRequest = fetchTrending(undefined, 24).catch(async (error) => {
    console.warn('[catalog] Audius trending unavailable; trying JioSaavn', error);
    return searchJioSaavn('hindi songs', 24);
  });
  const personalRequest = userId && hasListeningSignals(userId)
    ? getRecommendations(userId, 12, { excludeRecent: false })
    : Promise.resolve([]);
  const [trendingResult, mixesResult, artistsResult, personalResult, indiaResult] = await Promise.allSettled([
    trendingRequest,
    getMixes(),
    fetchTrendingArtists(10),
    personalRequest,
    indiaRail(14),
  ]);
  const trending = trendingResult.status === 'fulfilled' ? trendingResult.value : [];
  if (trendingResult.status === 'rejected') console.warn('[catalog] No trending catalog is available', trendingResult.reason);
  const mixes = mixesResult.status === 'fulfilled' ? mixesResult.value : [];
  if (mixesResult.status === 'rejected') console.warn('[catalog] Mix catalog unavailable', mixesResult.reason);
  const artists = artistsResult.status === 'fulfilled' ? artistsResult.value : [];
  if (artistsResult.status === 'rejected') console.warn('[catalog] Trending artists unavailable', artistsResult.reason);
  const personal = personalResult.status === 'fulfilled' ? personalResult.value : [];
  if (personalResult.status === 'rejected') console.warn('[catalog] Personal recommendations unavailable', personalResult.reason);
  const india = indiaResult.status === 'fulfilled' ? indiaResult.value : [];
  if (indiaResult.status === 'rejected') console.warn('[catalog] India rail unavailable', indiaResult.reason);
  rememberTracks(trending);
  rememberTracks(india);

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Still up?' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const sections: Section[] = [];
  if (india.length) {
    sections.push({
      id: 'india',
      title: 'Made in India',
      subtitle: 'Bollywood, Punjabi and Hindi indie on the network',
      kind: 'tracks',
      items: india,
    });
  }
  if (personal.length) {
    sections.push({
      id: 'for-you',
      title: 'Refracted for you',
      subtitle: 'Built from what you play and love',
      kind: 'tracks',
      items: personal,
    });
  }
  if (trending.length) sections.push({ id: 'trending', title: 'Trending on ZUDO', subtitle: 'What the world is playing right now', kind: 'tracks', items: trending });
  if (mixes.length) sections.push({ id: 'mixes', title: 'Prism mixes', subtitle: 'Hand-cut worlds, zero filler', kind: 'mixes', items: mixes });
  if (artists.length) sections.push({ id: 'artists', title: 'Artists to watch', subtitle: 'Rising names on the network', kind: 'artists', items: artists });

  return { hero: india[0] ?? trending[0] ?? null, greeting, sections };
}

export async function getGenreMix(genre: string): Promise<{ mix: Mix | null; tracks: NormalizedTrack[] }> {
  const mix =
    MIXES.find((m) => m.id.toLowerCase() === genre.toLowerCase()) ??
    MIXES.find((m) => m.genre.toLowerCase() === genre.toLowerCase()) ??
    null;
  const tracks = mix?.queries ? await tracksForQueries(mix.queries, 40) : await fetchTrending(genre, 40);
  rememberTracks(tracks);
  return {
    mix: mix ? { ...mix, artwork: tracks[0]?.artwork ?? '' } : { id: genre.toLowerCase(), title: genre, subtitle: 'Genre radio', genre, accent: '#a855f7', artwork: tracks[0]?.artwork ?? '' },
    tracks,
  };
}

export async function getArtistProfile(id: string): Promise<{ artist: NormalizedArtist | null; tracks: NormalizedTrack[]; related: NormalizedArtist[] }> {
  const [artist, tracks, related] = await Promise.all([
    fetchArtist(id).catch(() => null),
    fetchArtistTracks(id, 30).catch(() => []),
    fetchRelatedArtists(id).catch(() => []),
  ]);
  if (artist) upsertArtist(artist);
  rememberTracks(tracks);
  return { artist, tracks, related };
}

export async function getIndia() {
  const payload = await buildIndia();
  rememberTracks(payload.sections.flatMap((section) => section.items as NormalizedTrack[]));
  return payload;
}

export async function search(query: string) {
  const [tracks, artists, previews, jiosaavn] = await Promise.all([
    (await import('./audius.js')).searchTracks(query, 30).catch(() => []),
    searchArtists(query, 8).catch(() => []),
    searchPreviews(query, 12).catch(() => []),
    searchJioSaavn(query, 12).catch(() => []),
  ]);
  const seen = new Set(tracks.map((track) => track.id));
  const seenAll = new Set([...tracks, ...previews].map((track) => track.id));
  const fullSongs = jiosaavn.filter((track) => !seenAll.has(track.id));
  const merged = [...fullSongs, ...previews.filter((track) => !seen.has(track.id)), ...tracks];
  rememberTracks(merged);
  return { tracks: merged, artists };
}

interface Signal {
  genreWeights: Map<string, number>;
  artistWeights: Map<string, number>;
  liked: Set<string>;
  recent: Set<string>;
}

function collectSignals(userId: string): Signal {
  const genreWeights = new Map<string, number>();
  const artistWeights = new Map<string, number>();
  const liked = new Set<string>();
  const recent = new Set<string>();
  const bump = (map: Map<string, number>, key: string, amount: number) => {
    if (!key) return;
    map.set(key, (map.get(key) ?? 0) + amount);
  };

  const likes = db
    .prepare('SELECT l.track_id, t.genre, t.artist_id FROM likes l LEFT JOIN tracks t ON t.id = l.track_id WHERE l.user_id = ?')
    .all(userId) as { track_id: string; genre: string | null; artist_id: string | null }[];
  likes.forEach((row) => {
    liked.add(row.track_id);
    bump(genreWeights, row.genre ?? '', 3);
    bump(artistWeights, row.artist_id ?? '', 3);
  });

  const plays = db
    .prepare(`
      SELECT p.track_id, p.played_at, t.genre, t.artist_id FROM plays p
      LEFT JOIN tracks t ON t.id = p.track_id
      WHERE p.user_id = ? ORDER BY p.played_at DESC LIMIT 120
    `)
    .all(userId) as { track_id: string; played_at: number; genre: string | null; artist_id: string | null }[];
  const now = Date.now();
  plays.forEach((row, index) => {
    const ageDays = (now - row.played_at) / 86_400_000;
    const weight = Math.max(0.25, 2 / (1 + ageDays / 7));
    bump(genreWeights, row.genre ?? '', weight);
    bump(artistWeights, row.artist_id ?? '', weight);
    if (index < 25) recent.add(row.track_id);
  });

  const follows = db.prepare('SELECT artist_id FROM follows WHERE user_id = ?').all(userId) as { artist_id: string }[];
  follows.forEach((row) => bump(artistWeights, row.artist_id, 4));

  return { genreWeights, artistWeights, liked, recent };
}

function topKeys(map: Map<string, number>, count: number): string[] {
  return [...map.entries()]
    .filter(([key]) => Boolean(key))
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(([key]) => key);
}

export async function getRecommendations(
  userId: string,
  limit = 20,
  opts: { excludeRecent?: boolean } = {},
): Promise<NormalizedTrack[]> {
  const signals = collectSignals(userId);
  const topGenres = topKeys(signals.genreWeights, 3);
  const topArtists = topKeys(signals.artistWeights, 2);

  const pools = await Promise.allSettled([
    fetchTrending(undefined, 40),
    ...topGenres.map((genre) => fetchTrending(genre, 25)),
    ...topArtists.map((artistId) => fetchArtistTracks(artistId, 20)),
  ]);

  const candidates = new Map<string, NormalizedTrack>();
  for (const result of pools) {
    if (result.status !== 'fulfilled') continue;
    for (const track of result.value) candidates.set(track.id, track);
  }
  if (!candidates.size) return [];

  const maxPlays = Math.max(...[...candidates.values()].map((t) => t.plays), 1);
  const now = Date.now();

  const scored = [...candidates.values()]
    .map((track) => {
      const genreScore = signals.genreWeights.get(track.genre) ?? 0;
      const artistScore = signals.artistWeights.get(track.artistId) ?? 0;
      const popularity = Math.log10(track.plays + 10) / Math.log10(maxPlays + 10);
      const recency = track.releaseDate ? Math.max(0, 1 - (now - new Date(track.releaseDate).getTime()) / (365 * 86_400_000)) : 0.3;
      let score = genreScore * 1.6 + artistScore * 2.4 + popularity * 4 + recency * 1.2;
      if (signals.liked.has(track.id)) score -= 6;
      if (opts.excludeRecent !== false && signals.recent.has(track.id)) score -= 12;
      const reason = artistScore > 0 ? `Because you play ${track.artistName}` : genreScore > 0 ? `More ${track.genre || 'of what you like'}` : 'Trending on ZUDO';
      return { track, score, reason };
    })
    .sort((a, b) => b.score - a.score);

  const picked: NormalizedTrack[] = [];
  const perArtist = new Map<string, number>();
  for (const { track } of scored) {
    const count = perArtist.get(track.artistId) ?? 0;
    if (count >= 2) continue;
    perArtist.set(track.artistId, count + 1);
    picked.push({ ...track, reason: undefined } as NormalizedTrack);
    if (picked.length >= limit) break;
  }
  rememberTracks(picked);
  return picked;
}
