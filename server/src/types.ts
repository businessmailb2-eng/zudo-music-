export interface NormalizedTrack {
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
  permalink: string | null;
  streamUrl: string;
}

export interface NormalizedArtist {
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

export interface Section {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'tracks' | 'artists' | 'mixes';
  items: unknown[];
}

export const AUDIUS_GENRES = [
  'Electronic',
  'Hip-Hop/Rap',
  'Lo-Fi',
  'House',
  'Techno',
  'Ambient',
  'Pop',
  'R&B/Soul',
  'Dancehall',
  'Downtempo',
  'Jazz',
  'Classical',
  'Rock',
  'Alternative',
  'Trap',
  'Experimental',
];
