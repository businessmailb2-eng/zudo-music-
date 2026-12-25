import { motion } from 'framer-motion';
import { Clock, Heart, ListMusic, Plus, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArtistCard, PlaylistCard, TrackCard } from '../components/Cards';
import { Chip } from '../components/Controls';
import { TrackRow, TrackRowSkeleton } from '../components/TrackRow';
import { apiGet } from '../lib/api';
import type { Track } from '../lib/types';
import { useAuth } from '../store/auth';
import { useLibrary } from '../store/library';
import { useUI } from '../store/ui';

const TABS = [
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'liked', label: 'Liked', icon: Heart },
  { id: 'artists', label: 'Artists', icon: UserRound },
  { id: 'history', label: 'History', icon: Clock },
] as const;

type TabId = (typeof TABS)[number]['id'];

export function LibraryPage() {
  const [tab, setTab] = useState<TabId>('playlists');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [history, setHistory] = useState<Track[] | null>(null);
  const stats = useAuth((state) => state.stats);
  const user = useAuth((state) => state.user);
  const playlists = useLibrary((state) => state.playlists);
  const likedTracks = useLibrary((state) => state.likedTracks);
  const follows = useLibrary((state) => state.follows);
  const createPlaylist = useLibrary((state) => state.createPlaylist);
  const toast = useUI((state) => state.toast);

  useEffect(() => {
    if (tab !== 'history') return;
    let cancelled = false;
    setHistory(null);
    apiGet<{ tracks: Track[] }>('/api/library/history')
      .then((data) => {
        if (!cancelled) setHistory(data.tracks);
      })
      .catch(() => {
        if (!cancelled) setHistory([]);
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const submit = async () => {
    if (!name.trim()) return;
    const playlist = await createPlaylist(name.trim());
    setName('');
    setCreating(false);
    if (playlist) toast('Playlist created', 'success');
  };

  return (
    <div className="space-y-7 pb-4">
      <header className="px-1">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[0.55rem] uppercase tracking-[0.3em] text-silver-600">Yours</p>
            <h1 className="mt-2 font-display text-[1.7rem] font-semibold tracking-tight text-white sm:text-[2.2rem]">
              Your <span className="chrome-text">library</span>
            </h1>
            <p className="mt-1.5 text-xs text-silver-500">
              {user?.isGuest ? 'Listening as a guest — sign in to sync everywhere.' : `Signed in as ${user?.email}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {[
              { label: 'Likes', value: stats?.likes ?? likedTracks.length },
              { label: 'Playlists', value: stats?.playlists ?? playlists.length },
              { label: 'Artists', value: stats?.artists ?? follows.length },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2 text-center">
                <p className="font-display text-base font-semibold text-silver-100">{item.value}</p>
                <p className="text-[0.52rem] uppercase tracking-[0.16em] text-silver-600">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="flex items-center gap-2">
        <div className="hide-scrollbar -mx-1 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,black_86%,transparent)] sm:gap-2 sm:[mask-image:none]">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`focus-ring flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.62rem] font-medium transition-all sm:px-3.5 sm:py-2 sm:text-[0.68rem] ${
              tab === id
                ? 'border-violet-400/40 bg-violet-500/15 text-silver-100 shadow-[0_0_24px_-12px_rgba(139,92,246,0.9)]'
                : 'border-white/[0.07] bg-white/[0.03] text-silver-400 hover:text-silver-200'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {creating ? (
            <div className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] pl-3 pr-1 py-1">
              <input
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void submit();
                  if (event.key === 'Escape') setCreating(false);
                }}
                placeholder="Playlist name"
                className="w-32 bg-transparent text-xs text-silver-100 outline-none placeholder:text-silver-600 sm:w-40"
              />
              <button type="button" onClick={() => void submit()} className="focus-ring rounded-full bg-white px-2.5 py-1 text-[0.58rem] font-semibold uppercase text-ink-950">
                Add
              </button>
              <button type="button" onClick={() => setCreating(false)} className="focus-ring grid h-6 w-6 place-items-center rounded-full text-silver-500" aria-label="Cancel">
                <X size={13} />
              </button>
            </div>
          ) : (
            <Chip onClick={() => setCreating(true)}>
              <span className="flex items-center gap-1.5">
                <Plus size={13} /> <span className="hidden sm:inline">New playlist</span>
              </span>
            </Chip>
          )}
        </div>
      </div>

      {tab === 'playlists' && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => setCreating(true)}
            className="focus-ring group flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.02] transition-colors hover:border-violet-400/40 hover:bg-violet-500/[0.06]"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-silver-400 transition-colors group-hover:text-violet-300">
              <Plus size={18} />
            </span>
            <span className="text-[0.68rem] uppercase tracking-[0.14em] text-silver-500">New playlist</span>
          </motion.button>
          {playlists.map((playlist, index) => (
            <PlaylistCard key={playlist.id} playlist={playlist} index={index} />
          ))}
        </div>
      )}

      {tab === 'liked' && (
        <div>
          {likedTracks.length === 0 ? (
            <EmptyState
              icon={<Heart size={22} />}
              title="No liked tracks yet"
              body="Tap the heart on any track and it lands here, ready for repeat listens."
              action={<Link to="/search" className="rounded-full bg-white px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-950">Find music</Link>}
            />
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-[0.62rem] uppercase tracking-[0.18em] text-silver-500">{likedTracks.length} tracks</p>
                <Link to="/liked" className="text-[0.62rem] uppercase tracking-[0.16em] text-violet-300 hover:text-violet-200">
                  Open full page →
                </Link>
              </div>
              <div className="space-y-0.5">
                {likedTracks.slice(0, 8).map((track, index) => (
                  <TrackRow key={track.id} track={track} index={index} queue={likedTracks} context="Liked tracks" showPlays={false} />
                ))}
              </div>
              <SectionMini tracks={likedTracks} title="From your likes" />
            </>
          )}
        </div>
      )}

      {tab === 'artists' && (
        <div>
          {follows.length === 0 ? (
            <EmptyState icon={<UserRound size={22} />} title="No followed artists" body="Follow the artists you love and their new drops will surface here." />
          ) : (
            <div className="flex flex-wrap gap-5">
              {follows.map((artist, index) => (
                <ArtistCard key={artist.id} artist={artist} index={index} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div>
          {!history ? (
            <TrackRowSkeleton count={7} />
          ) : history.length === 0 ? (
            <EmptyState icon={<Clock size={22} />} title="Nothing played yet" body="Your listening history builds here as you explore the ZUDO network." />
          ) : (
            <div className="space-y-0.5">
              {history.map((track, index) => (
                <TrackRow key={track.id} track={track} index={index} queue={history} context="History" showPlays={false} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SectionMini({ tracks, title }: { tracks: Track[]; title: string }) {
  return (
    <div className="mt-8">
      <h2 className="mb-3 px-1 font-display text-[1.1rem] font-semibold text-silver-100">{title}</h2>
      <div className="hide-scrollbar flex gap-3.5 overflow-x-auto pb-2">
        {tracks.slice(0, 12).map((track, index) => (
          <TrackCard key={track.id} track={track} queue={tracks} context={title} index={index} />
        ))}
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="glass rounded-3xl px-6 py-14 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-violet-500/10 text-violet-300">{icon}</div>
      <p className="mt-4 font-display text-lg text-silver-100">{title}</p>
      <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-silver-500">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

