import { create } from 'zustand';
import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/api';
import type { Artist, Playlist, Track } from '../lib/types';

interface LibraryState {
  likedIds: Set<string>;
  followedIds: Set<string>;
  likedTracks: Track[];
  playlists: Playlist[];
  follows: Artist[];
  loaded: boolean;
  loading: boolean;
  load: () => Promise<void>;
  toggleLike: (track: Track) => Promise<boolean>;
  isLiked: (id: string) => boolean;
  createPlaylist: (name: string) => Promise<Playlist | null>;
  renamePlaylist: (id: string, name: string) => Promise<void>;
  deletePlaylist: (id: string) => Promise<void>;
  addToPlaylist: (playlistId: string, trackIds: string[]) => Promise<void>;
  removeFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  toggleFollow: (artistId: string) => Promise<boolean>;
  isFollowing: (id: string) => boolean;
}

export const useLibrary = create<LibraryState>((set, get) => ({
  likedIds: new Set(),
  followedIds: new Set(),
  likedTracks: [],
  playlists: [],
  follows: [],
  loaded: false,
  loading: false,

  load: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const [likes, playlists, follows] = await Promise.all([
        apiGet<{ tracks: Track[]; likedIds: string[] }>('/api/library/likes'),
        apiGet<{ playlists: Playlist[] }>('/api/library/playlists'),
        apiGet<{ artists: Artist[] }>('/api/library/follows'),
      ]);
      set({
        likedIds: new Set(likes.likedIds),
        likedTracks: likes.tracks,
        playlists: playlists.playlists,
        follows: follows.artists,
        loaded: true,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  toggleLike: async (track) => {
    const liked = get().likedIds.has(track.id);
    const next = new Set(get().likedIds);
    if (liked) next.delete(track.id);
    else next.add(track.id);
    set({
      likedIds: next,
      likedTracks: liked ? get().likedTracks.filter((t) => t.id !== track.id) : [track, ...get().likedTracks],
    });
    try {
      if (liked) await apiDelete(`/api/library/likes/${track.id}`);
      else await apiPost(`/api/library/likes/${track.id}`);
    } catch {
      const rollback = new Set(get().likedIds);
      if (liked) rollback.add(track.id);
      else rollback.delete(track.id);
      set({ likedIds: rollback });
    }
    return !liked;
  },

  isLiked: (id) => get().likedIds.has(id),

  createPlaylist: async (name) => {
    try {
      const res = await apiPost<{ playlist: Playlist }>('/api/library/playlists', { name });
      set({ playlists: [res.playlist, ...get().playlists] });
      return res.playlist;
    } catch {
      return null;
    }
  },

  renamePlaylist: async (id, name) => {
    set({ playlists: get().playlists.map((p) => (p.id === id ? { ...p, name } : p)) });
    await apiPatch(`/api/library/playlists/${id}`, { name });
  },

  deletePlaylist: async (id) => {
    set({ playlists: get().playlists.filter((p) => p.id !== id) });
    await apiDelete(`/api/library/playlists/${id}`);
  },

  addToPlaylist: async (playlistId, trackIds) => {
    const res = await apiPost<{ playlist: Playlist }>(`/api/library/playlists/${playlistId}/tracks`, { trackIds });
    set({ playlists: get().playlists.map((p) => (p.id === playlistId ? res.playlist : p)) });
  },

  removeFromPlaylist: async (playlistId, trackId) => {
    await apiDelete(`/api/library/playlists/${playlistId}/tracks/${trackId}`);
    set({
      playlists: get().playlists.map((p) =>
        p.id === playlistId ? { ...p, trackCount: Math.max(0, p.trackCount - 1) } : p,
      ),
    });
  },

  toggleFollow: async (artistId) => {
    const following = get().followedIds.has(artistId);
    const next = new Set(get().followedIds);
    if (following) next.delete(artistId);
    else next.add(artistId);
    set({ followedIds: next });
    try {
      if (following) await apiDelete(`/api/library/follows/${artistId}`);
      else await apiPost(`/api/library/follows/${artistId}`);
    } catch {
      const rollback = new Set(get().followedIds);
      if (following) rollback.add(artistId);
      else rollback.delete(artistId);
      set({ followedIds: rollback });
    }
    return !following;
  },

  isFollowing: (id) => get().followedIds.has(id),
}));
