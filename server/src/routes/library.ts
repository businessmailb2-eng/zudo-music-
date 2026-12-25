import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { db, rowToTrack, type TrackRow } from '../db.js';
import { ensureTrack, ensureTracks, getRecommendations } from '../catalogService.js';
import type { NormalizedTrack } from '../types.js';

export const libraryRouter = Router();

const uid = (req: { userId?: string }) => req.userId!;


libraryRouter.get('/likes', async (req, res, next) => {
  try {
    const rows = db
      .prepare(`
        SELECT t.* FROM likes l JOIN tracks t ON t.id = l.track_id
        WHERE l.user_id = ? ORDER BY l.created_at DESC LIMIT 500
      `)
      .all(uid(req)) as unknown as TrackRow[];
    res.json({ tracks: rows.map(rowToTrack), likedIds: rows.map((r) => r.id) });
  } catch (error) {
    next(error);
  }
});

libraryRouter.post('/likes/:trackId', async (req, res, next) => {
  try {
    const track = await ensureTrack(req.params.trackId);
    if (!track) return res.status(404).json({ error: 'Track not found' });
    db.prepare('INSERT OR IGNORE INTO likes (user_id, track_id, created_at) VALUES (?, ?, ?)').run(uid(req), track.id, Date.now());
    res.json({ liked: true, track });
  } catch (error) {
    next(error);
  }
});

libraryRouter.delete('/likes/:trackId', (req, res) => {
  db.prepare('DELETE FROM likes WHERE user_id = ? AND track_id = ?').run(uid(req), req.params.trackId);
  res.json({ liked: false });
});

interface PlaylistRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  cover_url: string | null;
  created_at: number;
  updated_at: number;
}

function playlistPayload(row: PlaylistRow) {
  const artworks = db
    .prepare(`
      SELECT t.artwork FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id
      WHERE pt.playlist_id = ? AND t.artwork != '' ORDER BY pt.position LIMIT 4
    `)
    .all(row.id) as { artwork: string }[];
  const count = (db.prepare('SELECT COUNT(*) AS n FROM playlist_tracks WHERE playlist_id = ?').get(row.id) as { n: number }).n;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    coverUrl: row.cover_url ?? artworks[0]?.artwork ?? '',
    artworks: artworks.map((a) => a.artwork),
    trackCount: count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

libraryRouter.get('/playlists', (req, res) => {
  const rows = db.prepare('SELECT * FROM playlists WHERE user_id = ? ORDER BY updated_at DESC').all(uid(req)) as unknown as PlaylistRow[];
  res.json({ playlists: rows.map(playlistPayload) });
});

libraryRouter.post('/playlists', (req, res) => {
  const name = String(req.body?.name ?? '').trim().slice(0, 80) || 'New playlist';
  const description = String(req.body?.description ?? '').slice(0, 400);
  const id = randomUUID();
  const ts = Date.now();
  db.prepare('INSERT INTO playlists (id, user_id, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    uid(req),
    name,
    description,
    ts,
    ts,
  );
  const row = db.prepare('SELECT * FROM playlists WHERE id = ?').get(id) as unknown as PlaylistRow;
  res.status(201).json({ playlist: playlistPayload(row) });
});

libraryRouter.get('/playlists/:id', async (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM playlists WHERE id = ? AND user_id = ?').get(req.params.id, uid(req)) as unknown as PlaylistRow | undefined;
    if (!row) return res.status(404).json({ error: 'Playlist not found' });
    const ids = (db.prepare('SELECT track_id FROM playlist_tracks WHERE playlist_id = ? ORDER BY position').all(row.id) as {
      track_id: string;
    }[]).map((r) => r.track_id);
    const tracks = await ensureTracks(ids);
    res.json({ playlist: playlistPayload(row), tracks });
  } catch (error) {
    next(error);
  }
});

libraryRouter.patch('/playlists/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM playlists WHERE id = ? AND user_id = ?').get(req.params.id, uid(req)) as unknown as PlaylistRow | undefined;
  if (!row) return res.status(404).json({ error: 'Playlist not found' });
  const name = req.body?.name !== undefined ? String(req.body.name).trim().slice(0, 80) || row.name : row.name;
  const description = req.body?.description !== undefined ? String(req.body.description).slice(0, 400) : row.description;
  db.prepare('UPDATE playlists SET name = ?, description = ?, updated_at = ? WHERE id = ?').run(name, description, Date.now(), row.id);
  res.json({ playlist: playlistPayload(db.prepare('SELECT * FROM playlists WHERE id = ?').get(row.id) as unknown as PlaylistRow) });
});

libraryRouter.delete('/playlists/:id', (req, res) => {
  db.prepare('DELETE FROM playlists WHERE id = ? AND user_id = ?').run(req.params.id, uid(req));
  res.json({ deleted: true });
});

