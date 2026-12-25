import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, Search, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiGet } from '../lib/api';
import type { Artist, SearchPayload, Track } from '../lib/types';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';
import { Cover } from './Cover';

const GENRES = ['Electronic', 'Hip-Hop/Rap', 'R&B/Soul', 'House', 'Techno', 'Lo-Fi', 'Ambient', 'Pop'];

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem('zudo.recent') ?? '[]') as string[];
  } catch {
    return [];
  }
}

export function CommandPalette() {
  const open = useUI((state) => state.paletteOpen);
  const setPalette = useUI((state) => state.setPalette);
  const playQueue = usePlayer((state) => state.playQueue);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>(readRecent);

  useEffect(() => {
    if (!open) return;
    setActive(0);
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPalette(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setPalette]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null);
      return;
    }
    let cancelled = false;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const data = await apiGet<SearchPayload>(`/api/search?q=${encodeURIComponent(query.trim())}`);
        if (!cancelled) setResults(data);
      } catch {
        if (!cancelled) setResults(null);
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const tracks = useMemo(() => results?.tracks.slice(0, 6) ?? [], [results]);
  const artists = useMemo(() => results?.artists.slice(0, 3) ?? [], [results]);

  const commit = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const next = [trimmed, ...recent.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem('zudo.recent', JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setPalette(false);
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const openTrack = (track: Track) => {
    playQueue([track, ...tracks.filter((t) => t.id !== track.id)], 0, 'Search');
    setPalette(false);
  };

  const openArtist = (artist: Artist) => {
    setPalette(false);
    navigate(`/artist/${artist.id}`);
  };

  const flat = [...tracks.map((track) => ({ kind: 'track' as const, track })), ...artists.map((artist) => ({ kind: 'artist' as const, artist }))];

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, Math.max(flat.length - 1, 0)));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = flat[active];
      if (item?.kind === 'track') openTrack(item.track);
      else if (item?.kind === 'artist') openArtist(item.artist);
      else commit(query);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setPalette(false)}
          className="fixed inset-0 z-[75] flex justify-center bg-ink-950/80 px-4 pt-[12vh] backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.2 }}
            onClick={(event) => event.stopPropagation()}
            className="glass h-fit w-full max-w-xl overflow-hidden rounded-[1.6rem] shadow-glow-lg"
            role="dialog"
            aria-label="Search ZUDO"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3.5">
              <Search size={18} className="shrink-0 text-violet-300" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Search tracks, artists, moods…"
                className="min-w-0 flex-1 bg-transparent text-sm text-silver-100 outline-none placeholder:text-silver-600"
              />
              {query ? (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear" className="text-silver-500 hover:text-white">
                  <X size={16} />
                </button>
              ) : (
                <kbd className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[0.58rem] text-silver-500">ESC</kbd>
              )}
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {!query && (
                <>
                  {recent.length > 0 && (
                    <>
                      <p className="px-2 pb-1 pt-2 text-[0.55rem] uppercase tracking-[0.22em] text-silver-600">Recent searches</p>
                      {recent.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => commit(item)}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[0.78rem] text-silver-300 hover:bg-white/[0.05] hover:text-white"
                        >
                          <Clock size={14} className="text-silver-600" /> {item}
                          <ArrowRight size={13} className="ml-auto text-silver-600" />
                        </button>
                      ))}
                    </>
                  )}
                  <p className="px-2 pb-1 pt-3 text-[0.55rem] uppercase tracking-[0.22em] text-silver-600">Explore genres</p>
                  <div className="flex flex-wrap gap-1.5 p-2 pt-1">
                    {GENRES.map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => {
                          setPalette(false);
                          navigate(`/mix/${encodeURIComponent(genre)}`);
                        }}
                        className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[0.68rem] text-silver-300 transition-colors hover:border-violet-400/40 hover:text-white"
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {query && busy && <p className="px-3 py-6 text-center text-xs text-silver-500">Searching the ZUDO network…</p>}

              {query && !busy && results && flat.length === 0 && (
                <p className="px-3 py-6 text-center text-xs text-silver-500">No matches yet. Try another spelling or an artist name.</p>
              )}

              {tracks.length > 0 && (
                <>
                  <p className="px-2 pb-1 pt-2 text-[0.55rem] uppercase tracking-[0.22em] text-silver-600">Tracks</p>
                  {tracks.map((track, index) => (
                    <button
                      key={track.id}
                      type="button"
                      onMouseEnter={() => setActive(index)}
                      onClick={() => openTrack(track)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors ${
                        active === index ? 'bg-violet-500/15' : 'hover:bg-white/[0.05]'
                      }`}
                    >
                      <Cover src={track.artwork} seed={track.id} label={track.title} className="h-9 w-9 shrink-0" rounded="rounded-lg" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.78rem] text-silver-200">{track.title}</span>
                        <span className="block truncate text-[0.64rem] text-silver-500">{track.artistName}</span>
                      </span>
                      <ArrowRight size={14} className="shrink-0 text-silver-600" />
                    </button>
                  ))}
                </>
              )}

              {artists.length > 0 && (
                <>
                  <p className="px-2 pb-1 pt-3 text-[0.55rem] uppercase tracking-[0.22em] text-silver-600">Artists</p>
                  {artists.map((artist, index) => {
                    const position = tracks.length + index;
                    return (
                      <button
                        key={artist.id}
                        type="button"
                        onMouseEnter={() => setActive(position)}
                        onClick={() => openArtist(artist)}
                        className={`flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors ${
                          active === position ? 'bg-violet-500/15' : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        <Cover src={artist.avatar} seed={artist.id} label={artist.name} className="h-9 w-9 shrink-0" rounded="rounded-full" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.78rem] text-silver-200">{artist.name}</span>
                          <span className="block truncate text-[0.64rem] text-silver-500">Artist · @{artist.handle}</span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-silver-600" />
                      </button>
                    );
                  })}
                </>
              )}

              {query && results && (
                <button
                  type="button"
                  onClick={() => commit(query)}
                  className="mt-2 flex w-full items-center gap-2.5 rounded-xl border border-white/[0.06] px-3 py-2 text-[0.72rem] text-silver-300 hover:bg-white/[0.05] hover:text-white"
                >
                  <Sparkles size={14} className="text-violet-300" /> See all results for “{query}”
                </button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-4 py-2 text-[0.55rem] uppercase tracking-[0.16em] text-silver-600">
              <span className="flex gap-3">
                <span>↑↓ navigate</span>
                <span>↵ open</span>
              </span>
              <span>ZUDO search</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
