import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ArrowUpRight, BadgeCheck, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatPlays } from '../lib/format';
import type { Artist, Mix, Playlist, Track } from '../lib/types';
import { useLibrary } from '../store/library';
import { usePlayer } from '../store/player';
import { ArtworkMosaic, Cover } from './Cover';

export function TrackCard({ track, queue, context, index = 0 }: { track: Track; queue: Track[]; context: string; index?: number }) {
  const current = usePlayer((state) => state.current);
  const isPlaying = usePlayer((state) => state.isPlaying);
  const playQueue = usePlayer((state) => state.playQueue);
  const playTrack = usePlayer((state) => state.playTrack);
  const active = current?.id === track.id && isPlaying;
  const isPreview = track.id.startsWith('dz:');

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
      className="group w-[9.5rem] shrink-0 sm:w-[11rem]"
    >
      <button
        type="button"
        onClick={() => (current?.id === track.id ? playTrack(track) : playQueue(queue.length ? queue : [track], Math.max(0, queue.findIndex((t) => t.id === track.id)), context))}
        className="focus-ring relative block w-full overflow-hidden rounded-2xl text-left"
        aria-label={`Play ${track.title}`}
      >
        <Cover src={track.artwork} seed={track.id} label={track.title} className="aspect-square w-full" rounded="rounded-2xl" />
        {isPreview && (
          <span className="absolute left-2 top-2 rounded-full border border-white/25 bg-violet-500/80 px-2 py-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">
            30s
          </span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950/75 via-transparent to-transparent opacity-70 transition-opacity group-hover:opacity-95" />
        <span className="absolute inset-x-2 bottom-2 flex items-center justify-between">
          <span
            className={clsx(
              'grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink-950 shadow-lg transition-all duration-300',
              active ? 'opacity-100' : 'translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100',
            )}
          >
            {active ? <Pause size={14} fill="currentColor" strokeWidth={0} /> : <Play size={15} fill="currentColor" strokeWidth={0} className="ml-0.5" />}
          </span>
          {track.genre && (
            <span className="rounded-full bg-black/45 px-2 py-0.5 text-[0.55rem] uppercase tracking-[0.14em] text-white/70 backdrop-blur">
              {track.genre.split('/')[0]}
            </span>
          )}
        </span>
      </button>
      <p className="mt-2.5 line-clamp-1 text-[0.83rem] font-medium text-silver-200 transition-colors group-hover:text-white">{track.title}</p>
      <Link
        to={track.artistId ? `/artist/${track.artistId}` : '#'}
        className="mt-0.5 block line-clamp-1 text-[0.72rem] text-silver-500 transition-colors hover:text-violet-300"
      >
        {track.artistName}
      </Link>
      {isPreview && (
        <a
          href={`https://www.jiosaavn.com/search/${encodeURIComponent(`${track.title} ${track.artistName}`)}`}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-0.5 inline-flex items-center gap-1 text-[0.6rem] uppercase tracking-[0.12em] text-silver-600 transition-colors hover:text-violet-300"
        >
          Full song <ArrowUpRight size={10} />
        </a>
      )}
    </motion.article>
  );
}

export function ArtistCard({ artist, index = 0 }: { artist: Artist; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3) }}
      className="group w-[8rem] shrink-0 text-center sm:w-[9rem]"
    >
      <Link to={`/artist/${artist.id}`} className="focus-ring block rounded-full">
        <div className="relative mx-auto h-[6.6rem] w-[6.6rem] rounded-full sm:h-[7.6rem] sm:w-[7.6rem]">
          <div className="ring-chrome h-full w-full rounded-full opacity-70 transition-opacity duration-500 group-hover:opacity-100">
            <div className="h-full w-full overflow-hidden rounded-full bg-ink-900 p-[3px]">
              <Cover src={artist.avatar} seed={artist.id} label={artist.name} className="h-full w-full" rounded="rounded-full" />
            </div>
          </div>
          <span className="absolute -right-0.5 bottom-1 grid h-7 w-7 place-items-center rounded-full bg-violet-500 text-white opacity-0 shadow-glow transition-all duration-300 group-hover:opacity-100">
            <Play size={12} fill="currentColor" strokeWidth={0} />
          </span>
        </div>
      </Link>
      <Link to={`/artist/${artist.id}`} className="mt-3 flex items-center justify-center gap-1 text-[0.82rem] font-medium text-silver-200 hover:text-white">
        <span className="truncate">{artist.name}</span>
        {artist.verified && <BadgeCheck size={13} className="shrink-0 text-violet-400" />}
      </Link>
      <p className="mt-0.5 text-[0.66rem] uppercase tracking-[0.14em] text-silver-500">
        {artist.followers > 0 ? `${formatPlays(artist.followers)} fans` : 'Artist'}
      </p>
    </motion.div>
  );
}