libraryRouter.post('/playlists/:id/tracks', async (req, res, next) => {
  try {
    const row = db.prepare('SELECT * FROM playlists WHERE id = ? AND user_id = ?').get(req.params.id, uid(req)) as unknown as PlaylistRow | undefined;
    if (!row) return res.status(404).json({ error: 'Playlist not found' });
    const trackIds: string[] = Array.isArray(req.body?.trackIds)
      ? req.body.trackIds.map(String)
      : req.body?.trackId
        ? [String(req.body.trackId)]
        : [];
    if (!trackIds.length) return res.status(400).json({ error: 'No tracks provided' });

    const tracks: NormalizedTrack[] = [];
    for (const id of trackIds.slice(0, 50)) {
      const track = await ensureTrack(id);
      if (track) tracks.push(track);
    }
    if (!tracks.length) return res.status(404).json({ error: 'Tracks not found' });

    const maxRow = db.prepare('SELECT COALESCE(MAX(position), -1) AS p FROM playlist_tracks WHERE playlist_id = ?').get(row.id) as {
      p: number;
    };
    let position = maxRow.p + 1;
    const insert = db.prepare('INSERT OR IGNORE INTO playlist_tracks (playlist_id, track_id, position, added_at) VALUES (?, ?, ?, ?)');
    const exists = db.prepare('SELECT 1 FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?');
    for (const track of tracks) {
      if (exists.get(row.id, track.id)) continue;
      insert.run(row.id, track.id, position++, Date.now());
    }
    db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ?').run(Date.now(), row.id);
    res.status(201).json({ added: tracks.length, playlist: playlistPayload(db.prepare('SELECT * FROM playlists WHERE id = ?').get(row.id) as unknown as PlaylistRow) });
  } catch (error) {
    next(error);
  }
});

libraryRouter.delete('/playlists/:id/tracks/:trackId', (req, res) => {
  db.prepare('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?').run(req.params.id, req.params.trackId);
  db.prepare('UPDATE playlists SET updated_at = ? WHERE id = ? AND user_id = ?').run(Date.now(), req.params.id, uid(req));
  res.json({ removed: true });
});

libraryRouter.get('/history', (req, res) => {
  const rows = db
    .prepare(`
      SELECT t.*, MAX(p.played_at) AS last_played FROM plays p JOIN tracks t ON t.id = p.track_id
      WHERE p.user_id = ? GROUP BY t.id ORDER BY last_played DESC LIMIT 40
    `)
    .all(uid(req)) as unknown as (TrackRow & { last_played: number })[];
  res.json({ tracks: rows.map((row) => ({ ...rowToTrack(row), lastPlayed: row.last_played })) });
});

libraryRouter.post('/plays', async (req, res, next) => {
  try {
    const trackId = String(req.body?.trackId ?? '');
    if (!trackId) return res.status(400).json({ error: 'trackId is required' });
    const track = await ensureTrack(trackId);
    if (!track) return res.status(404).json({ error: 'Track not found' });
    const msPlayed = Math.max(0, Math.min(Number(req.body?.msPlayed ?? 0), 24 * 3600_000));
    db.prepare('INSERT INTO plays (user_id, track_id, ms_played, source, played_at) VALUES (?, ?, ?, ?, ?)').run(
      uid(req),
      track.id,
      msPlayed,
      String(req.body?.source ?? 'app').slice(0, 24),
      Date.now(),
    );
    res.status(201).json({ recorded: true });
  } catch (error) {
    next(error);
  }
});

libraryRouter.get('/follows', (req, res) => {
  const rows = db
    .prepare(`
      SELECT a.*, f.created_at AS followed_at FROM follows f JOIN artists a ON a.id = f.artist_id
      WHERE f.user_id = ? ORDER BY f.created_at DESC
    `)
    .all(uid(req)) as unknown as (Record<string, unknown> & { followed_at: number })[];
  res.json({
    artists: rows.map((r) => ({
      id: r.id,
      name: r.name,
      handle: r.handle,
      avatar: r.avatar,
      cover: r.cover,
      bio: r.bio,
      followers: r.followers,
      trackCount: r.track_count,
      verified: Boolean(r.verified),
      location: r.location,
      followedAt: r.followed_at,
    })),
  });
});

libraryRouter.post('/follows/:artistId', (req, res) => {
  db.prepare('INSERT OR IGNORE INTO follows (user_id, artist_id, created_at) VALUES (?, ?, ?)').run(uid(req), req.params.artistId, Date.now());
  res.json({ following: true });
});

libraryRouter.delete('/follows/:artistId', (req, res) => {
  db.prepare('DELETE FROM follows WHERE user_id = ? AND artist_id = ?').run(uid(req), req.params.artistId);
  res.json({ following: false });
});

libraryRouter.get('/state', (req, res) => {
  const likedIds = (db.prepare('SELECT track_id FROM likes WHERE user_id = ?').all(uid(req)) as { track_id: string }[]).map((r) => r.track_id);
  const followedIds = (db.prepare('SELECT artist_id FROM follows WHERE user_id = ?').all(uid(req)) as { artist_id: string }[]).map(
    (r) => r.artist_id,
  );
  res.json({ likedIds, followedIds });
});

libraryRouter.get('/recommendations', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit ?? 20), 1), 50);
    res.json({ tracks: await getRecommendations(uid(req), limit) });
  } catch (error) {
    next(error);
  }
});

libraryRouter.get('/recent', (req, res) => {
  const rows = db.prepare('SELECT * FROM tracks ORDER BY created_at DESC LIMIT 20').all() as unknown as TrackRow[];
  res.json({ tracks: rows.map(rowToTrack) });
});

