export interface Track {
  id: string;
  title: string;
  artistId: string;
  artistName: string;
  artistHandle: string;
  artwork: string;
  duration: number;
  genre: string;
  mood: string;
  plays: number;
  releaseDate: string | null;
  permalink?: string | null;
  streamUrl: string;
  lastPlayed?: number;
}

export interface Artist {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  cover: string;
  bio: string;
  followers: number;
  trackCount: number;
  verified: boolean;
  location: string | null;
  followedAt?: number;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  artworks: string[];
  trackCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface Mix {
  id: string;
  title: string;
  subtitle: string;
  genre: string;
  accent: string;
  artwork: string;
  queries?: string[];
}

export interface IndiaPayload {
  hero: Track | null;
  sections: Section[];
}

export interface User {
  id: string;
  email: string | null;
  displayName: string;
  avatarSeed: string;
  isGuest: boolean;
  createdAt: number;
}

export interface Stats {
  likes: number;
  playlists: number;
  plays: number;
  artists: number;
}

export interface Section {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'tracks' | 'artists' | 'mixes';
  items: Track[] | Artist[] | Mix[];
}

export interface HomePayload {
  hero: Track | null;
  greeting: string;
  sections: Section[];
}

export interface SearchPayload {
  tracks: Track[];
  artists: Artist[];
  playlists: { id: string; name: string; description: string; coverUrl: string | null }[];
}
