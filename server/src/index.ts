import { existsSync } from 'node:fs';
import path from 'node:path';
import compression from 'compression';
import cors from 'cors';
import express from 'express';
import { IS_PROD, PORT, ROOT, WEB_DIST } from './config.js';
import { optionalAuth, requireAuth } from './auth.js';
import { authRouter } from './routes/auth.js';
import { catalogRouter } from './routes/catalog.js';
import { buildIndia } from './india.js';
import { imageRouter } from './routes/image.js';
import { libraryRouter } from './routes/library.js';
import { streamRouter } from './routes/stream.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '512kb' }));
app.use(optionalAuth);

app.use((req, _res, next) => {
  if (req.path.startsWith('/api') && req.path !== '/api/health') {
    console.log(`${req.method} ${req.path}`);
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'zudo-music', version: '1.0.0', time: new Date().toISOString() });
});

app.get('/download/zudo.apk', (_req, res) => {
  const apk = path.join(ROOT, 'releases', 'zudo-music.apk');
  if (!existsSync(apk)) return res.status(404).json({ error: 'The Android build has not been generated yet' });
  res.download(apk, 'zudo-music.apk');
});

app.use('/api/auth', authRouter);
app.use('/api/library', requireAuth, libraryRouter);
app.use('/api/stream', streamRouter);
app.use('/api/image', imageRouter);
app.use('/api', catalogRouter);

if (existsSync(WEB_DIST)) {
  app.use(compression(), express.static(WEB_DIST, { index: false, maxAge: IS_PROD ? '1h' : 0 }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(WEB_DIST, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({ message: 'ZUDO MUSIC API is running. Build the web app with `npm run build`, or use the Vite dev server.' });
  });
}

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[api] error', error);
  if (!res.headersSent) res.status(500).json({ error: error.message || 'Internal server error' });
});

export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`ZUDO MUSIC api listening on http://localhost:${PORT}`);
    if (existsSync(WEB_DIST)) console.log(`Serving web build from ${WEB_DIST}`);
    if (process.env.NODE_ENV !== 'test') {
      // Warm the India hub cache so the first visitor doesn't wait on the upstream searches.
      setTimeout(() => {
        void buildIndia().catch(() => undefined);
      }, 1500).unref();
    }
  });
}
