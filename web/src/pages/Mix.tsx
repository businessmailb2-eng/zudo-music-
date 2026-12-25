import { motion } from 'framer-motion';
import { ArrowLeft, Play, Shuffle, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Cover } from '../components/Cover';
import { TrackRow, TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import { formatLongDuration } from '../lib/format';
import type { Mix, Track } from '../lib/types';
import { usePlayer } from '../store/player';

interface MixPayload {
  mix: Mix | null;
  tracks: Track[];
}

export function MixPage() {
  const { genre } = useParams<{ genre: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<MixPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const playQueue = usePlayer((state) => state.playQueue);

  useEffect(() => {
    if (!genre) return;
    let cancelled = false;
    setData(null);
    setError(null);
    apiGet<MixPayload>(`/api/mixes/${encodeURIComponent(genre)}`)
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError('That frequency is not broadcasting right now.');
      });
    return () => {
      cancelled = true;
    };
  }, [genre]);

  const tracks = data?.tracks ?? [];
  const mix = data?.mix;
  const accent = mix?.accent ?? '#a855f7';
  const total = tracks.reduce((sum, track) => sum + track.duration, 0);

  return (
    <div className="space-y-8 pb-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="focus-ring flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.18em] text-silver-500 hover:text-white"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <header className="relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-ink-900/60">
        <div className="absolute inset-0">
          {mix?.artwork && <img src={mix.artwork} alt="" className="h-full w-full scale-110 object-cover opacity-25 blur-xl" />}
          <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 20% 20%, ${accent}55, transparent 55%), linear-gradient(180deg, rgba(6,5,10,0.5), #06050a 85%)` }} />
          <div className="noise absolute inset-0" />
        </div>
        <div className="relative flex flex-col gap-6 p-5 sm:flex-row sm:items-end sm:p-8">
          <div className="relative shrink-0">
            <div className="absolute inset-0 scale-110 rounded-[1.5rem] blur-2xl" style={{ background: accent, opacity: 0.55 }} />
            <Cover src={mix?.artwork} seed={genre ?? 'mix'} label={mix?.title ?? genre} className="relative h-36 w-36 shadow-card sm:h-44 sm:w-44" rounded="rounded-[1.5rem]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[0.55rem] uppercase tracking-[0.26em] text-white/60">
              <Sparkles size={11} /> ZUDO prism mix
            </p>
            <h1 className="mt-2 font-display text-[1.9rem] font-semibold leading-none tracking-tight text-white sm:text-[2.8rem]">
              {mix?.title ?? genre}
            </h1>
            <p className="mt-2 text-[0.75rem] text-silver-400">
              {mix?.subtitle ?? 'Genre radio'} · {tracks.length} tracks · {formatLongDuration(total)}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!tracks.length}
                onClick={() => playQueue(tracks, 0, mix?.title ?? genre ?? 'Mix')}
                className="focus-ring flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink-950 transition-transform hover:scale-[1.02] disabled:opacity-40"
              >
                <Play size={14} fill="currentColor" strokeWidth={0} /> Play mix
              </button>
              <button
                type="button"
                disabled={!tracks.length}
                onClick={() => playQueue([...tracks].sort(() => Math.random() - 0.5), 0, `${mix?.title ?? genre} · shuffle`)}
                className="focus-ring flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-silver-300 hover:text-white disabled:opacity-40"
              >
                <Shuffle size={14} /> Shuffle
              </button>
              <Link to="/mixes" className="text-[0.62rem] uppercase tracking-[0.16em] text-silver-400 hover:text-white">
                All mixes →
              </Link>
            </div>
          </div>
        </div>
      </header>

      {error && <p className="rounded-2xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-xs text-rose-200">{error}</p>}

      {!data ? (
        <TrackRowSkeleton count={8} />
      ) : (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-0.5">
          {tracks.map((track, index) => (
            <TrackRow key={`${track.id}-${index}`} track={track} index={index} queue={tracks} context={mix?.title ?? genre ?? 'Mix'} />
          ))}
        </motion.div>
      )}
    </div>
  );
}
