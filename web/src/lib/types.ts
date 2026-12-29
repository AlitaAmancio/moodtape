// Response shapes of the moodtape API (see api/src/tracks/tracks.schemas.ts and api/src/recommendations/recommendations.schemas.ts).

export interface AudioFeatures {
  danceability: number;
  energy: number;
  loudness: number;
  speechiness: number;
  acousticness: number;
  instrumentalness: number;
  liveness: number;
  valence: number;
  tempo: number;
}

export interface Track {
  id: string;
  name: string;
  artists: string[];
  album: string;
  genres: string[];
  popularity: number;
  explicit: boolean;
  durationMs: number;
  audioFeatures: AudioFeatures;
}

export interface SearchTracksResponse {
  results: Track[];
}

export interface RecommendedTrack extends Track {
  /** Why the model picked it; null when the model could not be reached. */
  reason: string | null;
}

export interface RecommendationsResponse {
  reference: Track | null;
  vibe: { description: string; genres: string[] } | null;
  /** False when the model failed and the list is the plain audio similarity. */
  aiAssisted: boolean;
  tracks: RecommendedTrack[];
}

export interface RecentRecommendation {
  createdAt: string;
  /** The catalog track the listener started from, or null for a free-text vibe. */
  reference: Track | null;
  /** The model's reading of the request: never the listener's own text. */
  vibe: { description: string; genres: string[] };
  tracks: Track[];
}

export interface RecentRecommendationsResponse {
  recent: RecentRecommendation[];
}

export interface Count {
  name: string;
  tracks: number;
}

/** Equal-width bins between `min` and `max`; values outside are counted in the first or last bin. */
export interface Histogram {
  min: number;
  max: number;
  counts: number[];
}

export interface Catalog {
  tracks: number;
  artists: number;
  /** Tracks per genre, by name. A track can carry several genres. */
  genres: Count[];
  topArtists: Count[];
  distributions: Record<'valence' | 'energy' | 'danceability' | 'acousticness' | 'tempo', Histogram>;
  /** Tracks with no detected beat, left out of the tempo histogram. */
  tracksWithoutTempo: number;
}
