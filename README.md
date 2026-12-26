# ZUDO MUSIC

**Sound, refracted.** A premium, ad-free music streaming app built on the open Audius network —
black, violet and chrome, with a player that feels like hardware.

ZUDO is a full-stack, self-hostable application: a React web app (installable PWA), a native
Android shell, and a small Node API that owns your library, playlists and recommendations.
Every track comes from Audius, where artists upload and license their own music, so the catalog
is legal to stream and free of paid APIs.

---

## Highlights

- **Catalogue that isn't a demo.** Live search across tracks, artists and genres; trending charts;
  artist profiles with bios, followers, locations and complete track lists.
- **Bollywood catalog.** The India tab opens with JioSaavn full songs and Bollywood Chartbusters, Punjabi Hits and South
  Hits built from the public Deezer API — real chart tracks with artwork, artist pages and official
  30-second previews, streamed through our own proxy. Full songs are resolved through a configurable
  JioSaavn-compatible API and proxied by ZUDO.
- **India hub.** A dedicated `India` tab curating what Indian artists upload to the network:
  Bollywood Heat, Punjab Bass, Hindi Indie, Desi Lo-Fi, Sitar & Tabla and South Beat, plus three
  desi prism mixes (Mumbai Monsoon, Punjab Bass, Chennai Chrome). Curated rails filter out
  re-upload channels, jukeboxes and file-name dumps, so only original-looking uploads surface.
- **A real player.** Gapless queue, shuffle, repeat-one/all, seek, volume, media-session keys,
  full-screen "now playing" with a live frequency visualizer and an up-next strip.
- **Library that persists.** Guests get a private session instantly; create an account to keep
  likes, playlists, follows and listening history on your own server.
- **Prism mixes + recommendations.** Genre mixes ("Neon Nocturne", "Chrome House", "Zero Gravity")
  plus a scoring engine that blends likes, plays, follows and genre affinity.
- **Designed for both hands and desk.** Sidebar navigation and a docked player on desktop; bottom
  tab bar with a mini player and a swipe-friendly full player on mobile.
- **Installable everywhere.** PWA (offline shell, maskable icons) and an Android APK built with
  Capacitor — no Play Store, no Google services required.
- **Zero paid dependencies.** React, Vite, Tailwind, Express, SQLite via `node:sqlite`, Audius API.
  No analytics, no tracking, no third-party accounts.

## Design language

| Token | Value | Use |
| --- | --- | --- |
| `ink-950` | `#06050A` | base canvas |
| `ink-900` | `#0A0812` | raised surfaces |
| `violet-500` | `#8B5CF6` | primary accent |
| `magenta-500` | `#D946EF` | secondary accent |
| `silver-300` | `#C2C5D1` | chrome type |
| display | Space Grotesk | headings, wordmark |
| body | Inter | everything else |

Motion is handled with Framer Motion: page transitions, card lifts, dock expansion, the
full-screen player morph, toasts and an aurora backdrop that drifts behind the app.

## Quick start

Requirements: **Node 22.5+** (the server uses the built-in `node:sqlite`) and npm.

```bash
npm install
npm run dev        # API on :4000, web on :5173 (proxied)
```

Open <http://localhost:5173>. The API seeds itself on first request and creates a guest session
automatically, so you can press play immediately.

### Production

```bash
npm run build      # type-check + build web and server
npm start          # serves API and web/dist from one port (default 4000)
```

### Deploying to Vercel

Import the repository root and use the Node.js runtime. `vercel.json` builds the web app into
`web/dist`, routes API requests through `api/[...path].ts`, and serves the client-side app routes.
Vercel's `/tmp` filesystem is temporary, so the SQLite library and generated JWT secret are not
persistent across serverless instances. Use a persistent Node host or migrate the database before
using accounts and libraries in production.

```bash
PORT=8080 npm start
```

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | HTTP port for API + static web |
| `ZUDO_DATA_DIR` | `./data` | SQLite database and JWT secret location |
| `ZUDO_JWT_SECRET` | auto-generated | Stable signing secret across restarts |
| `ZUDO_WEB_DIST` | `./web/dist` | Where the built web app lives |
| `ZUDO_AUDIUS_APP_NAME` | `ZUDO_MUSIC` | App name sent to the Audius API |
| `ZUDO_JIOSAAVN_API_BASE` | `https://saavn.dev/api` | JioSaavn-compatible API used for full-song search and streams |
| `VITE_ZUDO_API_BASE` | empty | Absolute API origin baked into the web/Android build |

## Android app

The native shell lives in `web/android` (Capacitor 7). It loads the bundled web app and talks to
a ZUDO server you choose at runtime.

