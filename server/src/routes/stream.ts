import { Readable } from 'node:stream';
import { Router } from 'express';
import { resolveStream } from '../audius.js';
import { DEEZER_PREFIX, previewStreamUrl } from '../deezer.js';
import { OPENVERSE_PREFIX, resolveCcAudio } from '../openverse.js';
import { JIOSAAVN_PREFIX, resolveJioSaavnStream } from '../jiosaavn.js';

export const streamRouter = Router();

streamRouter.get('/:trackId', async (req, res) => {
  const controller = new AbortController();
  res.on('close', () => controller.abort());

  try {
    let upstream: Response | null = null;
    let lastStatus = 0;
    for (let attempt = 0; attempt < 2 && !upstream; attempt += 1) {
      const id = req.params.trackId;
      const signedUrl = id.startsWith(DEEZER_PREFIX)
        ? await previewStreamUrl(id)
        : id.startsWith(JIOSAAVN_PREFIX)
          ? await resolveJioSaavnStream(id)
        : id.startsWith(OPENVERSE_PREFIX)
          ? await resolveCcAudio(id)
          : await resolveStream(id);
      if (!signedUrl) continue;
      const candidate = await fetch(signedUrl, {
        headers: req.headers.range ? { range: req.headers.range } : {},
        signal: controller.signal,
        redirect: 'follow',
      });
      if (candidate.ok || candidate.status === 206) upstream = candidate;
      else lastStatus = candidate.status;
    }

    if (!upstream) {
      console.warn('[stream] unavailable', req.params.trackId, lastStatus);
      res.status(502).json({ error: 'Stream unavailable right now' });
      return;
    }

    res.status(upstream.status === 206 ? 206 : 200);
    res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'audio/mpeg');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    for (const header of ['content-length', 'content-range', 'etag', 'last-modified']) {
      const value = upstream.headers.get(header);
      if (value) res.setHeader(header, value);
    }

    if (req.method === 'HEAD' || !upstream.body) {
      res.end();
      return;
    }

    const stream = Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (error) {
    if (controller.signal.aborted) return;
    console.error('[stream] failed', req.params.trackId, error);
    if (!res.headersSent) res.status(502).json({ error: 'Stream failed' });
    else res.destroy();
  }
});
