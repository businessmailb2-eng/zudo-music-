import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiPost, apiUrl } from '../lib/api';
import type { Track } from '../lib/types';
import { useUI } from './ui';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  queue: Track[];
  index: number;
  current: Track | null;
  context: string;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  expanded: boolean;
  error: string | null;
  playQueue: (tracks: Track[], startIndex?: number, context?: string) => void;
  playTrack: (track: Track, context?: string) => void;
  toggle: () => void;
  next: (auto?: boolean) => void;
  prev: () => void;
  seek: (seconds: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  addToQueue: (tracks: Track[]) => void;
  playNext: (track: Track) => void;
  removeFromQueue: (trackId: string) => void;
  clearQueue: () => void;
  setExpanded: (expanded: boolean) => void;
  restore: () => void;
}

const audio: HTMLAudioElement | null = typeof window !== 'undefined' ? new Audio() : null;
if (audio) {
  audio.preload = 'metadata';
  audio.volume = 0.8;
}

let analyser: AnalyserNode | null = null;
export const getAnalyser = () => analyser;

function ensureAnalyser() {
  if (!audio || analyser) return;
  const Ctor: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  try {
    const context = new Ctor();
    const source = context.createMediaElementSource(audio);
    analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;
    source.connect(analyser);
    analyser.connect(context.destination);
    void context.resume();
  } catch {
    analyser = null;
  }
}

let sessionStart = 0;
let sessionTrack: string | null = null;
let reported = false;
let errorSkips = 0;

function startSession(trackId: string) {
  if (sessionTrack && sessionTrack !== trackId) flushSession(0);
  sessionTrack = trackId;
  sessionStart = Date.now();
  reported = false;
}

function flushSession(msOverride?: number) {
  if (!sessionTrack || !sessionStart) return;
  const played = msOverride ?? Date.now() - sessionStart;
  if (played > 8000 || reported) {
    void apiPost('/api/library/plays', { trackId: sessionTrack, msPlayed: Math.round(played) }).catch(() => undefined);
  }
  sessionStart = 0;
  reported = false;
}

function mediaSession(track: Track) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artistName,
      album: 'ZUDO MUSIC',
      artwork: track.artwork
        ? [
            { src: track.artwork, sizes: '480x480', type: 'image/jpeg' },
            { src: track.artwork, sizes: '512x512', type: 'image/jpeg' },
          ]
        : [],
    });
  } catch {
    /* MediaMetadata unsupported */
  }
}

