import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, arrayOverlaps, desc, eq, getColumns, inArray, l2Distance, ne, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { type Track, tracks } from '../database/schema.js';

export const AUDIO_FEATURES = [
  'danceability',
  'energy',
  'loudness',
  'speechiness',
  'acousticness',
  'instrumentalness',
  'liveness',
  'valence',
  'tempo',
] as const;
export type AudioFeature = (typeof AUDIO_FEATURES)[number];

/** Mean and population standard deviation of each audio feature over the catalog. */
export type FeatureStats = Record<AudioFeature, { mean: number; std: number }>;

export interface NearestOptions {
  limit: number;
  excludeId?: string;
  genres?: string[];
}

@Injectable()
export class TracksRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: string): Promise<Track | undefined> {
    const [track] = await this.db.select().from(tracks).where(eq(tracks.trackId, id)).limit(1);
    return track;
  }

  /** The tracks among `ids` that exist, in no particular order. */
  findByIds(ids: string[]): Promise<Track[]> {
    if (ids.length === 0) {
      return Promise.resolve([]);
    }
    return this.db.select().from(tracks).where(inArray(tracks.trackId, ids));
  }

  /**
   * Tracks whose name and artists contain the words of `query`, tolerating typos and accents.
   * Best match first; ties (e.g. a song title shared by many artists) go to the most popular.
   */
  search(query: string, limit: number): Promise<Track[]> {
    const normalized = sql`search_normalize(${query})`;
    const score = sql`word_similarity(${normalized}, ${tracks.searchText})`;
    return (
      this.db
        .select()
        .from(tracks)
        // <% is pg_trgm's "word similarity above the threshold" operator; it uses the trigram index.
        .where(sql`${normalized} <% ${tracks.searchText}`)
        .orderBy(desc(score), desc(tracks.popularity))
        .limit(limit)
    );
  }

  /** Tracks closest to `target` on the standardized audio features, closest first. */
  findNearest(target: number[], { limit, excludeId, genres }: NearestOptions) {
    // pg returns the distance as a string; mapWith turns it into a number.
    const distance = l2Distance(tracks.features, target).mapWith(Number);
    return this.db
      .select({ ...getColumns(tracks), distance })
      .from(tracks)
      .where(
        and(
          excludeId ? ne(tracks.trackId, excludeId) : undefined,
          genres ? arrayOverlaps(tracks.genres, genres) : undefined,
        ),
      )
      .orderBy(distance)
      .limit(limit);
  }

  async listGenres(): Promise<string[]> {
    const rows = await this.db
      .selectDistinct({ genre: sql<string>`unnest(${tracks.genres})` })
      .from(tracks);
    return rows.map((row) => row.genre).sort();
  }

  /**
   * The standardization behind the stored vectors, recomputed from the catalog itself: the same
   * mean and population standard deviation scikit-learn's StandardScaler used in the notebook.
   */
  async featureStats(): Promise<FeatureStats> {
    const columns = Object.fromEntries(
      AUDIO_FEATURES.flatMap((feature) => [
        [`${feature}Mean`, sql<number>`avg(${tracks[feature]})`.mapWith(Number)],
        [`${feature}Std`, sql<number>`stddev_pop(${tracks[feature]})`.mapWith(Number)],
      ]),
    );
    const [row] = await this.db.select(columns).from(tracks);
    return Object.fromEntries(
      AUDIO_FEATURES.map((feature) => [
        feature,
        { mean: row[`${feature}Mean`] as number, std: row[`${feature}Std`] as number },
      ]),
    ) as FeatureStats;
  }
}
