import { motion } from 'framer-motion';
import { Flame, Play, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Cover } from '../components/Cover';
import { Section } from '../components/Section';
import { TrackCard } from '../components/Cards';
import { TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import { formatPlays, formatTime } from '../lib/format';
import type { IndiaPayload, Track } from '../lib/types';
import { usePlayer } from '../store/player';

export function IndiaPage() {
  const [data, setData] = useState<IndiaPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const playQueue = usePlayer((state) => state.playQueue);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    apiGet<IndiaPayload>('/api/india')
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError('The desi frequencies are quiet right now. Try refreshing.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const sections = data?.sections ?? [];
  const all = sections.flatMap((section) => section.items as Track[]);
  const hero = data?.hero ?? null;

  const startAll = (mixed: boolean) => {
    if (!all.length) return;
    const queue = mixed ? [...all].sort(() => Math.random() - 0.5) : all;
    playQueue(queue, 0, 'India hub');
  };

  return (
    <div className="space-y-9 pb-4 sm:space-y-11">
      <header className="px-1 pt-1">
        <p className="flex items-center gap-1.5 text-[0.55rem] font-medium uppercase tracking-[0.3em] text-silver-600">
          <Flame size={11} className="text-violet-300" /> Desi frequency
        </p>
        <h1 className="mt-2 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-[2.35rem]">
          Made in <span className="chrome-text">India</span>
        </h1>
        <p className="mt-2 max-w-xl text-xs leading-relaxed text-silver-500 sm:text-sm">
          Bollywood chartbusters as official previews, plus full-length Punjabi bass, Hindi indie and
          classical fusion from Indian artists on the open network.
        </p>
      </header>

      <div className="flex items-start gap-3 rounded-2xl border border-violet-400/20 bg-violet-500/[0.07] px-4 py-3">
        <span className="mt-0.5 rounded-full border border-violet-300/30 bg-violet-500/25 px-2 py-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.16em] text-violet-100">
          30s
        </span>
        <p className="text-[0.7rem] leading-relaxed text-silver-400">
          <span className="text-silver-200">Bollywood, Punjabi and South hits play as official 30-second previews</span> — licensed,
          no audio hosted by ZUDO. Tap <span className="text-violet-300">Full song ↗</span> under a card to open the complete track.
          Indie and classical rails below stream in full from the open network.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-xs text-rose-200">{error}</div>
      )}

      {!data ? (
        <div className="glass h-[16rem] animate-pulse rounded-[2rem] sm:h-[18rem]" />
      ) : (
        hero && (
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-ink-900/60"
          >
            <div className="absolute inset-0">
              {hero.artwork && <img src={hero.artwork} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-xl" />}
              <div
                className="absolute inset-0"
                style={{ background: 'radial-gradient(circle at 18% 25%, rgba(217,70,239,0.35), transparent 55%), linear-gradient(180deg, rgba(6,5,10,0.45), #06050a 88%)' }}
              />
              <div className="noise absolute inset-0" />
            </div>
            <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:items-end sm:gap-7 sm:p-8">
              <div className="relative shrink-0">
                <div className="absolute inset-0 scale-110 rounded-[1.5rem] bg-violet-500/50 blur-2xl" />
                <Cover src={hero.artwork} seed={hero.id} label={hero.title} className="relative h-32 w-32 shadow-card sm:h-44 sm:w-44" rounded="rounded-[1.5rem]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[0.55rem] uppercase tracking-[0.26em] text-white/60">India spotlight</p>
                <h2 className="mt-2 font-display text-2xl font-semibold leading-tight tracking-tight text-white sm:text-[2rem]">{hero.title}</h2>
                <p className="mt-1.5 text-sm text-silver-400">{hero.artistName}</p>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.6rem] uppercase tracking-[0.14em] text-silver-600">
                  {hero.genre && <span>{hero.genre}</span>}
                  <span>{formatPlays(hero.plays)} plays</span>
                  <span>{formatTime(hero.duration)}</span>
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => playQueue([hero, ...all.filter((track) => track.id !== hero.id)], 0, 'India hub')}
                    className="focus-ring inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-ink-950 transition-transform hover:scale-[1.02]"
                  >
                    <Play size={13} fill="currentColor" /> Play
                  </button>
                  <button
                    type="button"
                    onClick={() => startAll(true)}
                    className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-[0.62rem] font-medium uppercase tracking-[0.16em] text-silver-200 hover:border-white/25 hover:text-white"
                  >
                    <Shuffle size={13} /> Shuffle hub
                  </button>
                </div>
              </div>
            </div>
          </motion.section>
        )
      )}

      {!data ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <TrackRowSkeleton key={index} />
          ))}
        </div>
      ) : sections.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-6 text-center text-xs text-silver-500">
          No Indian uploads matched the filters yet. Try searching “hindi” or “punjabi”.
        </p>
      ) : (
        sections.map((section) => (
          <Section key={section.id} title={section.title} subtitle={section.subtitle}>
            {(section.items as Track[]).map((track, index) => (
              <TrackCard key={track.id} track={track} queue={section.items as Track[]} context={section.title} index={index} />
            ))}
          </Section>
        ))
      )}
    </div>
  );
}
