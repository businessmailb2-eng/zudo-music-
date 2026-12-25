import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { ListPlus, ListStart, MoreHorizontal, Pause, Play, Radio, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatTime } from '../lib/format';
import type { Track } from '../lib/types';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';
import { Cover } from './Cover';
import { EqBars, IconButton, LikeButton, PlayButton } from './Controls';

interface TrackRowProps {
  track: Track;
  index: number;
  queue: Track[];
  context: string;
  onRemove?: () => void;
  removeLabel?: string;
  showPlays?: boolean;
  compact?: boolean;
}

export function TrackRow({ track, index, queue, context, onRemove, removeLabel = 'Remove', showPlays = true, compact }: TrackRowProps) {
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const isLoading = usePlayer((state) => state.isLoading);
  const playQueue = usePlayer((state) => state.playQueue);
  const playTrack = usePlayer((state) => state.playTrack);
  const addToQueue = usePlayer((state) => state.addToQueue);
  const playNext = usePlayer((state) => state.playNext);
  const openPicker = useUI((state) => state.openPicker);
  const toast = useUI((state) => state.toast);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const active = current?.id === track.id;
  const playing = active && isPlaying;

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const onActivate = () => {
    if (active) playTrack(track);
    else playQueue(queue.length ? queue : [track], index, context);
  };

  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, delay: Math.min(index * 0.014, 0.28) }}
      onDoubleClick={onActivate}
      className={clsx(
        'group relative grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-2xl px-2 py-2 transition-colors duration-300 sm:grid-cols-[30px_minmax(0,2.3fr)_minmax(0,1fr)_auto] sm:gap-3 sm:px-3',
        compact ? 'py-1.5' : 'py-2',
        active ? 'bg-violet-500/[0.12] ring-1 ring-inset ring-violet-400/20' : 'hover:bg-white/[0.045]',
      )}
    >
      <div className="grid place-items-center text-[0.72rem] font-medium tabular-nums text-silver-500">
        {playing ? (
          <EqBars active />
        ) : (
          <>
            <span className="group-hover:hidden">{active ? <EqBars active={false} /> : String(index + 1).padStart(2, '0')}</span>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Play ${track.title}`}
              className="hidden text-silver-100 group-hover:block"
            >
              ▶
            </button>
          </>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button type="button" onClick={onActivate} aria-label={`Play ${track.title}`} className="focus-ring group/art relative shrink-0 overflow-hidden rounded-xl">
          <Cover src={track.artwork} seed={track.id} label={track.title} className="h-10 w-10 sm:h-11 sm:w-11" rounded="rounded-xl" />
          <span className="absolute inset-0 grid place-items-center bg-ink-950/55 text-white opacity-0 transition-opacity group-hover/art:opacity-100">
            {playing ? <Pause size={15} fill="currentColor" strokeWidth={0} /> : <Play size={15} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onActivate}
            className={clsx('focus-ring block max-w-full truncate text-left text-[0.83rem] font-medium', active ? 'text-silver-100' : 'text-silver-200 group-hover:text-white')}
          >
            {track.title}
          </button>
          <Link
            to={track.artistId ? `/artist/${track.artistId}` : '#'}
            className="mt-0.5 block truncate text-[0.7rem] text-silver-500 transition-colors hover:text-violet-300"
          >
            {track.artistName}
          </Link>
        </div>
      </div>

      <div className="hidden min-w-0 items-center gap-2 sm:flex">
        {track.genre && (
          <span className="max-w-[9rem] truncate rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em] text-silver-500">
            {track.genre}
          </span>
        )}
        {showPlays && track.plays > 0 && (
          <span className="hidden truncate text-[0.7rem] text-silver-500 md:inline">{track.plays.toLocaleString()} plays</span>
        )}
      </div>

      <div className="flex items-center gap-1 justify-self-end">
        <span className="mr-1 hidden text-xs tabular-nums text-silver-500 sm:inline">{formatTime(track.duration)}</span>
        <LikeButton track={track} className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100" />
        <div className="relative" ref={menuRef}>
          <IconButton label="Track options" size="sm" onClick={() => setMenuOpen((open) => !open)}>
            <MoreHorizontal size={17} />
          </IconButton>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="glass absolute right-0 top-full z-40 mt-1 w-56 overflow-hidden rounded-2xl p-1.5 shadow-dock"
              >
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-silver-300 hover:bg-white/[0.06] hover:text-white"
                  onClick={() => {
                    playNext(track);
                    toast('Playing next', 'success');
                    setMenuOpen(false);
                  }}
                >
                  <ListStart size={15} /> Play next
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-silver-300 hover:bg-white/[0.06] hover:text-white"
                  onClick={() => {
                    addToQueue([track]);
                    toast('Added to queue', 'success');
                    setMenuOpen(false);
                  }}
                >
                  <ListPlus size={15} /> Add to queue
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-silver-300 hover:bg-white/[0.06] hover:text-white"
                  onClick={() => {
                    openPicker(track);
                    setMenuOpen(false);
                  }}
                >
                  <Radio size={15} /> Add to playlist
                </button>
                {onRemove && (
                  <button
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-rose-300/90 hover:bg-rose-500/10"
                    onClick={() => {
                      onRemove();
                      setMenuOpen(false);
                    }}
                  >
                    <Trash2 size={15} /> {removeLabel}
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}

export function TrackRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-2xl px-3 py-2.5">
          <div className="shimmer-bg h-3 w-4 rounded" />
          <div className="shimmer-bg h-11 w-11 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="shimmer-bg h-3 w-2/5 rounded" />
            <div className="shimmer-bg h-2.5 w-1/4 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PlayAllButton({ tracks, context, label = 'Play' }: { tracks: Track[]; context: string; label?: string }) {
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const playQueue = usePlayer((state) => state.playQueue);
  const toggle = usePlayer((state) => state.toggle);
  const activeInList = Boolean(current && tracks.some((track) => track.id === current.id));

  return (
    <div className="flex items-center gap-3">
      <PlayButton
        size="lg"
        playing={activeInList && isPlaying}
        onClick={() => (activeInList ? toggle() : playQueue(tracks, 0, context))}
      />
      <span className="text-xs uppercase tracking-hud text-silver-500">{label}</span>
    </div>
  );
}
