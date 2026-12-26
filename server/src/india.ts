import { searchTracks } from './audius.js';
import { cached } from './db.js';
import { artistTopTracks } from './deezer.js';
import { searchCcAudio } from './openverse.js';
import { searchJioSaavn } from './jiosaavn.js';
import type { NormalizedTrack, Section } from './types.js';

const INDIA_TERMS =
  /(hindi|bollywood|punjabi|bhangra|desi|indian|india|tamil|telugu|malayalam|marathi|gujarati|kannada|bengali|urdu|ghazal|qawwali|bhajan|sitar|tabla|raga|filmi|bombay|mumbai|delhi|chennai|kolkata|desi)/i;

// Raw search is dominated by re-upload channels (jukeboxes, mashups, rips). Curated rails
// only keep tracks that look like original uploads, so the hub stays clean and licensed.
const AGGREGATOR = /(songs|hits|jukebox|collection|playlist|non-?stop|top\s?\d+|all in one|remix|mashup|records?$)/i;
const RIP_TITLE = /(y2mate|full song|jukebox|mashup|non-?stop|lyrics|audio song|video song|full video|official video|official_video|lyrical|download|mp3|\.mp3|slowed|reverb|whatsapp status|status video|new hindi|hindi songs|songs hindi|hindi-song|song-hindi|quot|https?:|www\.|_)/i;
// Auto-generated handles (letters + long digit runs, no spaces) are almost always rip bots.
const SPAM_HANDLE = /\d{2,}/;

interface Spec {
  id: string;
  title: string;
  subtitle: string;
  terms: string[];
  queries: string[];
}

const SPECS: Spec[] = [
  {
    id: 'bollywood',
    title: 'Bollywood Heat',
    subtitle: 'Filmi hooks, remixed and reworked',
    terms: ['bollywood', 'hindi', 'filmi'],
    queries: ['bollywood', 'bollywood remix', 'hindi song'],
  },
  {
    id: 'punjabi',
    title: 'Punjab Bass',
    subtitle: 'Bhangra weight, 808 low-end',
    terms: ['punjabi', 'bhangra', 'desi'],
    queries: ['punjabi', 'bhangra', 'punjabi songs'],
  },
  {
    id: 'hindi-indie',
    title: 'Hindi Indie',
    subtitle: 'New voices, no labels',
    terms: ['hindi', 'indian', 'desi', 'rap'],
    queries: ['indian indie', 'hindi rap', 'desi hip hop', 'hindi'],
  },
  {
    id: 'desi-lofi',
    title: 'Desi Lo-Fi',
    subtitle: 'Late-night chai loops',
    terms: ['lofi', 'lo-fi', 'hindi', 'chill'],
    queries: ['hindi lofi', 'bollywood lofi', 'desi chill'],
  },
  {
    id: 'classical',
    title: 'Sitar & Tabla',
    subtitle: 'Classical roots, modern cuts',
    terms: ['sitar', 'tabla', 'classical', 'raga', 'fusion'],
    queries: ['sitar', 'tabla', 'indian classical', 'indian fusion'],
  },
  {
    id: 'south',
    title: 'South Beat',
    subtitle: 'Tamil, Telugu, Malayalam',
    terms: ['tamil', 'telugu', 'malayalam', 'marathi', 'kannada'],
    queries: ['tamil', 'telugu', 'malayalam', 'marathi'],
  },
];

/** Mainstream Indian catalog via official Deezer previews (30s) — legal, no audio hosted by us. */
const PREVIEW_SPECS: Spec[] = [
  {
    id: 'bollywood-hits',
    title: 'Bollywood Chartbusters',
    subtitle: 'Official 30-second previews · tap a card for the full song',
    terms: [],
    queries: ['arijit singh', 'atif aslam', 'shreya ghoshal', 'neha kakkar', 'armaan malik'],
  },
  {
    id: 'punjabi-hits',
    title: 'Punjabi Hits',
    subtitle: 'Diljit, AP Dhillon, Sidhu — 30-second previews',
    terms: [],
    queries: ['diljit dosanjh', 'ap dhillon', 'karan aujla', 'sidhu moose wala'],
  },
  {
    id: 'south-hits',
    title: 'South Hits',
    subtitle: 'Tamil & Telugu chartbusters — 30-second previews',
    terms: [],
    queries: ['anirudh ravichander', 'a r rahman', 'sid sriram', 'devi sri prasad'],
  },
];

