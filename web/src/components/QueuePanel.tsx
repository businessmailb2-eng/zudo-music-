import { AnimatePresence, motion } from 'framer-motion';
import { Play, Trash2, X } from 'lucide-react';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';
import { Cover } from './Cover';
import { EqBars, IconButton } from './Controls';

export function QueuePanel() {
  const open = useUI((state) => state.queueOpen);
  const setQueueOpen = useUI((state) => state.setQueueOpen);
  const queue = usePlayer((state) => state.queue);
  const index = usePlayer((state) => state.index);
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const playQueue = usePlayer((state) => state.playQueue);
  const removeFromQueue = usePlayer((state) => state.removeFromQueue);
  const clearQueue = usePlayer((state) => state.clearQueue);
  const context = usePlayer((state) => state.context);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQueueOpen(false)}
            className="fixed inset-0 z-[55] bg-ink-950/70 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="glass fixed inset-y-0 right-0 z-[60] flex w-full flex-col sm:w-[400px] sm:rounded-l-[1.6rem]"
            aria-label="Queue"
          >
            <header className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
              <div>
                <p className="text-[0.55rem] uppercase tracking-[0.26em] text-silver-500">Up next</p>
                <h2 className="mt-1 font-display text-lg font-semibold text-silver-100">Queue</h2>
                {context && <p className="mt-0.5 truncate text-[0.68rem] text-silver-500">{context}</p>}
              </div>
              <div className="flex items-center gap-1">
                {queue.length > 0 && (
                  <IconButton label="Clear queue" size="sm" onClick={clearQueue}>
                    <Trash2 size={16} />
                  </IconButton>
                )}
                <IconButton label="Close queue" size="sm" onClick={() => setQueueOpen(false)}>
                  <X size={18} />
                </IconButton>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-2.5 py-3">
              {queue.length === 0 ? (
                <div className="mt-16 text-center">
                  <p className="font-display text-sm text-silver-300">Nothing queued</p>
                  <p className="mx-auto mt-1.5 max-w-[16rem] text-xs text-silver-500">
                    Play a mix or add tracks from anywhere in ZUDO to build your queue.
                  </p>
                </div>
              ) : (
                <ul className="space-y-0.5">
                  {queue.map((track, position) => {
                    const active = current?.id === track.id;
                    return (
                      <li key={`${track.id}-${position}`}>
                        <div
                          className={`group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors ${
                            active ? 'bg-violet-500/15' : 'hover:bg-white/[0.05]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => playQueue(queue, position, context)}
                            className="focus-ring flex min-w-0 flex-1 items-center gap-2.5 text-left"
                          >
                            <Cover src={track.artwork} seed={track.id} label={track.title} className="h-9 w-9 shrink-0" rounded="rounded-lg" />
                            <span className="min-w-0">
                              <span className={`block truncate text-[0.78rem] ${active ? 'text-violet-200' : 'text-silver-200'}`}>
                                {track.title}
                              </span>
                              <span className="block truncate text-[0.64rem] text-silver-500">{track.artistName}</span>
                            </span>
                          </button>
                          {active ? (
                            <EqBars active={isPlaying} className="shrink-0" />
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => playQueue(queue, position, context)}
                                aria-label={`Play ${track.title}`}
                                className="hidden text-silver-400 group-hover:block"
                              >
                                <Play size={14} fill="currentColor" strokeWidth={0} />
                              </button>
                              <IconButton
                                label="Remove from queue"
                                size="sm"
                                onClick={() => removeFromQueue(track.id)}
                                className="opacity-0 group-hover:opacity-100"
                              >
                                <X size={14} />
                              </IconButton>
                            </>
                          )}
                          <span className="w-6 shrink-0 text-right text-[0.58rem] tabular-nums text-silver-600">
                            {index === position ? '•' : ''}
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <footer className="border-t border-white/[0.06] px-5 py-3 text-[0.6rem] uppercase tracking-[0.18em] text-silver-600">
              {queue.length} track{queue.length === 1 ? '' : 's'} · ZUDO queue
            </footer>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
