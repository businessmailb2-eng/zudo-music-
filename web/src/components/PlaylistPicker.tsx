import { AnimatePresence, motion } from 'framer-motion';
import { Check, ListPlus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { ArtworkMosaic } from './Cover';
import { useLibrary } from '../store/library';
import { useUI } from '../store/ui';

export function PlaylistPicker() {
  const track = useUI((state) => state.pickerTrack);
  const close = useUI((state) => state.closePicker);
  const toast = useUI((state) => state.toast);
  const playlists = useLibrary((state) => state.playlists);
  const addToPlaylist = useLibrary((state) => state.addToPlaylist);
  const createPlaylist = useLibrary((state) => state.createPlaylist);
  const [name, setName] = useState('');
  const [addedTo, setAddedTo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async (playlistId: string, label: string) => {
    if (!track || busy) return;
    setBusy(true);
    try {
      await addToPlaylist(playlistId, [track.id]);
      setAddedTo(playlistId);
      toast(`Added to ${label}`, 'success');
      setTimeout(close, 380);
    } catch {
      toast('Could not add to playlist', 'error');
    } finally {
      setBusy(false);
    }
  };

  const createAndAdd = async () => {
    if (!track || !name.trim()) return;
    const playlist = await createPlaylist(name.trim());
    if (playlist) {
      await add(playlist.id, playlist.name);
      setName('');
    }
  };

  return (
    <AnimatePresence>
      {track && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          className="fixed inset-0 z-[70] grid place-items-end bg-ink-950/75 p-0 backdrop-blur-md sm:place-items-center sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            onClick={(event) => event.stopPropagation()}
            className="glass w-full max-w-md rounded-t-[1.75rem] p-5 shadow-dock sm:rounded-[1.75rem] sm:p-6"
            role="dialog"
            aria-label="Add to playlist"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[0.55rem] uppercase tracking-[0.24em] text-silver-500">Save track</p>
                <h2 className="mt-1 font-display text-lg font-semibold text-silver-100">Add to playlist</h2>
                <p className="mt-0.5 max-w-[20rem] truncate text-xs text-silver-500">{track.title} · {track.artistName}</p>
              </div>
              <button type="button" onClick={close} className="focus-ring grid h-8 w-8 place-items-center rounded-full text-silver-500 hover:text-white" aria-label="Close">
                <X size={17} />
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-ink-900/60 p-1.5 pl-3">
              <Plus size={15} className="text-silver-500" />
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void createAndAdd();
                }}
                placeholder="New playlist name"
                className="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-silver-100 outline-none placeholder:text-silver-600"
              />
              <button
                type="button"
                onClick={() => void createAndAdd()}
                disabled={!name.trim()}
                className="focus-ring rounded-xl bg-white px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-ink-950 disabled:opacity-40"
              >
                Create
              </button>
            </div>

            <div className="mt-3 max-h-[46vh] overflow-y-auto pr-1">
              {playlists.length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-silver-500">No playlists yet — name one above to start.</p>
              ) : (
                <ul className="space-y-1">
                  {playlists.map((playlist) => (
                    <li key={playlist.id}>
                      <button
                        type="button"
                        onClick={() => void add(playlist.id, playlist.name)}
                        disabled={busy}
                        className="focus-ring flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-white/[0.05]"
                      >
                        <ArtworkMosaic artworks={playlist.artworks} seed={playlist.id} className="h-10 w-10 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.8rem] text-silver-200">{playlist.name}</span>
                          <span className="block text-[0.62rem] text-silver-500">{playlist.trackCount} tracks</span>
                        </span>
                        {addedTo === playlist.id ? (
                          <Check size={16} className="text-violet-300" />
                        ) : (
                          <ListPlus size={16} className="text-silver-500" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
