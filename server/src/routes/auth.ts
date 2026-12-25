import { Router } from 'express';
import { db } from '../db.js';
import { createUser, getUser, hashPassword, optionalAuth, requireAuth, signToken, verifyPassword } from '../auth.js';

export const authRouter = Router();

const emailOk = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

authRouter.post('/guest', optionalAuth, (req, res) => {
  const existing = req.userId ? getUser(req.userId) : null;
  const user = existing?.isGuest ? existing : createUser({ isGuest: true, displayName: 'Guest listener' });
  res.json({ token: signToken(user.id), user });
});

authRouter.post('/register', optionalAuth, (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const displayName = String(req.body?.displayName ?? '').trim();

  if (!emailOk(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

  const taken = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: string } | undefined;
  if (taken) return res.status(409).json({ error: 'That email is already registered' });

  const current = req.userId ? getUser(req.userId) : null;
  if (current?.isGuest) {
    db.prepare('UPDATE users SET email = ?, password_hash = ?, display_name = ?, is_guest = 0 WHERE id = ?').run(
      email,
      hashPassword(password),
      displayName || current.displayName,
      current.id,
    );
    return res.json({ token: signToken(current.id), user: getUser(current.id) });
  }

  const user = createUser({ email, password, displayName: displayName || undefined });
  res.status(201).json({ token: signToken(user.id), user });
});

authRouter.post('/login', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  const row = db.prepare('SELECT id, password_hash FROM users WHERE email = ?').get(email) as
    | { id: string; password_hash: string | null }
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    return res.status(401).json({ error: 'Email or password is incorrect' });
  }
  res.json({ token: signToken(row.id), user: getUser(row.id) });
});

authRouter.get('/me', requireAuth, (req, res) => {
  const user = getUser(req.userId!);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const stats = {
    likes: (db.prepare('SELECT COUNT(*) AS n FROM likes WHERE user_id = ?').get(req.userId!) as { n: number }).n,
    playlists: (db.prepare('SELECT COUNT(*) AS n FROM playlists WHERE user_id = ?').get(req.userId!) as { n: number }).n,
    plays: (db.prepare('SELECT COUNT(*) AS n FROM plays WHERE user_id = ?').get(req.userId!) as { n: number }).n,
    artists: (db.prepare('SELECT COUNT(*) AS n FROM follows WHERE user_id = ?').get(req.userId!) as { n: number }).n,
  };
  res.json({ user, stats });
});

authRouter.patch('/me', requireAuth, (req, res) => {
  const displayName = String(req.body?.displayName ?? '').trim();
  if (displayName) {
    db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(displayName.slice(0, 40), req.userId!);
  }
  res.json({ user: getUser(req.userId!) });
});