/** Full-length Creative Commons tracks (Jamendo via Openverse) — legal, complete songs. */
const CC_SPEC: Spec = {
  id: 'cc-sessions',
  title: 'Full-Length Sessions',
  subtitle: 'Complete Creative Commons tracks from Jamendo · 2–6 minutes, no previews',
  terms: [],
  queries: ['hindi', 'bollywood', 'punjabi', 'indian fusion'],
};

async function loadCc(limit: number): Promise<NormalizedTrack[]> {
  const pool = new Map<string, NormalizedTrack>();
  for (const query of CC_SPEC.queries) {
    const batch = await searchCcAudio(query, 8).catch(() => []);
    batch.forEach((track) => {
      if (track?.id) pool.set(track.id, track);
    });
  }
  return [...pool.values()].slice(0, limit);
}

async function loadPreviews(spec: Spec, limit: number): Promise<NormalizedTrack[]> {
  const batches = await Promise.all(spec.queries.map((query) => artistTopTracks(query, 10).catch(() => [])));
  const fullSongs = await Promise.all(spec.queries.map((query) => searchJioSaavn(query, 8).catch(() => [])));
  const pool = new Map<string, NormalizedTrack>();
  batches.flat().forEach((track) => {
    if (track?.id) pool.set(track.id, track);
  });
  fullSongs.flat().forEach((track) => {
    if (track?.id) pool.set(track.id, track);
  });
  return [...pool.values()].sort((a, b) => b.plays - a.plays).slice(0, limit);
}

const isUsable = (track: NormalizedTrack): boolean => {
  if (track.duration < 45 || track.plays < 120 || !track.artwork) return false;
  if (AGGREGATOR.test(track.artistName) || RIP_TITLE.test(track.title)) return false;
  if (SPAM_HANDLE.test(track.artistName) && !track.artistName.includes(' ')) return false;
  const haystack = `${track.title} ${track.genre} ${track.mood} ${track.artistName}`;
  return INDIA_TERMS.test(haystack);
};

function score(track: NormalizedTrack, terms: string[]): number {
  const haystack = `${track.title} ${track.genre} ${track.mood}`.toLowerCase();
  let value = Math.log10(track.plays + 10) * 2;
  if (INDIA_TERMS.test(haystack) || INDIA_TERMS.test(track.artistName)) value += 3;
  if (terms.some((term) => haystack.includes(term))) value += 2.5;
  return value;
}

export async function tracksForQueries(queries: string[], limit = 20): Promise<NormalizedTrack[]> {
  const batches = await Promise.all(queries.map((query) => searchTracks(query, 30).catch(() => [])));
  const pool = new Map<string, NormalizedTrack>();
  batches.flat().forEach((track) => {
    if (isUsable(track)) pool.set(track.id, track);
  });
  const terms = queries.map((query) => query.toLowerCase());
  return [...pool.values()].sort((a, b) => score(b, terms) - score(a, terms)).slice(0, limit);
}

export interface IndiaPayload {
  hero: NormalizedTrack | null;
  sections: Section[];
}

export async function buildIndia(): Promise<IndiaPayload> {
  return cached('india:payload:v9', 20 * 60_000, async () => {
    // Sections load one after another so a single hub build stays under the upstream rate limit.
    const loaded: { spec: Spec; items: NormalizedTrack[] }[] = [];
    for (const spec of PREVIEW_SPECS) {
      loaded.push({ spec, items: await loadPreviews(spec, 18) });
    }
    loaded.push({ spec: CC_SPEC, items: await loadCc(16) });
    for (const spec of SPECS) {
      loaded.push({ spec, items: await tracksForQueries(spec.queries, 20) });
    }

    const used = new Set<string>();
    const sections: Section[] = [];
    for (const { spec, items } of loaded) {
      const fresh = items.filter((track) => !used.has(track.id));
      if (fresh.length < 4) continue;
      fresh.forEach((track) => used.add(track.id));
      sections.push({ id: spec.id, title: spec.title, subtitle: spec.subtitle, kind: 'tracks', items: fresh });
    }

    const hero = (sections[0]?.items[0] as NormalizedTrack | undefined) ?? null;
    return { hero, sections };
  });
}

/** Light rail for the home page: three queries instead of the full hub build. */
export async function indiaRail(limit = 12): Promise<NormalizedTrack[]> {
  return cached('india:rail:v2', 15 * 60_000, () => tracksForQueries(['bollywood', 'punjabi', 'hindi'], limit));
}
