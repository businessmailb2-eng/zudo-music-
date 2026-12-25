import { Heart, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TrackRow } from '../components/TrackRow';
import { EmptyState } from './Library';
import { useLibrary } from '../store/library';
import { usePlayer } from '../store/player';

export function LikedPage() {
  const tracks = useLibrary((state) => state.likedTracks);
  const playQueue = usePlayer((state) => state.playQueue);
  const totalMs = tracks.reduce((sum, track) => sum + track.duration, 0);
  const totalLabel = totalMs > 3600 ? `${(totalMs / 3600).toFixed(1)} hr` : `${Math.round(totalMs / 60)} min`;

  return (
    <div className="space-y-7 pb-4">
      <header className="relative overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[linear-gradient(130deg,rgba(70,32,110,0.85),rgba(140,40,120,0.4)_55%,rgba(10,8,18,0.95))] p-6 sm:p-8">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-electric/30 blur-[80px]" />
        <div className="noise absolute inset-0" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/15 bg-white/10 text-white backdrop-blur">
              <Heart size={24} fill="currentColor" />
            </div>
            <p className="mt-4 text-[0.55rem] uppercase tracking-[0.28em] text-white/60">Collection</p>
            <h1 className="mt-1.5 font-display text-[2rem] font-semibold leading-none tracking-tight text-white sm:text-[2.8rem]">Liked tracks</h1>
            <p className="mt-2.5 text-[0.72rem] text-white/60">
              {tracks.length} track{tracks.length === 1 ? '' : 's'} · {totalLabel} · saved by you
            </p>
          </div>
          <button
            type="button"
            disabled={!tracks.length}
            onClick={() => playQueue(tracks, 0, 'Liked tracks')}
            className="focus-ring flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-950 transition-transform hover:scale-[1.02] disabled:opacity-50"
          >
            <Play size={15} fill="currentColor" strokeWidth={0} /> Play all
          </button>
        </div>
      </header>

      {tracks.length === 0 ? (
        <EmptyState
          icon={<Heart size={22} />}
          title="Your liked shelf is empty"
          body="Hit the heart on a track anywhere in ZUDO and it appears here, synced to your account."
          action={
            <Link to="/search" className="rounded-full bg-white px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-950">
              Find music
            </Link>
          }
        />
      ) : (
        <div className="space-y-0.5">
          {tracks.map((track, index) => (
            <TrackRow key={track.id} track={track} index={index} queue={tracks} context="Liked tracks" showPlays={false} />
          ))}
        </div>
      )}
    </div>
  );
}
