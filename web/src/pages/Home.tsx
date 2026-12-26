import { motion } from 'framer-motion';
import { ArrowUpRight, ListPlus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArtistCard, MixCard, TrackCard } from '../components/Cards';
import { Cover } from '../components/Cover';
import { LikeButton } from '../components/Controls';
import { Aurora } from '../components/Aurora';
import { Section } from '../components/Section';
import { TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import { formatPlays, formatTime } from '../lib/format';
import type { Artist, HomePayload, Mix, Section as SectionType, Track } from '../lib/types';
import { useAuth } from '../store/auth';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';

export function HomePage() {
  const [data, setData] = useState<HomePayload | null>(null);
  const [history, setHistory] = useState<Track[]>([]);
  const [error, setError] = useState<string | null>(null);
  const user = useAuth((state) => state.user);
  const status = useAuth((state) => state.status);

  useEffect(() => {
    if (status !== 'ready') return;
    let cancelled = false;
    setError(null);
    apiGet<HomePayload>('/api/home')
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError('The ZUDO network is quiet right now. Try refreshing.');
      });
    apiGet<{ tracks: Track[] }>('/api/library/history')
      .then((payload) => {
        if (!cancelled) setHistory(payload.tracks.slice(0, 12));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [status, user?.id]);

  const firstName = user?.isGuest ? 'listener' : (user?.displayName?.split(' ')[0] ?? 'listener');

  return (
    <div className="space-y-9 pb-4 sm:space-y-11">
      <header className="px-1 pt-1">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[0.55rem] font-medium uppercase tracking-[0.3em] text-silver-600">Sound, refracted</p>
            <h1 className="mt-2 font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-white sm:text-[2.35rem]">
              {data ? `${data.greeting}, ` : 'Welcome, '}
              <span className="chrome-text">{firstName}</span>
            </h1>
          </div>
          <p className="hidden text-right text-[0.62rem] uppercase leading-relaxed tracking-[0.18em] text-silver-600 sm:block">
            {new Date().toLocaleDateString(undefined, { weekday: 'long' })}
            <br />
            {new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}
          </p>
        </div>
      </header>

      {error && (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-xs text-rose-200">{error}</div>
      )}

      {data && !data.sections.some((section) => section.kind === 'tracks' && section.items.length > 0) && (
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-4">
          <p className="text-sm font-medium text-silver-200">Music catalogs are temporarily unreachable.</p>
          <p className="mt-1 text-xs text-silver-500">Check your connection and refresh to load tracks.</p>
        </div>
      )}

      {!data ? (
        <div className="glass h-[19rem] animate-pulse rounded-[2rem] sm:h-[21rem]" />
      ) : (
        data.hero && <Hero track={data.hero} queue={trendingOf(data)} />
      )}

      {history.length > 0 && (
        <Section title="Back in rotation" subtitle="Pick up where you left off">
          {history.map((track, index) => (
            <TrackCard key={track.id} track={track} queue={history} context="Recently played" index={index} />
          ))}
        </Section>
      )}

      {data
        ? data.sections.map((section) => <SectionBlock key={section.id} section={section} />)
        : (
          <div className="space-y-4">
            <div className="shimmer-bg h-6 w-40 rounded" />
            <TrackRowSkeleton count={5} />
          </div>
        )}

      <footer className="flex flex-col items-center gap-2 border-t border-white/[0.05] pt-8 text-center">
        <p className="font-display text-[0.62rem] uppercase tracking-[0.42em] text-silver-600">ZUDO MUSIC</p>
        <p className="max-w-md text-[0.62rem] leading-relaxed text-silver-600">
          Independent sound, streamed from the open Audius network. ZUDO is open source and free of ads and paid tiers.
        </p>
      </footer>
    </div>
  );
}

function trendingOf(data: HomePayload): Track[] {
  const section = data.sections.find((item) => item.kind === 'tracks' && item.id !== 'for-you');
  return (section?.items as Track[] | undefined) ?? (data.hero ? [data.hero] : []);
}

function SectionBlock({ section }: { section: SectionType }) {
  const items = section.items as (Track | Artist | Mix)[];

  if (section.kind === 'tracks') {
    const tracks = items as Track[];
    const exploreTo = section.id === 'india' ? '/india' : '/search';
    return (
      <Section
        title={section.title}
        subtitle={section.subtitle}
        action={
          <Link
            to={exploreTo}
            className="hidden items-center gap-1 text-[0.62rem] uppercase tracking-[0.16em] text-silver-500 transition-colors hover:text-violet-300 sm:flex"
          >
            Explore <ArrowUpRight size={13} />
          </Link>
        }
      >
        {tracks.map((track, index) => (
          <TrackCard key={track.id} track={track} queue={tracks} context={section.title} index={index} />
        ))}
      </Section>
    );
  }

  if (section.kind === 'mixes') {
    return (
      <Section title={section.title} subtitle={section.subtitle}>
        {(items as Mix[]).map((mix, index) => (
          <MixCard key={mix.id} mix={mix} index={index} />
        ))}
      </Section>
    );
  }

  return (
    <Section title={section.title} subtitle={section.subtitle}>
      {(items as Artist[]).map((artist, index) => (
        <ArtistCard key={artist.id} artist={artist} index={index} />
      ))}
    </Section>
  );
}

function Hero({ track, queue }: { track: Track; queue: Track[] }) {
  const playQueue = usePlayer((state) => state.playQueue);
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const toggle = usePlayer((state) => state.toggle);
  const openPicker = useUI((state) => state.openPicker);
  const active = current?.id === track.id;

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="group relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[linear-gradient(125deg,rgba(36,27,60,0.85),rgba(10,8,18,0.94)_58%,rgba(17,14,27,0.96))]"
    >
      <Aurora intensity={0.75} />
      <div className="noise absolute inset-0" />
      <div className="relative grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center lg:gap-10 lg:p-10">
        <div className="order-2 lg:order-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1 text-[0.55rem] uppercase tracking-[0.22em] text-violet-200">
              <Sparkles size={11} /> ZUDO pick
            </span>
            {track.genre && (
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[0.55rem] uppercase tracking-[0.18em] text-silver-400">
                {track.genre}
              </span>
            )}
          </div>

          <h2 className="mt-4 max-w-xl text-balance font-display text-[1.7rem] font-semibold leading-[1.06] tracking-tight text-white sm:text-[2.3rem] lg:text-[2.7rem]">
            {track.title}
          </h2>
          <Link
            to={`/artist/${track.artistId}`}
            className="mt-2 inline-block text-sm text-silver-300 transition-colors hover:text-violet-300"
          >
            {track.artistName}
          </Link>

          <div className="mt-4 flex items-center gap-4 text-[0.62rem] uppercase tracking-[0.16em] text-silver-500">
            <span>{formatPlays(track.plays)} plays</span>
            <span className="h-1 w-1 rounded-full bg-silver-600" />
            <span>{formatTime(track.duration)}</span>
            {track.mood && (
              <>
                <span className="h-1 w-1 rounded-full bg-silver-600" />
                <span>{track.mood}</span>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (active ? toggle() : playQueue(queue.length ? queue : [track], Math.max(0, queue.findIndex((item) => item.id === track.id)), 'ZUDO pick'))}
              className="focus-ring flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-950 shadow-[0_18px_40px_-18px_rgba(255,255,255,0.6)] transition-transform hover:scale-[1.02]"
            >
              {active && isPlaying ? 'Pause' : 'Play now'}
            </button>
            <LikeButton track={track} className="border border-white/10 bg-white/[0.04] text-silver-300" />
            <button
              type="button"
              onClick={() => openPicker(track)}
              aria-label="Add to playlist"
              className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-silver-300 transition-colors hover:text-white"
            >
              <ListPlus size={16} />
            </button>
            <span className="ml-1 hidden text-[0.58rem] uppercase tracking-[0.18em] text-silver-600 sm:block">
              Streamed from the open network
            </span>
          </div>
        </div>

        <div className="order-1 flex justify-center lg:order-2 lg:justify-end">
          <div className="relative">
            <div className="absolute inset-0 scale-110 rounded-full bg-violet-500/30 blur-[64px]" />
            <motion.div
              animate={{ rotate: isPlaying ? 360 : 0 }}
              transition={{ repeat: Infinity, duration: 40, ease: 'linear' }}
              className="ring-chrome relative h-[13.5rem] w-[13.5rem] rounded-full opacity-95 sm:h-[16rem] sm:w-[16rem]"
            >
              <div className="h-full w-full rounded-full bg-ink-950 p-[5px]">
                <Cover src={track.artwork} seed={track.id} label={track.title} className="h-full w-full" rounded="rounded-full" />
              </div>
            </motion.div>
            <div className="absolute -bottom-3 right-2 rounded-xl border border-white/10 bg-ink-950/70 px-2.5 py-1.5 text-[0.52rem] uppercase tracking-[0.18em] text-silver-300 backdrop-blur animate-float">
              {formatPlays(track.plays)} plays
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

export function HomeSkeleton() {
  return <TrackRowSkeleton count={6} />;
}
