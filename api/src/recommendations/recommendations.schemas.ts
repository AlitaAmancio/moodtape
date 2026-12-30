import { z } from 'zod';
import type { TrackResponse } from '../tracks/tracks.schemas.js';

/** Languages the model writes in: the site's languages. */
export const LANGUAGES = ['en', 'pt', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];
const lang = z.enum(LANGUAGES).default('en');

export const vibeQuerySchema = z.object({
  vibe: z.string().trim().min(3).max(200),
  lang,
});
export type VibeQuery = z.infer<typeof vibeQuerySchema>;

// What the model answers. Ranges are described rather than enforced: an estimate slightly out of
// range is clamped in code instead of failing the whole call.
const unit = z.number().describe('0 to 1');

export const vibeProfileSchema = z.object({
  description: z
    .string()
    .describe('Style and mood of the music in one or two sentences, with no names or personal details'),
  genres: z.array(z.string()).describe('3 to 8 genres, only from the allowed list'),
  features: z.object({
    danceability: unit,
    energy: unit,
    loudness: z.number().describe('dB, about -60 to 0; typical songs -12 to -4'),
    speechiness: unit,
    acousticness: unit,
    instrumentalness: unit,
    liveness: unit,
    valence: unit,
    tempo: z.number().describe('BPM'),
  }),
  shareable: z
    .boolean()
    .describe('Whether the request may appear in a public feed of recent recommendations'),
});
export type VibeProfile = z.infer<typeof vibeProfileSchema>;

export const picksSchema = z.object({
  picks: z.array(
    z.object({
      id: z.number().int().describe('The candidate number'),
      reason: z.string().describe('At most 15 words'),
    }),
  ),
});
export type Picks = z.infer<typeof picksSchema>;

export const languageQuerySchema = z.object({ lang });
export type LanguageQuery = z.infer<typeof languageQuerySchema>;

export const recentQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(8),
  lang,
});
export type RecentQuery = z.infer<typeof recentQuerySchema>;

export interface RecommendedTrack extends TrackResponse {
  /** Why the model picked it; null when the model could not be reached. */
  reason: string | null;
}

export interface RecommendationsResponse {
  /** The catalog track the recommendations start from, if any. */
  reference: TrackResponse | null;
  /** How the model read the request; null when it could not be reached. */
  vibe: { description: string; genres: string[] } | null;
  /** False when the model failed and the list is the plain audio similarity. */
  aiAssisted: boolean;
  tracks: RecommendedTrack[];
}

export interface RecentRecommendation {
  createdAt: string;
  /** The catalog track the listener started from, or null for a free-text vibe. */
  reference: TrackResponse | null;
  /** The model's reading of the request: never the listener's own text. */
  vibe: { description: string; genres: string[] };
  /** The model's first picks. */
  tracks: TrackResponse[];
}

export interface RecentRecommendationsResponse {
  recent: RecentRecommendation[];
}
