// Response shapes of the moodtape API (see api/src/tracks/tracks.schemas.ts).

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

export interface SimilarTrack extends Track {
  distance: number;
}

export interface SearchTracksResponse {
  results: Track[];
}

export interface SimilarTracksResponse {
  track: Track;
  similar: SimilarTrack[];
}
