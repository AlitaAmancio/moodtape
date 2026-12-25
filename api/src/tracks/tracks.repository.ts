import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, arrayOverlaps, desc, eq, getColumns, l2Distance, ne, sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { type Track, tracks } from '../database/schema.js';

export interface NearestOptions {
  excludeId: string;
  limit: number;
  genres?: string[];
}

@Injectable()
export class TracksRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(id: string): Promise<Track | undefined> {
    const [track] = await this.db.select().from(tracks).where(eq(tracks.trackId, id)).limit(1);
    return track;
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
  findNearest(target: number[], { excludeId, limit, genres }: NearestOptions) {
    // pg returns the distance as a string; mapWith turns it into a number.
    const distance = l2Distance(tracks.features, target).mapWith(Number);
    return this.db
      .select({ ...getColumns(tracks), distance })
      .from(tracks)
      .where(and(ne(tracks.trackId, excludeId), genres ? arrayOverlaps(tracks.genres, genres) : undefined))
      .orderBy(distance)
      .limit(limit);
  }
}
