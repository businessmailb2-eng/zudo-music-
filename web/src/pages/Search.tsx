import { motion } from 'framer-motion';
import { ArrowRight, Search as SearchIcon, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArtistCard, MixCard, PlaylistCard } from '../components/Cards';
import { Section } from '../components/Section';
import { TrackRow, TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import { accentFrom } from '../lib/format';
import type { Mix, Playlist, SearchPayload } from '../lib/types';

const GENRES = [
  'Bollywood',
  'Punjabi',
  'Hindi',
  'Indian indie',
  'Tamil',
  'Telugu',
  'Electronic',
  'Hip-Hop/Rap',
  'R&B/Soul',
  'House',
  'Techno',
  'Lo-Fi',
  'Ambient',
  'Pop',
  'Rock',
  'Jazz',
  'Classical',
  'Downtempo',
];

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const initial = params.get('q') ?? '';
  const [query, setQuery] = useState(initial);
  const [results, setResults] = useState<SearchPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [mixes, setMixes] = useState<Mix[]>([]);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('zudo.recent') ?? '[]') as string[];
    } catch {
      return [];
    }
  });
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const next = params.get('q') ?? '';
    setQuery(next);
  }, [params]);

  useEffect(() => {
    apiGet<{ mixes: Mix[] }>('/api/mixes')
      .then((data) => setMixes(data.mixes))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const data = await apiGet<SearchPayload>(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (cancelled) return;
        setResults(data);
        setParams({ q: trimmed }, { replace: true });
        setRecent((current) => {
          const next = [trimmed, ...current.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
          try {
            localStorage.setItem('zudo.recent', JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      } catch {
        if (!cancelled) setResults(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 380);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const total = useMemo(
    () => (results ? results.tracks.length + results.artists.length + results.playlists.length : 0),
    [results],
  );

  const showDefault = query.trim().length < 2;

  return (
    <div className="space-y-8 pb-4">
      <div className="relative">
        <div className="pointer-events-none absolute -left-10 -top-16 h-48 w-64 rounded-full bg-violet-500/20 blur-[80px]" />
        <p className="px-1 text-[0.55rem] uppercase tracking-[0.3em] text-silver-600">Discover</p>
        <h1 className="mt-2 px-1 font-display text-[1.7rem] font-semibold tracking-tight text-white sm:text-[2.2rem]">
          Search the <span className="chrome-text">network</span>
        </h1>

        <div className="glass mt-5 flex items-center gap-3 rounded-2xl px-4 py-3 shadow-dock focus-within:border-violet-400/40">
          <SearchIcon size={18} className="shrink-0 text-violet-300" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tracks, artists, moods, genres…"
            className="min-w-0 flex-1 bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
            autoComplete="off"
            aria-label="Search"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setParams({}, { replace: true });
                inputRef.current?.focus();
              }}
              className="focus-ring grid h-6 w-6 place-items-center rounded-full text-silver-500 hover:text-white"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      {showDefault && (
        <>
          {recent.length > 0 && (
            <div className="px-1">
              <p className="text-[0.55rem] uppercase tracking-[0.22em] text-silver-600">Recent</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {recent.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-[0.7rem] text-silver-300 transition-colors hover:border-violet-400/40 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="px-1 font-display text-[1.15rem] font-semibold tracking-tight text-silver-100">Browse by frequency</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {GENRES.map((genre, index) => {
                const [from, to] = accentFrom(genre);
                return (
                  <motion.button
                    key={genre}
                    type="button"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: index * 0.03 }}
                    onClick={() => navigate(`/mix/${encodeURIComponent(genre)}`)}
                    className="group relative h-[5.6rem] overflow-hidden rounded-2xl border border-white/[0.06] p-3.5 text-left"
                    style={{ background: `linear-gradient(135deg, ${from}55, ${to}22 70%, rgba(10,8,18,0.6))` }}
                  >
                    <span className="absolute -right-5 -top-5 h-20 w-20 rounded-full blur-2xl transition-transform duration-500 group-hover:scale-150" style={{ background: to, opacity: 0.5 }} />
                    <span className="relative block text-[0.82rem] font-medium leading-tight text-white">{genre}</span>
                    <span className="relative mt-1 flex items-center gap-1 text-[0.55rem] uppercase tracking-[0.16em] text-white/55">
                      Play mix <ArrowRight size={11} className="transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {mixes.length > 0 && (
            <Section title="Prism mixes" subtitle="Curated worlds by genre">
              {mixes.slice(0, 6).map((mix, index) => (
                <MixCard key={mix.id} mix={mix} index={index} />
              ))}
            </Section>
          )}
        </>
      )}

      {!showDefault && (
        <>
          <div className="flex items-center justify-between px-1">
            <p className="text-[0.62rem] uppercase tracking-[0.18em] text-silver-500">
              {loading ? 'Searching…' : results ? `${total} result${total === 1 ? '' : 's'}` : 'No results'}
            </p>
            {results && (
              <p className="text-[0.62rem] text-silver-600">
                for “<span className="text-silver-300">{query.trim()}</span>”
              </p>
            )}
          </div>

          {loading && (
            <div className="space-y-3">
              <div className="flex gap-4">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="space-y-2">
                    <div className="shimmer-bg h-28 w-28 rounded-full" />
                    <div className="shimmer-bg h-2.5 w-20 rounded" />
                  </div>
                ))}
              </div>
              <TrackRowSkeleton count={6} />
            </div>
          )}

          {!loading && results && results.artists.length > 0 && (
            <Section title="Artists" scroll={false}>
              <div className="flex flex-wrap gap-5">
                {results.artists.map((artist, index) => (
                  <ArtistCard key={artist.id} artist={artist} index={index} />
                ))}
              </div>
            </Section>
          )}

          {!loading && results && results.tracks.length > 0 && (
            <section>
              <h2 className="mb-3 px-1 font-display text-[1.15rem] font-semibold tracking-tight text-silver-100">Tracks</h2>
              <div className="space-y-0.5">
                {results.tracks.map((track, index) => (
                  <TrackRow key={track.id} track={track} index={index} queue={results.tracks} context={`Search · ${query.trim()}`} />
                ))}
              </div>
            </section>
          )}

          {!loading && results && results.playlists.length > 0 && (
            <section>
              <h2 className="mb-3 px-1 font-display text-[1.15rem] font-semibold tracking-tight text-silver-100">Your playlists</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {results.playlists.map((playlist, index) => (
                  <PlaylistCard
                    key={playlist.id}
                    index={index}
                    playlist={{
                      id: playlist.id,
                      name: playlist.name,
                      description: playlist.description,
                      coverUrl: playlist.coverUrl ?? '',
                      artworks: playlist.coverUrl ? [playlist.coverUrl] : [],
                      trackCount: 0,
                      createdAt: 0,
                      updatedAt: 0,
                    }}
                  />
                ))}
              </div>
            </section>
          )}

          {!loading && results && total === 0 && (
            <div className="glass mt-4 rounded-3xl px-6 py-14 text-center">
              <Sparkles size={22} className="mx-auto text-violet-300" />
              <p className="mt-3 font-display text-lg text-silver-100">Nothing on that frequency</p>
              <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-silver-500">
                Try a different spelling, an artist handle, or explore one of the Prism mixes for curated sound.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {GENRES.slice(0, 4).map((genre) => (
                  <Link
                    key={genre}
                    to={`/mix/${encodeURIComponent(genre)}`}
                    className="rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[0.68rem] text-silver-300 hover:border-violet-400/40 hover:text-white"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

