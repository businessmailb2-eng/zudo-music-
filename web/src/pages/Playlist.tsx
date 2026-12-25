import { motion } from 'framer-motion';
import { ArrowLeft, Check, ListPlus, Pencil, Play, Shuffle, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArtworkMosaic, Cover } from '../components/Cover';
import { TrackRow, TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import { formatLongDuration } from '../lib/format';
import type { Playlist, Track } from '../lib/types';
import { useLibrary } from '../store/library';
import { usePlayer } from '../store/player';
import { useUI } from '../store/ui';

export function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [tracks, setTracks] = useState<Track[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const playQueue = usePlayer((state) => state.playQueue);
  const removeFromPlaylist = useLibrary((state) => state.removeFromPlaylist);
  const renamePlaylist = useLibrary((state) => state.renamePlaylist);
  const deletePlaylist = useLibrary((state) => state.deletePlaylist);
  const toast = useUI((state) => state.toast);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setTracks(null);
    setError(null);
    apiGet<{ playlist: Playlist; tracks: Track[] }>(`/api/library/playlists/${id}`)
      .then((data) => {
        if (cancelled) return;
        setPlaylist(data.playlist);
        setDraftName(data.playlist.name);
        setTracks(data.tracks);
      })
      .catch(() => {
        if (!cancelled) setError('This playlist could not be loaded.');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const totalMs = (tracks ?? []).reduce((sum, track) => sum + track.duration, 0);

  const saveName = async () => {
    if (!id || !playlist) return;
    const name = draftName.trim();
    setEditing(false);
    if (!name || name === playlist.name) return;
    await renamePlaylist(id, name);
    setPlaylist({ ...playlist, name });
    toast('Playlist renamed', 'success');
  };

  if (error) {
    return (
      <div className="glass rounded-3xl px-6 py-16 text-center">
        <p className="font-display text-lg text-silver-100">{error}</p>
        <Link to="/library" className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-950">
          Back to library
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-7 pb-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="focus-ring flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.18em] text-silver-500 hover:text-white"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <header className="relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[linear-gradient(135deg,rgba(40,30,64,0.9),rgba(12,10,20,0.95))] p-5 sm:p-7">
        <div className="pointer-events-none absolute -left-10 -top-16 h-52 w-52 rounded-full bg-violet-500/25 blur-[70px]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end">
          {tracks ? (
            <ArtworkMosaic artworks={playlist?.artworks ?? []} seed={id ?? 'playlist'} className="h-36 w-36 shrink-0 shadow-card sm:h-44 sm:w-44" />
          ) : (
            <div className="shimmer-bg h-36 w-36 shrink-0 rounded-2xl sm:h-44 sm:w-44" />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[0.55rem] uppercase tracking-[0.28em] text-silver-500">Playlist</p>
            {editing ? (
              <div className="mt-2 flex items-center gap-2">
                <input
                  autoFocus
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                  onBlur={() => void saveName()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void saveName();
                    if (event.key === 'Escape') setEditing(false);
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-violet-400/40 bg-ink-950/60 px-3 py-1.5 font-display text-2xl font-semibold text-white outline-none sm:text-3xl"
                />
                <button type="button" onClick={() => void saveName()} className="focus-ring grid h-9 w-9 place-items-center rounded-full bg-white text-ink-950" aria-label="Save name">
                  <Check size={16} />
                </button>
              </div>
            ) : (
              <h1 className="mt-2 flex items-start gap-2 font-display text-[1.8rem] font-semibold leading-none tracking-tight text-white sm:text-[2.6rem]">
                <span className="text-balance">{playlist?.name ?? 'Playlist'}</span>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label="Rename playlist"
                  className="focus-ring mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-silver-500 hover:text-white"
                >
                  <Pencil size={14} />
                </button>
              </h1>
            )}
            <p className="mt-2.5 text-[0.72rem] text-silver-500">
              {tracks?.length ?? 0} tracks · {formatLongDuration(totalMs)} · updated {playlist ? new Date(playlist.updatedAt).toLocaleDateString() : '—'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!tracks?.length}
                onClick={() => tracks && playQueue(tracks, 0, playlist?.name ?? 'Playlist')}
                className="focus-ring flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink-950 transition-transform hover:scale-[1.02] disabled:opacity-40"
              >
                <Play size={14} fill="currentColor" strokeWidth={0} /> Play
              </button>
              <button
                type="button"
                disabled={!tracks?.length}
                onClick={() => tracks && playQueue([...tracks].sort(() => Math.random() - 0.5), 0, `${playlist?.name} · shuffle`)}
                className="focus-ring flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-silver-300 hover:text-white disabled:opacity-40"
              >
                <Shuffle size={14} /> Shuffle
              </button>
              <Link
                to="/search"
                className="focus-ring flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-silver-300 hover:text-white"
              >
                <ListPlus size={14} /> Add tracks
              </Link>
              {id && (
                <button
                  type="button"
                  onClick={async () => {
                    await deletePlaylist(id);
                    toast('Playlist deleted');
                    navigate('/library');
                  }}
                  aria-label="Delete playlist"
                  className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-white/10 text-silver-500 hover:border-rose-400/40 hover:text-rose-300"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {!tracks ? (
        <TrackRowSkeleton count={6} />
      ) : tracks.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-3xl px-6 py-14 text-center">
          <Cover seed={id ?? 'empty'} label="ZUDO" className="mx-auto h-16 w-16" />
          <p className="mt-4 font-display text-lg text-silver-100">This playlist is waiting</p>
          <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-silver-500">
            Search the network or add tracks from any list menu to start shaping it.
          </p>
          <Link to="/search" className="mt-5 inline-flex rounded-full bg-white px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-950">
            Find tracks
          </Link>
        </motion.div>
      ) : (
        <div className="space-y-0.5">
          {tracks.map((track, index) => (
            <TrackRow
              key={track.id}
              track={track}
              index={index}
              queue={tracks}
              context={playlist?.name ?? 'Playlist'}
              onRemove={async () => {
                if (!id) return;
                await removeFromPlaylist(id, track.id);
                setTracks((current) => (current ? current.filter((item) => item.id !== track.id) : current));
                toast('Removed from playlist');
              }}
              removeLabel="Remove from playlist"
            />
          ))}
        </div>
      )}
    </div>
  );
}
