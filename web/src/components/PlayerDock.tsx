import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ChevronUp, ListMusic, Maximize2, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatTime } from '../lib/format';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';
import { Cover } from './Cover';
import { IconButton, LikeButton } from './Controls';
import { Scrubber } from './Scrubber';
import { VolumeControl } from './Volume';

function TransportControls({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const shuffle = usePlayer((state) => state.shuffle);
  const repeat = usePlayer((state) => state.repeat);
  const toggle = usePlayer((state) => state.toggle);
  const next = usePlayer((state) => state.next);
  const prev = usePlayer((state) => state.prev);
  const toggleShuffle = usePlayer((state) => state.toggleShuffle);
  const cycleRepeat = usePlayer((state) => state.cycleRepeat);

  const big = size === 'lg';
  const main = big ? 'h-16 w-16' : 'h-11 w-11';

  return (
    <div className={clsx('flex items-center justify-center', big ? 'gap-5' : 'gap-2')}>
      <IconButton label="Shuffle" active={shuffle} onClick={toggleShuffle} size={big ? 'md' : 'sm'} className="hidden sm:grid">
        <Shuffle size={big ? 19 : 16} />
      </IconButton>
      <IconButton label="Previous track" onClick={prev} size={big ? 'md' : 'sm'}>
        <SkipBack size={big ? 24 : 18} fill="currentColor" />
      </IconButton>
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        whileHover={{ scale: 1.05 }}
        onClick={toggle}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className={clsx(
          'relative grid shrink-0 place-items-center rounded-full text-ink-950 ring-1 ring-white/40',
          'bg-[linear-gradient(135deg,#fafaff_0%,#dedfe9_42%,#a78bfa_100%)] shadow-[0_14px_44px_-12px_rgba(139,92,246,0.9)]',
          main,
        )}
      >
        {isLoading ? (
          <span className="absolute inset-[3px] rounded-full border-2 border-ink-950/20 border-t-ink-950/80 animate-spin" />
        ) : isPlaying ? (
          <Pause size={big ? 26 : 18} fill="currentColor" strokeWidth={0} />
        ) : (
          <Play size={big ? 26 : 18} fill="currentColor" strokeWidth={0} className="ml-0.5" />
        )}
      </motion.button>
      <IconButton label="Next track" onClick={() => next()} size={big ? 'md' : 'sm'}>
        <SkipForward size={big ? 24 : 18} fill="currentColor" />
      </IconButton>
      <IconButton
        label={`Repeat ${repeat}`}
        active={repeat !== 'off'}
        onClick={cycleRepeat}
        size={big ? 'md' : 'sm'}
        className="hidden sm:grid"
      >
        {repeat === 'one' ? <Repeat1 size={big ? 19 : 16} /> : <Repeat size={big ? 19 : 16} />}
      </IconButton>
    </div>
  );
}

export function PlayerDock() {
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const currentTime = usePlayer((state) => state.currentTime);
  const duration = usePlayer((state) => state.duration);
  const seek = usePlayer((state) => state.seek);
  const toggle = usePlayer((state) => state.toggle);
  const next = usePlayer((state) => state.next);
  const setExpanded = usePlayer((state) => state.setExpanded);
  const restore = usePlayer((state) => state.restore);
  const queueLength = usePlayer((state) => state.queue.length);
  const setQueueOpen = useUI((state) => state.setQueueOpen);

  useEffect(() => {
    restore();
  }, [restore]);

  if (!current) return null;

  return (
    <>
      {/* Desktop dock */}
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 220, damping: 26 }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 hidden pb-5 pl-[100px] pr-6 md:block"
      >
        <div className="glass pointer-events-auto relative overflow-hidden rounded-[1.35rem] shadow-dock">
          <div
            className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,#8b5cf6,#d946ef_55%,#f4f5f8)] transition-[width] duration-300"
            style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(320px,1.35fr)_minmax(0,1fr)] items-center gap-4 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="focus-ring group relative shrink-0"
                aria-label="Open player"
              >
                <Cover src={current.artwork} seed={current.id} label={current.title} className="h-[52px] w-[52px]" rounded="rounded-xl" />
                <span className="absolute inset-0 grid place-items-center rounded-xl bg-ink-950/60 opacity-0 transition-opacity group-hover:opacity-100">
                  <ChevronUp size={18} className="text-white" />
                </span>
              </button>
              <div className="min-w-0">
                <button type="button" onClick={() => setExpanded(true)} className="focus-ring block max-w-full truncate text-left text-[0.83rem] font-medium text-silver-100 hover:text-white">
                  {current.title}
                </button>
                <div className="mt-0.5 flex items-center gap-2">
                  <Link to={`/artist/${current.artistId}`} className="block truncate text-[0.72rem] text-silver-500 hover:text-violet-300">
                    {current.artistName}
                  </Link>
                  {current.id.startsWith('dz:') && (
                    <a
                      href={`https://www.jiosaavn.com/search/${encodeURIComponent(`${current.title} ${current.artistName}`)}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="shrink-0 rounded-full border border-violet-400/30 px-1.5 py-0.5 text-[0.5rem] uppercase tracking-[0.12em] text-violet-200 transition-colors hover:border-violet-300/60 hover:text-white"
                    >
                      Full song ↗
                    </a>
                  )}
                </div>
              </div>
              <LikeButton track={current} className="ml-1 hidden lg:grid" />
            </div>

            <div className="flex flex-col items-center gap-1">
              <TransportControls />
              <div className="flex w-full items-center gap-2">
                <span className="w-9 text-right text-[0.62rem] tabular-nums text-silver-500">{formatTime(currentTime)}</span>
                <Scrubber value={currentTime} max={duration} onChange={seek} />
                <span className="w-9 text-[0.62rem] tabular-nums text-silver-500">{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-1">
              <VolumeControl className="hidden lg:block" />
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                className="focus-ring group relative grid h-10 w-10 place-items-center rounded-full text-silver-400 hover:bg-white/[0.07] hover:text-white"
                aria-label="Open queue"
                title="Queue"
              >
                <ListMusic size={18} />
                {queueLength > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-violet-500 px-1 text-[0.55rem] font-semibold text-white">
                    {queueLength}
                  </span>
                )}
              </button>
              <IconButton label="Expand player" onClick={() => setExpanded(true)}>
                <Maximize2 size={17} />
              </IconButton>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Mobile mini player */}
      <motion.div
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 28 }}
        className="fixed inset-x-2 bottom-[calc(4.35rem+var(--safe-bottom))] z-40 md:hidden"
      >
        <div className="glass relative overflow-hidden rounded-2xl shadow-dock">
          <div
            className="absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,#8b5cf6,#d946ef_55%,#f4f5f8)]"
            style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }}
          />
          <div className="flex items-center gap-3 px-2.5 py-2">
            <button type="button" onClick={() => setExpanded(true)} className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 text-left">
              <Cover src={current.artwork} seed={current.id} label={current.title} className="h-10 w-10 shrink-0" rounded="rounded-lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.78rem] font-medium text-silver-100">{current.title}</span>
                <span className="block truncate text-[0.65rem] text-silver-500">{current.artistName}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-ink-950"
            >
              {isPlaying ? <Pause size={16} fill="currentColor" strokeWidth={0} /> : <Play size={16} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => next()}
              aria-label="Next track"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-silver-300"
            >
              <SkipForward size={18} fill="currentColor" />
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}

export { TransportControls };
