import { motion } from 'framer-motion';
import { ArrowLeft, BadgeCheck, MapPin, Play, Shuffle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArtistCard, FollowButton } from '../components/Cards';
import { Cover } from '../components/Cover';
import { TrackRow, TrackRowSkeleton } from '../components/TrackRow';
import { Section } from '../components/Section';
import { apiGet } from '../lib/api';
import { formatPlays } from '../lib/format';
import type { Artist, Track } from '../lib/types';
import { usePlayer } from '../store/player';

interface ArtistPayload {
  artist: Artist | null;
  tracks: Track[];
  related: Artist[];
}

export function ArtistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ArtistPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bioOpen, setBioOpen] = useState(false);
  const playQueue = usePlayer((state) => state.playQueue);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setData(null);
    setError(null);
    setBioOpen(false);
    apiGet<ArtistPayload>(`/api/artists/${id}`)
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch(() => {
        if (!cancelled) setError('This artist could not be loaded from the network.');
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) {
    return (
      <div className="glass rounded-3xl px-6 py-16 text-center">
        <p className="font-display text-lg text-silver-100">{error}</p>
        <Link to="/" className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-ink-950">
          Back home
        </Link>
      </div>
    );
  }

  const artist = data?.artist;
  const tracks = data?.tracks ?? [];

  return (
    <div className="space-y-8 pb-4">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="focus-ring flex items-center gap-1.5 text-[0.62rem] uppercase tracking-[0.18em] text-silver-500 hover:text-white"
      >
        <ArrowLeft size={14} /> Back
      </button>

      <header className="relative overflow-hidden rounded-[2rem] border border-white/[0.07]">
        <div className="absolute inset-0">
          {artist?.cover ? (
            <img src={artist.cover} alt="" className="h-full w-full scale-105 object-cover opacity-45 blur-[2px]" />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(circle_at_20%_10%,rgba(139,92,246,0.5),transparent_60%),radial-gradient(circle_at_80%_60%,rgba(217,70,239,0.28),transparent_55%)]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,5,10,0.35),rgba(6,5,10,0.85)_62%,#06050a)]" />
          <div className="noise absolute inset-0" />
        </div>

        <div className="relative px-5 pb-6 pt-28 sm:px-8 sm:pt-36">
          <div className="flex flex-wrap items-end gap-5">
            <div className="relative">
              <div className="ring-chrome h-28 w-28 rounded-full shadow-glow-lg sm:h-36 sm:w-36">
                <div className="h-full w-full rounded-full bg-ink-950 p-[4px]">
                  <Cover src={artist?.avatar} seed={id ?? 'artist'} label={artist?.name} className="h-full w-full" rounded="rounded-full" />
                </div>
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[0.55rem] uppercase tracking-[0.3em] text-white/55">Artist</p>
              <h1 className="mt-1.5 flex items-center gap-2 font-display text-[1.8rem] font-semibold leading-none tracking-tight text-white sm:text-[2.6rem]">
                <span className="truncate">{artist?.name ?? 'Loading artist'}</span>
                {artist?.verified && <BadgeCheck size={22} className="shrink-0 text-violet-300" />}
              </h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[0.7rem] text-silver-400">
                {artist && <span className="text-silver-300">@{artist.handle}</span>}
                {artist && <span>{formatPlays(artist.followers)} followers</span>}
                {artist && <span>{artist.trackCount} tracks</span>}
                {artist?.location && (
                  <span className="flex items-center gap-1">
                    <MapPin size={11} /> {artist.location}
                  </span>
                )}
              </div>
            </div>
            {id && <FollowButton artistId={id} className="mb-1" />}
          </div>

          {artist?.bio && (
            <div className="mt-5 max-w-2xl">
              <p className={`text-xs leading-relaxed text-silver-400 ${bioOpen ? '' : 'line-clamp-2'}`}>{artist.bio}</p>
              {artist.bio.length > 160 && (
                <button type="button" onClick={() => setBioOpen((open) => !open)} className="mt-1 text-[0.62rem] uppercase tracking-[0.14em] text-violet-300 hover:text-violet-200">
                  {bioOpen ? 'Show less' : 'Read more'}
                </button>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={!tracks.length}
              onClick={() => playQueue(tracks, 0, artist?.name ?? 'Artist')}
              className="focus-ring flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-ink-950 transition-transform hover:scale-[1.02] disabled:opacity-40"
            >
              <Play size={14} fill="currentColor" strokeWidth={0} /> Play top tracks
            </button>
            <button
              type="button"
              disabled={!tracks.length}
              onClick={() => playQueue([...tracks].sort(() => Math.random() - 0.5), 0, `${artist?.name} · shuffle`)}
              className="focus-ring flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] px-4 py-2.5 text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-silver-300 hover:text-white disabled:opacity-40"
            >
              <Shuffle size={14} /> Shuffle
            </button>
          </div>
        </div>
      </header>

      <section>
        <h2 className="mb-3 px-1 font-display text-[1.15rem] font-semibold tracking-tight text-silver-100">Popular tracks</h2>
        {!data ? <TrackRowSkeleton count={7} /> : (
          <div className="space-y-0.5">
            {tracks.map((track, index) => (
              <TrackRow key={track.id} track={track} index={index} queue={tracks} context={artist?.name ?? 'Artist'} />
            ))}
          </div>
        )}
      </section>

      {data && data.related.length > 0 && (
        <Section title="Similar frequencies" subtitle="Artists orbiting the same sound">
          {data.related.map((related, index) => (
            <ArtistCard key={related.id} artist={related} index={index} />
          ))}
        </Section>
      )}

      {data && tracks.length === 0 && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass rounded-3xl px-6 py-10 text-center text-xs text-silver-500">
          No streamable tracks from this artist right now.
        </motion.p>
      )}
    </div>
  );
}
