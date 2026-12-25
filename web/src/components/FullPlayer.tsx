import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ListMusic, Radio } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatPlays } from '../lib/format';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';
import { Cover } from './Cover';
import { IconButton, LikeButton } from './Controls';
import { TransportControls } from './PlayerDock';
import { Scrubber } from './Scrubber';
import { Visualizer } from './Visualizer';
import { VolumeControl } from './Volume';

export function FullPlayer() {
  const expanded = usePlayer((state) => state.expanded);
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const currentTime = usePlayer((state) => state.currentTime);
  const duration = usePlayer((state) => state.duration);
  const context = usePlayer((state) => state.context);
  const seek = usePlayer((state) => state.seek);
  const setExpanded = usePlayer((state) => state.setExpanded);
  const setQueueOpen = useUI((state) => state.setQueueOpen);
  const queueLength = usePlayer((state) => state.queue.length);
  const queue = usePlayer((state) => state.queue);
  const index = usePlayer((state) => state.index);
  const nextTrack = queue.length > 1 ? queue[(index + 1) % queue.length] : null;

  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [expanded, setExpanded]);

  return (
    <AnimatePresence>
      {expanded && current && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          className="fixed inset-0 z-50 overflow-hidden bg-ink-950"
          role="dialog"
          aria-modal="true"
          aria-label="Now playing"
        >
          <div className="absolute inset-0">
            {current.artwork ? (
              <img src={current.artwork} alt="" className="h-full w-full scale-125 object-cover opacity-30 blur-[90px] saturate-150" />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_30%_20%,rgba(139,92,246,0.5),transparent_60%)]" />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,5,10,0.72),rgba(6,5,10,0.9)_45%,#06050a)]" />
            <div className="noise absolute inset-0" />
          </div>

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 26 }}
            className="relative flex h-full flex-col"
          >
            <header className="flex items-center justify-between px-5 pb-2 pt-[calc(0.9rem+env(safe-area-inset-top))] sm:px-8">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close player"
                className="focus-ring flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2 text-[0.62rem] uppercase tracking-[0.2em] text-silver-300 backdrop-blur transition-colors hover:text-white"
              >
                <ChevronDown size={16} /> <span className="hidden sm:inline">Close</span>
              </button>
              <div className="text-center">
                <p className="text-[0.55rem] uppercase tracking-[0.3em] text-silver-500">Now playing</p>
                <p className="mt-1 max-w-[45vw] truncate text-[0.66rem] uppercase tracking-[0.18em] text-silver-300">
                  {context || 'ZUDO MUSIC'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQueueOpen(true)}
                aria-label="Open queue"
                className="focus-ring relative grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-silver-300 backdrop-blur transition-colors hover:text-white"
              >
                <ListMusic size={17} />
                {queueLength > 0 && (
                  <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-violet-500 px-1 text-[0.5rem] text-white">
                    {queueLength}
                  </span>
                )}
              </button>
            </header>

            <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pb-6 sm:gap-8 sm:px-8 lg:grid lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:px-16 xl:px-24">
              <div className="relative flex items-center justify-center">
                <div className="absolute h-[112%] w-[112%] rounded-full bg-violet-500/25 blur-[70px]" />
                <motion.div
                  animate={{ rotate: isPlaying ? 360 : 0 }}
                  transition={{ repeat: Infinity, duration: 34, ease: 'linear' }}
                  className="relative h-[min(64vw,17rem)] w-[min(64vw,17rem)] rounded-full lg:h-[22rem] lg:w-[22rem]"
                >
                  <div className="ring-chrome absolute inset-0 rounded-full opacity-90 shadow-glow-lg">
                    <div className="h-full w-full rounded-full bg-ink-900 p-[4px]">
                      <Cover
                        src={current.artwork}
                        seed={current.id}
                        label={current.title}
                        className="h-full w-full"
                        rounded="rounded-full"
                        showInitials={false}
                      />
                    </div>
                  </div>
                  <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle_at_center,transparent_0_3px,rgba(255,255,255,0.035)_3px_4px)]" />
                  <div className="absolute left-1/2 top-1/2 h-[14%] w-[14%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25 bg-ink-950">
                    <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-silver-400/70" />
                  </div>
                </motion.div>
                <div className="absolute -bottom-2 flex items-center gap-1.5 rounded-full border border-white/10 bg-ink-950/70 px-2.5 py-1 text-[0.52rem] uppercase tracking-[0.22em] text-silver-400 backdrop-blur">
                  <Radio size={10} className="text-violet-400" /> 256 kbps · ZUDO stream
                </div>
              </div>

              <div className="w-full max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  {current.genre && (
                    <span className="rounded-full border border-violet-400/30 bg-violet-500/10 px-2.5 py-1 text-[0.55rem] uppercase tracking-[0.18em] text-violet-200">
                      {current.genre}
                    </span>
                  )}
                  {current.mood && (
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[0.55rem] uppercase tracking-[0.18em] text-silver-400">
                      {current.mood}
                    </span>
                  )}
                  {current.plays > 0 && (
                    <span className="text-[0.6rem] uppercase tracking-[0.16em] text-silver-500">{formatPlays(current.plays)} plays</span>
                  )}
                </div>

                <h1 className="mt-3 text-balance font-display text-[1.7rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[2.9rem]">
                  {current.title}
                </h1>
                <div className="mt-3 flex items-center gap-3">
                  <Link
                    to={current.artistId ? `/artist/${current.artistId}` : '#'}
                    onClick={() => setExpanded(false)}
                    className="text-sm text-silver-300 underline-offset-4 transition-colors hover:text-violet-300 hover:underline"
                  >
                    {current.artistName}
                  </Link>
                  <LikeButton track={current} size={19} />
                </div>

                <div className="mt-7">
                  <Scrubber value={currentTime} max={duration} onChange={seek} showTimes />
                </div>

                <div className="mt-3 flex items-center justify-between gap-4">
                  <TransportControls size="lg" />
                  <div className="hidden sm:block">
                    <VolumeControl />
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-3">
                  <Visualizer active={isPlaying} bars={52} className="h-12 flex-1 opacity-80" />
                  <IconButton label="Queue" onClick={() => setQueueOpen(true)} className="shrink-0">
                    <ListMusic size={18} />
                  </IconButton>
                </div>
              </div>
            </div>

            {nextTrack && (
              <footer className="border-t border-white/[0.06] px-4 py-2.5 sm:px-8">
                <div className="mx-auto flex max-w-6xl items-center gap-3">
                  <span className="hidden text-[0.5rem] uppercase tracking-[0.24em] text-silver-600 sm:block">Up next</span>
                  <Cover src={nextTrack.artwork} seed={nextTrack.id} label={nextTrack.title} className="h-9 w-9 shrink-0" rounded="rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.72rem] text-silver-300">{nextTrack.title}</p>
                    <p className="truncate text-[0.6rem] text-silver-600">{nextTrack.artistName}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQueueOpen(true)}
                    className="focus-ring shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[0.55rem] uppercase tracking-[0.16em] text-silver-400 transition-colors hover:text-white"
                  >
                    Queue · {queueLength}
                  </button>
                </div>
              </footer>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
