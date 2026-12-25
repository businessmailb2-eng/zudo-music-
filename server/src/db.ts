import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { proxied } from './media.js';
import { DATA_DIR } from './config.js';
import type { NormalizedArtist, NormalizedTrack } from './types.js';

export const db = new DatabaseSync(path.join(DATA_DIR, 'zudo.db'));

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  password_hash TEXT,
  display_name TEXT NOT NULL,
  avatar_seed TEXT NOT NULL,
  is_guest INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS artists (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  handle TEXT NOT NULL DEFAULT '',
  avatar TEXT NOT NULL DEFAULT '',
  cover TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  followers INTEGER NOT NULL DEFAULT 0,
  track_count INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  location TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tracks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist_id TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  artist_handle TEXT NOT NULL DEFAULT '',
  artwork TEXT NOT NULL DEFAULT '',
  duration INTEGER NOT NULL DEFAULT 0,
  genre TEXT NOT NULL DEFAULT '',
  mood TEXT NOT NULL DEFAULT '',
  plays INTEGER NOT NULL DEFAULT 0,
  release_date TEXT,
  permalink TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tracks_genre ON tracks(genre);
CREATE INDEX IF NOT EXISTS idx_tracks_artist ON tracks(artist_id);

CREATE TABLE IF NOT EXISTS likes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, track_id)
);

CREATE TABLE IF NOT EXISTS playlists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_playlists_user ON playlists(user_id);

CREATE TABLE IF NOT EXISTS playlist_tracks (
  playlist_id TEXT NOT NULL REFERENCES playlists(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, track_id)
);

CREATE TABLE IF NOT EXISTS plays (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL,
  ms_played INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'app',
  played_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_plays_user ON plays(user_id, played_at);

CREATE TABLE IF NOT EXISTS follows (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  artist_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, artist_id)
);

CREATE TABLE IF NOT EXISTS cache (
  key TEXT PRIMARY KEY,
  body TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
`);

const now = () => Date.now();

export function upsertTracks(tracks: NormalizedTrack[]): void {
  if (!tracks.length) return;
  const stmt = db.prepare(`
    INSERT INTO tracks (id, title, artist_id, artist_name, artist_handle, artwork, duration, genre, mood, plays, release_date, permalink, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      artist_name = excluded.artist_name,
      artist_handle = excluded.artist_handle,
      artwork = excluded.artwork,
      duration = excluded.duration,
      genre = excluded.genre,
      mood = excluded.mood,
      plays = excluded.plays,
      release_date = excluded.release_date,
      permalink = excluded.permalink
  `);
  const ts = now();
  for (const t of tracks) {
    stmt.run(t.id, t.title, t.artistId, t.artistName, t.artistHandle, t.artwork, t.duration, t.genre, t.mood, t.plays, t.releaseDate, t.permalink, ts);
  }
}

export function upsertArtist(a: NormalizedArtist): void {
  db.prepare(`
    INSERT INTO artists (id, name, handle, avatar, cover, bio, followers, track_count, verified, location, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name, handle = excluded.handle, avatar = excluded.avatar, cover = excluded.cover,
      bio = excluded.bio, followers = excluded.followers, track_count = excluded.track_count,
      verified = excluded.verified, location = excluded.location, updated_at = excluded.updated_at
  `).run(a.id, a.name, a.handle, a.avatar, a.cover, a.bio, a.followers, a.trackCount, a.verified ? 1 : 0, a.location, now());
}

export function getTrackRow(id: string) {
  return db.prepare('SELECT * FROM tracks WHERE id = ?').get(id) as TrackRow | undefined;
}

export function getArtistRow(id: string) {
  return db.prepare('SELECT * FROM artists WHERE id = ?').get(id) as ArtistRow | undefined;
}

export function rowToTrack(r: TrackRow) {
  return {
    id: r.id,
    title: r.title,
    artistId: r.artist_id,
    artistName: r.artist_name,
    artistHandle: r.artist_handle,
    artwork: proxied(r.artwork),
    duration: r.duration,
    genre: r.genre,
    mood: r.mood,
    plays: r.plays,
    releaseDate: r.release_date,
    permalink: r.permalink,
    streamUrl: `/api/stream/${r.id}`,
  };
}

export interface TrackRow {
  id: string;
  title: string;
  artist_id: string;
  artist_name: string;
  artist_handle: string;
  artwork: string;
  duration: number;
  genre: string;
  mood: string;
  plays: number;
  release_date: string | null;
  permalink: string | null;
  created_at: number;
}

export interface ArtistRow {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  cover: string;
  bio: string;
  followers: number;
  track_count: number;
  verified: number;
  location: string | null;
}

const inflight = new Map<string, Promise<unknown>>();

const CACHE_VERSION = 'v2';

export function cached<T>(rawKey: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const key = `${CACHE_VERSION}:${rawKey}`;
  const row = db.prepare('SELECT body, expires_at FROM cache WHERE key = ?').get(key) as
    | { body: string; expires_at: number }
    | undefined;
  if (row && row.expires_at > now()) {
    return Promise.resolve(JSON.parse(row.body) as T);
  }
  const pending = inflight.get(key);
  if (pending) return pending as Promise<T>;

  const task = load()
    .then((value) => {
      db.prepare(`
        INSERT INTO cache (key, body, expires_at) VALUES (?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET body = excluded.body, expires_at = excluded.expires_at
      `).run(key, JSON.stringify(value), now() + ttlMs);
      return value;
    })
    .catch((error) => {
      if (row) {
        console.warn(`[cache] serving stale payload for ${key}`);
        return JSON.parse(row.body) as T;
      }
      throw error;
    })
    .finally(() => inflight.delete(key));

  inflight.set(key, task as Promise<unknown>);
  return task;
}
