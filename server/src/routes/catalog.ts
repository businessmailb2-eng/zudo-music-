import { Router } from 'express';
import { db } from '../db.js';
import { buildHome, ensureTrack, getArtistProfile, getGenreMix, getIndia, getMixes, search } from '../catalogService.js';
import { searchArtists } from '../audius.js';

export const catalogRouter = Router();

catalogRouter.get('/home', async (req, res, next) => {
  try {
    res.json(await buildHome(req.userId));
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/india', async (_req, res, next) => {
  try {
    res.json(await getIndia());
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/mixes', async (_req, res, next) => {
  try {
    res.json({ mixes: await getMixes() });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/mixes/:genre', async (req, res, next) => {
  try {
    const { mix, tracks } = await getGenreMix(req.params.genre);
    res.json({ mix, tracks });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/search', async (req, res, next) => {
  const query = String(req.query.q ?? '').trim();
  if (query.length < 2) return res.json({ tracks: [], artists: [], playlists: [] });
  try {
    const [catalog, localPlaylists] = await Promise.all([
      search(query),
      Promise.resolve(
        db
          .prepare('SELECT id, name, description, cover_url FROM playlists WHERE name LIKE ? COLLATE NOCASE LIMIT 6')
          .all(`%${query}%`) as { id: string; name: string; description: string; cover_url: string | null }[],
      ),
    ]);
    res.json({
      tracks: catalog.tracks,
      artists: catalog.artists,
      playlists: localPlaylists.map((p) => ({ id: p.id, name: p.name, description: p.description, coverUrl: p.cover_url })),
    });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/search/suggest', async (req, res) => {
  const query = String(req.query.q ?? '').trim();
  if (query.length < 2) return res.json({ suggestions: [] });
  try {
    const artists = await searchArtists(query, 5);
    res.json({ suggestions: artists.map((a) => ({ id: a.id, name: a.name, handle: a.handle, avatar: a.avatar })) });
  } catch {
    res.json({ suggestions: [] });
  }
});

catalogRouter.get('/tracks/:id', async (req, res, next) => {
  try {
    const track = await ensureTrack(req.params.id);
    if (!track) return res.status(404).json({ error: 'Track not found' });
    res.json({ track });
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/artists/:id', async (req, res, next) => {
  try {
    res.json(await getArtistProfile(req.params.id));
  } catch (error) {
    next(error);
  }
});

catalogRouter.get('/genres', (_req, res) => {
  res.json({
    genres: ['Electronic', 'Hip-Hop/Rap', 'R&B/Soul', 'House', 'Techno', 'Lo-Fi', 'Ambient', 'Pop', 'Rock', 'Jazz', 'Classical', 'Downtempo'],
  });
});
