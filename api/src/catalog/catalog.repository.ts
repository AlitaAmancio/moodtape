import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { tracks } from '../database/schema.js';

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

@Injectable()
export class CatalogRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async totals(): Promise<{ tracks: number; artists: number }> {
    const { rows } = await this.db.execute<{ tracks: number; artists: number }>(sql`
      select
        (select count(*) from ${tracks})::int as tracks,
        (select count(distinct artist) from ${tracks}, unnest(${tracks.artists}) as artist)::int as artists
    `);
    return rows[0];
  }

  /** Tracks per genre, by name. A track can carry several genres, so the counts add up to more than the total. */
  async genres(): Promise<Count[]> {
    const { rows } = await this.db.execute<Count>(sql`
      select genre as name, count(*)::int as tracks
      from ${tracks}, unnest(${tracks.genres}) as genre
      group by genre
      order by genre
    `);
    return rows;
  }

  async topArtists(limit: number): Promise<Count[]> {
    const { rows } = await this.db.execute<Count>(sql`
      select artist as name, count(*)::int as tracks
      from ${tracks}, unnest(${tracks.artists}) as artist
      group by artist
      order by tracks desc, artist
      limit ${limit}
    `);
    return rows;
  }

  async histogram(feature: 'valence' | 'energy' | 'danceability' | 'acousticness' | 'tempo', min: number, max: number, bins: number): Promise<Histogram> {
    const column = tracks[feature];
    // width_bucket returns 0 below min and bins + 1 at or above max: clamp both into the edge bins.
    const { rows } = await this.db.execute<{ bin: number; tracks: number }>(sql`
      select least(greatest(width_bucket(${column}, ${min}, ${max}, ${bins}), 1), ${bins})::int as bin, count(*)::int as tracks
      from ${tracks}
      where ${feature === 'tempo' ? sql`${column} > 0` : sql`true`}
      group by bin
    `);
    const counts = Array.from({ length: bins }, () => 0);
    for (const row of rows) {
      counts[row.bin - 1] = row.tracks;
    }
    return { min, max, counts };
  }

  /** Tracks whose tempo is 0: no beat was detected, so they are left out of the tempo histogram. */
  async withoutTempo(): Promise<number> {
    const { rows } = await this.db.execute<{ tracks: number }>(sql`
      select count(*)::int as tracks from ${tracks} where ${tracks.tempo} = 0
    `);
    return rows[0].tracks;
  }
}
