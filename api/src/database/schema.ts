import { sql } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  real,
  smallint,
  text,
  timestamp,
  vector,
} from 'drizzle-orm/pg-core';

/** Number of audio features in each track's vector (see analysis/data/scaler.json). */
export const FEATURE_DIMENSIONS = 9;

/**
 * One row per unique track, loaded from analysis/data/tracks_clean.parquet by db/load_tracks.py.
 * The API only reads this table.
 */
export const tracks = pgTable(
  'tracks',
  {
    trackId: text('track_id').primaryKey(), // Spotify track ID
    trackName: text('track_name').notNull(),
    artists: text().array().notNull(),
    albumName: text('album_name').notNull(),
    genres: text().array().notNull(), // one or more of the dataset's 114 genres
    popularity: smallint().notNull(), // 0-100
    explicit: boolean().notNull(),
    durationMs: integer('duration_ms').notNull(),
    // Musical metadata, not used for similarity (see the analysis notebook)
    key: smallint().notNull(),
    mode: smallint().notNull(),
    timeSignature: smallint('time_signature').notNull(),

    // Raw audio features, kept readable for display
    danceability: real().notNull(),
    energy: real().notNull(),
    loudness: real().notNull(),
    speechiness: real().notNull(),
    acousticness: real().notNull(),
    instrumentalness: real().notNull(),
    liveness: real().notNull(),
    valence: real().notNull(),
    tempo: real().notNull(),

    // The same 9 features standardized with scaler.json, in the order of its "features" list.
    // Similarity is the Euclidean distance between these vectors (pgvector operator <->).
    features: vector({ dimensions: FEATURE_DIMENSIONS }).notNull(),

    // Lowercase, accent-free "name artists", computed by Postgres on every write
    // (function defined in the add_search_functions migration).
    searchText: text('search_text')
      .notNull()
      .generatedAlwaysAs(sql`track_search_text(track_name, artists)`),
  },
  (t) => [
    // Speeds up genre filters (genres && ARRAY[...]).
    index('tracks_genres_idx').using('gin', t.genres),
    // Trigram index: lets similarity searches on searchText skip most rows.
    index('tracks_search_text_idx').using('gin', t.searchText.op('gin_trgm_ops')),
    // No vector index on purpose: an exact scan over ~81k 9-dimensional vectors takes
    // milliseconds. Approximate indexes (HNSW, IVFFlat) pay off at millions of rows, return
    // approximate results and combine poorly with filters such as "only these genres".
  ],
);

export type Track = typeof tracks.$inferSelect;

/**
 * Recent model-assisted recommendations, shown to every visitor. Only what the model wrote is kept,
 * never the listener's own text, and only requests the model judged fit to show (`shareable`).
 * Track IDs are not foreign keys: db/load_tracks.py truncates and reloads `tracks`.
 */
export const recentRecommendations = pgTable(
  'recent_recommendations',
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    language: text().notNull().default('en'), // the site language the model wrote the description in
    referenceTrackId: text('reference_track_id'), // null for a free-text vibe
    description: text().notNull(), // the model's reading of the request
    genres: text().array().notNull(),
    trackIds: text('track_ids').array().notNull(), // the model's picks, best first
  },
  (t) => [index('recent_recommendations_language_created_at_idx').on(t.language, t.createdAt.desc())],
);
export type RecentRecommendation = typeof recentRecommendations.$inferSelect;
