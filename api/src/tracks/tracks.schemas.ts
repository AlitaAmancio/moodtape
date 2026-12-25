import { z } from 'zod';

export const trackIdSchema = z
  .string()
  .regex(/^[0-9A-Za-z]{22}$/, 'must be a Spotify track ID (22 letters and digits)');

export const similarQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  // Comma-separated, e.g. ?genres=indie,indie-pop
  genres: z
    .string()
    .transform((value) => value.split(',').map((genre) => genre.trim()).filter(Boolean))
    .pipe(z.array(z.string()).min(1).max(20))
    .optional(),
});
export type SimilarQuery = z.infer<typeof similarQuerySchema>;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  limit: z.coerce.number().int().min(1).max(25).default(10),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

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

export interface TrackResponse {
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

export interface SimilarTrackResponse extends TrackResponse {
  distance: number;
}

export interface SearchTracksResponse {
  results: TrackResponse[];
}

export interface SimilarTracksResponse {
  track: TrackResponse;
  similar: SimilarTrackResponse[];
}