export const usePlayer = create<PlayerState>()(
  persist(
    (set, get) => {
      const load = (track: Track, autoplay = true) => {
        if (!audio) return;
        startSession(track.id);
        set({
          current: track,
          currentTime: 0,
          duration: track.duration || 0,
          isLoading: true,
          error: null,
        });
        audio.src = apiUrl(track.streamUrl);
        mediaSession(track);
        if (autoplay) {
          ensureAnalyser();
          void audio
            .play()
            .then(() => {
              set({ isPlaying: true });
              errorSkips = 0;
            })
            .catch(() => {
              set({ isPlaying: false, isLoading: false, error: 'Tap play to start the music' });
            });
        }
      };

      const advance = (direction: 1 | -1, auto = false) => {
        const { queue, index, shuffle, repeat } = get();
        if (!queue.length) return;
        let target = index + direction;
        if (shuffle && queue.length > 1) {
          do {
            target = Math.floor(Math.random() * queue.length);
          } while (target === index);
        } else if (target < 0) {
          target = repeat === 'all' ? queue.length - 1 : 0;
        } else if (target >= queue.length) {
          if (auto && repeat === 'off') {
            set({ isPlaying: false, isLoading: false });
            audio?.pause();
            return;
          }
          target = 0;
        }
        const track = queue[target];
        if (!track) return;
        set({ index: target });
        load(track, true);
      };

      return {
        queue: [],
        index: 0,
        current: null,
        context: '',
        isPlaying: false,
        isLoading: false,
        currentTime: 0,
        duration: 0,
        volume: 0.8,
        muted: false,
        shuffle: false,
        repeat: 'off',
        expanded: false,
        error: null,

        playQueue: (tracks, startIndex = 0, context = '') => {
          const clean = tracks.filter((track, i, arr) => track && arr.findIndex((t) => t.id === track.id) === i);
          if (!clean.length) return;
          const safeIndex = Math.min(Math.max(startIndex, 0), clean.length - 1);
          set({ queue: clean, index: safeIndex, context });
          load(clean[safeIndex], true);
        },

        playTrack: (track, context = '') => {
          const { current, isPlaying } = get();
          if (current?.id === track.id) {
            get().toggle();
            return;
          }
          set({ queue: [track], index: 0, context });
          load(track, true);
        },

        toggle: () => {
          if (!audio) return;
          if (!get().current) return;
          if (audio.paused) {
            ensureAnalyser();
            void audio
              .play()
              .then(() => set({ isPlaying: true, error: null }))
              .catch(() => set({ error: 'Playback was blocked by the browser' }));
          } else {
            audio.pause();
            set({ isPlaying: false });
          }
        },

        next: (auto = false) => advance(1, auto),
        prev: () => {
          if (audio && audio.currentTime > 3) {
            audio.currentTime = 0;
            set({ currentTime: 0 });
            return;
          }
          advance(-1);
        },

        seek: (seconds) => {
          if (!audio) return;
          const safe = Math.min(Math.max(seconds, 0), get().duration || 0);
          audio.currentTime = safe;
          set({ currentTime: safe });
        },

        setVolume: (value) => {
          const volume = Math.min(Math.max(value, 0), 1);
          if (audio) audio.volume = volume;
          set({ volume, muted: volume === 0 });
          if (volume > 0) {
            audio && (audio.muted = false);
            set({ muted: false });
          }
        },

        toggleMute: () => {
          const muted = !get().muted;
          if (audio) audio.muted = muted;
          set({ muted });
        },

        toggleShuffle: () => set({ shuffle: !get().shuffle }),

        cycleRepeat: () => {
          const order: RepeatMode[] = ['off', 'all', 'one'];
          const nextMode = order[(order.indexOf(get().repeat) + 1) % order.length];
          set({ repeat: nextMode });
        },

        addToQueue: (tracks) => {
          const existing = new Set(get().queue.map((t) => t.id));
          const additions = tracks.filter((t) => t && !existing.has(t.id));
          if (!additions.length) return;
          set({ queue: [...get().queue, ...additions] });
        },

        playNext: (track) => {
          const queue = get().queue.filter((t) => t.id !== track.id);
          const insertAt = Math.min(get().index + 1, queue.length);
          queue.splice(insertAt, 0, track);
          set({ queue });
        },

        removeFromQueue: (trackId) => {
          const { queue, index } = get();
          const position = queue.findIndex((t) => t.id === trackId);
          if (position === -1) return;
          const nextQueue = queue.filter((t) => t.id !== trackId);
          const nextIndex = position < index ? index - 1 : index;
          set({ queue: nextQueue, index: Math.max(0, nextIndex) });
          if (position === index) {
            const track = nextQueue[Math.min(nextIndex, nextQueue.length - 1)];
            if (track) {
              set({ index: Math.min(nextIndex, nextQueue.length - 1) });
              load(track, get().isPlaying);
            } else {
              if (audio) audio.pause();
              set({ isPlaying: false, current: null });
            }
          }
        },

        clearQueue: () => {
          if (audio) {
            audio.pause();
            audio.removeAttribute('src');
          }
          flushSession();
          set({ queue: [], index: 0, current: null, isPlaying: false, currentTime: 0, duration: 0, context: '' });
        },

        setExpanded: (expanded) => set({ expanded }),

        restore: () => {
          const { current, volume, muted } = get();
          if (!audio || !current) return;
          audio.volume = volume;
          audio.muted = muted;
          if (!audio.src) {
            audio.src = apiUrl(current.streamUrl);
            audio.load();
            set({ duration: current.duration, currentTime: 0 });
            mediaSession(current);
          }
        },
      };
    },
    {
      name: 'zudo.player',
      partialize: (state) => ({
        queue: state.queue,
        index: state.index,
        current: state.current,
        context: state.context,
        volume: state.volume,
        muted: state.muted,
        shuffle: state.shuffle,
        repeat: state.repeat,
      }),
    },
  ),
);

if (audio) {
  audio.addEventListener('timeupdate', () => {
    const state = usePlayer.getState();
    usePlayer.setState({ currentTime: audio.currentTime, duration: audio.duration || state.duration });
    if (!reported && audio.currentTime > 12) {
      reported = true;
      flushSession((audio.currentTime || 0) * 1000 - 2000);
    }
  });

  audio.addEventListener('loadedmetadata', () => {
    usePlayer.setState({ duration: audio.duration || usePlayer.getState().duration, isLoading: false });
  });

  audio.addEventListener('playing', () => {
    errorSkips = 0;
    usePlayer.setState({ isPlaying: true, isLoading: false, error: null });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
  });

  audio.addEventListener('pause', () => {
    usePlayer.setState({ isPlaying: false });
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  });

  audio.addEventListener('waiting', () => usePlayer.setState({ isLoading: true }));

  audio.addEventListener('ended', () => {
    const state = usePlayer.getState();
    flushSession((audio.duration || 0) * 1000);
    if (state.repeat === 'one') {
      audio.currentTime = 0;
      void audio.play();
      return;
    }
    state.next(true);
  });

  audio.addEventListener('error', () => {
    const state = usePlayer.getState();
    if (!state.current) return;
    usePlayer.setState({ isLoading: false, isPlaying: false, error: 'This track will not stream right now' });
    errorSkips += 1;
    if (state.queue.length > 1 && errorSkips < Math.min(state.queue.length, 6)) {
      setTimeout(() => usePlayer.getState().next(true), 400);
    } else {
      useUI.getState().toast('Stream unavailable — try another track', 'error');
    }
  });

  audio.addEventListener('stalled', () => usePlayer.setState({ isLoading: true }));

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => usePlayer.getState().toggle());
    navigator.mediaSession.setActionHandler('pause', () => usePlayer.getState().toggle());
    navigator.mediaSession.setActionHandler('nexttrack', () => usePlayer.getState().next());
    navigator.mediaSession.setActionHandler('previoustrack', () => usePlayer.getState().prev());
    navigator.mediaSession.setActionHandler('seekto', (details) => {
      if (typeof details.seekTime === 'number') usePlayer.getState().seek(details.seekTime);
    });
  }

  window.addEventListener('pagehide', () => flushSession());
}