```bash
cd web
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# app/build/outputs/apk/debug/app-debug.apk
```

A debug build is also produced at `releases/zudo-music.apk` and served by the running server at
`/download/zudo.apk` (linked from the profile page).

On first launch the app asks for a server address:

- a deployed instance, e.g. `https://music.example.com`
- or your machine on the same network, e.g. `http://192.168.1.20:4000`

You can bake the address in at build time instead:

```bash
VITE_ZUDO_API_BASE=https://music.example.com npm run build
```

Cleartext HTTP is enabled for local-network servers; `androidScheme` is `https` so the WebView
keeps media and storage APIs happy.

## API

All endpoints are JSON. Authenticated calls accept `Authorization: Bearer <token>`.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Service probe |
| POST | `/api/auth/guest` | Create a guest session (token + user) |
| POST | `/api/auth/register` | Upgrade/patch the session into an account |
| POST | `/api/auth/login` | Email + password sign in |
| GET | `/api/auth/me` | Current user and library stats |
| PATCH | `/api/auth/me` | Update display name |
| GET | `/api/home` | Greeting, hero pick, sections (for you, trending, mixes, artists, rotation) |
| GET | `/api/search?q=` | Tracks + artists + genre suggestions |
| GET | `/api/mixes` | Prism mixes |
| GET | `/api/mixes/:genre` | Single mix with tracks |
| GET | `/api/artists/:id` | Artist profile and popular tracks |
| GET | `/api/tracks/:id` | Single track |
| GET | `/api/recommendations` | Personalised queue seed |
| GET | `/api/library/likes` | Liked ids and tracks |
| POST/DELETE | `/api/library/likes/:trackId` | Toggle like |
| GET/POST | `/api/library/playlists` | List / create playlists |
| GET/PATCH/DELETE | `/api/library/playlists/:id` | Read, rename, delete |
| POST/DELETE | `/api/library/playlists/:id/tracks` | Add / remove tracks |
| GET/POST/DELETE | `/api/library/follows` | Artist follows |
| GET/POST | `/api/library/history` `/plays` | Listening history |
| GET | `/api/library/recommendations` | Recommendation feed |
| GET | `/api/stream/:trackId` | Proxied audio with HTTP Range support |
| GET | `/api/image?u=` | Cached artwork proxy (Audius CDNs only) |
| GET | `/download/zudo.apk` | Android build, when present |

Streams and artwork are proxied so the browser never sees expiring signed URLs, range requests
work for seeking, and flaky content nodes are hidden behind a 12-hour cache.

## Project layout

```
server/            Express API (TypeScript, ESM)
  src/audius.ts      Audius client + normalisation
  src/catalogService.ts  home, search, mixes, recommendations
  src/db.ts          node:sqlite schema, cache, row mapping
  src/auth.ts        scrypt + HMAC JWT, guest sessions
  src/routes/        auth, catalog, library, stream, image
  test/api.test.mjs  node:test integration suite
web/               React 18 + Vite + Tailwind + Framer Motion
  src/components/    player dock, full player, cards, nav, palette
  src/pages/         home, search, library, liked, artist, mixes, profile
  src/store/         zustand stores (auth, library, player, ui)
  android/           Capacitor Android project
releases/          built APK
```

## Tests

```bash
npm test
```

The suite boots the API on a throwaway database and covers auth (guest → account), catalogue,
search, likes, playlists, recommendations, streaming and access control.

## Music licensing

ZUDO does not host or rip audio. Every track is streamed from the Audius network, where the
uploading artist controls distribution. Artwork is cached only for display. If you fork ZUDO,
keep the attribution: *Music and artwork © their respective artists, delivered via the Audius
open network.*

**About the India hub.** Mainstream label catalogues (T-Series, Sony, Zee, Saregama) are not
available under a free licence, so ZUDO never rips or re-hosts them. Instead:

- **Previews (Deezer public API).** Bollywood, Punjabi and South hit rails show real chart tracks
  and stream the official 30-second preview through `/api/stream`. The full track stays on the
  rights holder's service — `Full song ↗` opens a JioSaavn search for it. No key, no audio hosted.
- **Full-length (open network).** Indie, lo-fi, classical fusion, bhangra and filmi reworks stream
  in full from Audius, where the artist uploads and licenses the audio. Curated rails drop uploads
  that look like third-party rips (jukebox channels, `y2mate` dumps, lyrics videos, file-name
  titles); search still reaches everything the network indexes.

Want the full catalogue inside ZUDO? That needs a licensing deal with the label or a partner API
(Spotify, JioSaavn, Apple Music). Scraping those services is copyright infringement, so ZUDO does
not ship it.

## License

MIT — see [LICENSE](LICENSE).