export function MixCard({ mix, index = 0 }: { mix: Mix; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.35) }}
      className="w-[15rem] shrink-0 sm:w-[18rem]"
    >
      <Link to={`/mix/${encodeURIComponent(mix.genre)}`} className="focus-ring group relative block aspect-[1/1] overflow-hidden rounded-[1.6rem]">
        <Cover src={mix.artwork} seed={mix.id} label={mix.title} className="absolute inset-0 h-full w-full" rounded="rounded-[1.6rem]" showInitials={false} />
        <div className="absolute inset-0 bg-[linear-gradient(150deg,rgba(6,5,10,0.15)_0%,rgba(6,5,10,0.55)_55%,rgba(6,5,10,0.94)_100%)]" />
        <div
          className="absolute -bottom-14 -right-10 h-40 w-40 rounded-full blur-3xl transition-all duration-700 group-hover:scale-125"
          style={{ background: mix.accent, opacity: 0.55 }}
        />
        <div className="absolute inset-0 rounded-[1.6rem] ring-1 ring-inset ring-white/10" />
        <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between text-[0.55rem] uppercase tracking-[0.24em] text-white/55">
            <span>ZUDO PRISM</span>
            <span className="tabular-nums">{String(index + 1).padStart(2, '0')}</span>
          </div>
          <div>
            <p className="text-[0.58rem] uppercase tracking-[0.22em] text-white/45">{mix.genre}</p>
            <h3 className="mt-1.5 font-display text-[1.45rem] font-semibold leading-[1.05] text-white sm:text-[1.75rem]">{mix.title}</h3>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-[0.7rem] text-silver-400">{mix.subtitle}</p>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/90 text-ink-950 opacity-0 transition-all duration-300 group-hover:opacity-100">
                <Play size={14} fill="currentColor" strokeWidth={0} className="ml-0.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function PlaylistCard({ playlist, index = 0 }: { playlist: Playlist; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3) }}
      className="group w-full"
    >
      <Link to={`/playlist/${playlist.id}`} className="focus-ring block">
        <div className="relative">
          <ArtworkMosaic artworks={playlist.artworks} seed={playlist.id} className="aspect-square w-full" />
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-ink-950/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <p className="mt-2.5 line-clamp-1 text-[0.83rem] font-medium text-silver-200 group-hover:text-white">{playlist.name}</p>
        <p className="mt-0.5 text-[0.7rem] text-silver-500">{playlist.trackCount} tracks</p>
      </Link>
    </motion.div>
  );
}

export function FollowButton({ artistId, className }: { artistId: string; className?: string }) {
  const following = useLibrary((state) => state.followedIds.has(artistId));
  const toggleFollow = useLibrary((state) => state.toggleFollow);
  return (
    <button
      type="button"
      onClick={() => void toggleFollow(artistId)}
      className={clsx(
        'focus-ring rounded-full px-5 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] transition-all duration-300',
        following
          ? 'border border-white/15 text-silver-300 hover:border-rose-400/40 hover:text-rose-300'
          : 'bg-white text-ink-950 hover:bg-violet-200',
        className,
      )}
    >
      {following ? 'Following' : 'Follow'}
    </button>
  );
}
