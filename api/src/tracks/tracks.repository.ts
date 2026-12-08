import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, arrayOverlaps, eq, getColumns, l2Distance, ne } from 'drizzle-orm';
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
