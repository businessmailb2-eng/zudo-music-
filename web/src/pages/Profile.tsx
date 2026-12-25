import { Check, ExternalLink, Keyboard, LogOut, Pencil, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cover } from '../components/Cover';
import { useAuth } from '../store/auth';
import { useLibrary } from '../store/library';
import { useUI } from '../store/ui';

const SHORTCUTS = [
  ['Space', 'Play / pause'],
  ['⇧ →', 'Next track'],
  ['⇧ ←', 'Previous track'],
  ['→ / ←', 'Seek ±5s'],
  ['↑ / ↓', 'Volume'],
  ['F', 'Full player'],
  ['Q', 'Queue'],
  ['M', 'Mute'],
  ['S', 'Shuffle'],
  ['R', 'Repeat'],
  ['⌘K', 'Search'],
];

export function ProfilePage() {
  const user = useAuth((state) => state.user);
  const stats = useAuth((state) => state.stats);
  const updateName = useAuth((state) => state.updateName);
  const signOut = useAuth((state) => state.signOut);
  const openAuth = useUI((state) => state.openAuth);
  const toast = useUI((state) => state.toast);
  const likedTracks = useLibrary((state) => state.likedTracks);
  const playlists = useLibrary((state) => state.playlists);
  const follows = useLibrary((state) => state.follows);

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.displayName ?? '');

  useEffect(() => {
    setName(user?.displayName ?? '');
  }, [user?.displayName]);

  const save = async () => {
    const trimmed = name.trim();
    setEditing(false);
    if (!trimmed || trimmed === user?.displayName) return;
    await updateName(trimmed);
    toast('Profile updated', 'success');
  };

  return (
    <div className="space-y-6 pb-4">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[linear-gradient(130deg,rgba(35,26,58,0.9),rgba(10,8,18,0.96))] p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-violet-500/25 blur-[70px]" />
        <div className="noise absolute inset-0" />
        <div className="relative flex flex-wrap items-center gap-5">
          <div className="ring-chrome h-20 w-20 rounded-full sm:h-24 sm:w-24">
            <div className="grid h-full w-full place-items-center rounded-full bg-ink-950 p-[4px]">
              <span className="grid h-full w-full place-items-center rounded-full bg-[linear-gradient(150deg,#332a52,#161122)] font-display text-xl font-semibold uppercase tracking-wider text-violet-200">
                {user?.displayName?.slice(0, 2) ?? <UserRound size={22} />}
              </span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[0.55rem] uppercase tracking-[0.3em] text-silver-600">{user?.isGuest ? 'Guest listener' : 'ZUDO member'}</p>
            {editing ? (
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  autoFocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() => void save()}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void save();
                    if (event.key === 'Escape') setEditing(false);
                  }}
                  className="min-w-0 flex-1 rounded-xl border border-violet-400/40 bg-ink-950/60 px-3 py-1.5 font-display text-xl font-semibold text-white outline-none"
                />
                <button type="button" onClick={() => void save()} className="focus-ring grid h-8 w-8 place-items-center rounded-full bg-white text-ink-950" aria-label="Save name">
                  <Check size={15} />
                </button>
              </div>
            ) : (
              <h1 className="mt-1.5 flex items-center gap-2 font-display text-[1.7rem] font-semibold leading-none text-white sm:text-[2.1rem]">
                <span className="truncate">{user?.displayName ?? 'Listener'}</span>
                <button type="button" onClick={() => setEditing(true)} aria-label="Edit name" className="focus-ring grid h-7 w-7 place-items-center rounded-full text-silver-500 hover:text-white">
                  <Pencil size={13} />
                </button>
              </h1>
            )}
            <p className="mt-2 text-xs text-silver-500">{user?.email ?? 'Guest session · stored on this device'}</p>
          </div>
          {user?.isGuest ? (
            <button
              type="button"
              onClick={() => openAuth('register')}
              className="focus-ring flex items-center gap-2 rounded-full bg-[linear-gradient(120deg,#c4b5fd,#8b5cf6_45%,#d946ef)] px-5 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.14em] text-white shadow-glow"
            >
              <Sparkles size={14} /> Save my library
            </button>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 text-[0.58rem] uppercase tracking-[0.16em] text-violet-200">
              <ShieldCheck size={13} /> Signed in
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Liked tracks', value: stats?.likes ?? likedTracks.length },
          { label: 'Playlists', value: stats?.playlists ?? playlists.length },
          { label: 'Artists followed', value: stats?.artists ?? follows.length },
          { label: 'Tracks played', value: stats?.plays ?? 0 },
        ].map((item) => (
          <div key={item.label} className="glass rounded-2xl px-4 py-3.5">
            <p className="font-display text-xl font-semibold text-silver-100">{item.value}</p>
            <p className="mt-0.5 text-[0.55rem] uppercase tracking-[0.16em] text-silver-600">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-silver-100">
            <Keyboard size={16} className="text-violet-300" /> Keyboard, the fast way
          </h2>
          <p className="mt-1 text-[0.7rem] text-silver-500">ZUDO is built for the desktop power user and the pocket listener alike.</p>
          <div className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {SHORTCUTS.map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5">
                <kbd className="rounded-md border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[0.58rem] text-silver-300">{key}</kbd>
                <span className="truncate text-[0.58rem] text-silver-500">{label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass rounded-3xl p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold text-silver-100">About ZUDO</h2>
          <p className="mt-2 text-[0.7rem] leading-relaxed text-silver-500">
            ZUDO MUSIC is an open-source, ad-free streaming experience built on the Audius network — a decentralised,
            artist-owned catalogue of legally licensed music. No paid APIs, no tracking, no premium wall.
          </p>
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[0.65rem]">
              <span className="text-silver-500">Version</span>
              <span className="text-silver-300">1.0.0 · Prism</span>
            </div>
            <a
              href="https://audius.co"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[0.65rem] text-silver-400 transition-colors hover:text-white"
            >
              <span className="text-silver-500">Music network</span>
              <span className="flex items-center gap-1">
                Audius <ExternalLink size={11} />
              </span>
            </a>
            <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[0.65rem]">
              <span className="text-silver-500">Licensing</span>
              <span className="text-silver-300">Artist-owned / open</span>
            </div>
            <a
              href="/download/zudo.apk"
              className="flex items-center justify-between rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2 text-[0.65rem] text-violet-200 transition-colors hover:border-violet-400/50 hover:text-white"
            >
              <span className="text-violet-300/80">Android app</span>
              <span className="flex items-center gap-1">Download APK <ExternalLink size={11} /></span>
            </a>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <Link to="/liked" className="text-[0.62rem] uppercase tracking-[0.14em] text-violet-300 hover:text-violet-200">
              Liked tracks
            </Link>
            <span className="text-silver-700">·</span>
            <Link to="/library" className="text-[0.62rem] uppercase tracking-[0.14em] text-violet-300 hover:text-violet-200">
              Library
            </Link>
          </div>
        </div>
      </div>

      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <Cover seed="zudo" label="Zudo" className="h-10 w-10" rounded="rounded-xl" showInitials={false} />
          <div>
            <p className="text-[0.72rem] text-silver-300">Session</p>
            <p className="text-[0.62rem] text-silver-600">{user?.isGuest ? 'Guest — library lives in this browser' : 'Synced to your account'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="focus-ring flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-silver-400 transition-colors hover:border-rose-400/40 hover:text-rose-300"
        >
          <LogOut size={14} /> {user?.isGuest ? 'Reset session' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}
