import clsx from 'clsx';
import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { useLibrary } from '../store/library';
import { useUI } from '../store/ui';
import type { Track } from '../lib/types';

export function IconButton({
  children,
  onClick,
  label,
  active,
  className,
  size = 'md',
}: {
  children: ReactNode;
  onClick?: (event: React.MouseEvent) => void;
  label: string;
  active?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dimensions = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={clsx(
        'focus-ring grid place-items-center rounded-full transition-all duration-300',
        dimensions,
        active
          ? 'bg-violet-500/20 text-violet-300 shadow-[0_0_22px_-6px_rgba(139,92,246,0.9)]'
          : 'text-silver-400 hover:bg-white/[0.07] hover:text-silver-100 active:scale-95',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PlayButton({ playing, loading, onClick, size = 'md' }: { playing: boolean; loading?: boolean; onClick: () => void; size?: 'sm' | 'md' | 'lg' }) {
  const dimensions = size === 'sm' ? 'h-10 w-10' : size === 'lg' ? 'h-16 w-16' : 'h-12 w-12';
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 24 : 18;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      whileHover={{ scale: 1.04 }}
      onClick={onClick}
      aria-label={playing ? 'Pause' : 'Play'}
      className={clsx(
        'focus-ring relative grid place-items-center rounded-full text-ink-950',
        'bg-[linear-gradient(135deg,#f7f7fb_0%,#d9dbe6_40%,#a78bfa_100%)]',
        'shadow-[0_10px_36px_-10px_rgba(139,92,246,0.85)] ring-1 ring-white/40',
        dimensions,
      )}
    >
      <span className="absolute inset-[2px] rounded-full bg-[linear-gradient(150deg,rgba(255,255,255,0.9),rgba(255,255,255,0.15))] opacity-60" />
      {loading ? (
        <Loader2 size={iconSize} className="relative animate-spin" strokeWidth={2.4} />
      ) : playing ? (
        <Pause size={iconSize} className="relative" strokeWidth={2.6} fill="currentColor" />
      ) : (
        <Play size={iconSize} className="relative ml-0.5" strokeWidth={2.6} fill="currentColor" />
      )}
    </motion.button>
  );
}

export function LikeButton({ track, size = 18, className }: { track: Track; size?: number; className?: string }) {
  const liked = useLibrary((state) => state.likedIds.has(track.id));
  const toggleLike = useLibrary((state) => state.toggleLike);
  const toast = useUI((state) => state.toast);

  return (
    <button
      type="button"
      aria-label={liked ? 'Remove from Liked' : 'Save to Liked'}
      title={liked ? 'Remove from Liked' : 'Save to Liked'}
      onClick={async (event) => {
        event.stopPropagation();
        const next = await toggleLike(track);
        toast(next ? 'Saved to Liked' : 'Removed from Liked', next ? 'success' : 'default');
      }}
      className={clsx(
        'focus-ring grid h-9 w-9 place-items-center rounded-full transition-all duration-300',
        liked ? 'text-electric' : 'text-silver-500 hover:text-silver-200',
        className,
      )}
    >
      <motion.span animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
        <Heart size={size} strokeWidth={2} fill={liked ? 'currentColor' : 'none'} />
      </motion.span>
    </button>
  );
}

export function EqBars({ active, className }: { active: boolean; className?: string }) {
  return (
    <span className={clsx('inline-flex h-4 items-end gap-[2px]', className)} aria-hidden>
      {[0, 1, 2, 3].map((bar) => (
        <span
          key={bar}
          className={clsx('w-[3px] origin-bottom rounded-full bg-gradient-to-t from-violet-500 to-electric', active && 'animate-eq')}
          style={{ height: `${[9, 14, 7, 12][bar]}px`, animationDelay: `${bar * 0.14}s`, animationDuration: '0.85s' }}
        />
      ))}
    </span>
  );
}

export function Chip({
  children,
  active,
  onClick,
}: {
  children: ReactNode;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'focus-ring whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium tracking-wide transition-all duration-300',
        active
          ? 'border-violet-400/50 bg-violet-500/20 text-silver-100 shadow-[0_0_24px_-10px_rgba(139,92,246,0.9)]'
          : 'border-white/[0.07] bg-white/[0.03] text-silver-400 hover:border-white/20 hover:text-silver-100',
      )}
    >
      {children}
    </button>
  );
}
