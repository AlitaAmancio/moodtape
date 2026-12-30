import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, eq, lt } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { type RecentRecommendation, recentRecommendations } from '../database/schema.js';

/** Rows kept, across languages: each language's feed only ever shows its latest few. */
const KEEP = 300;

export type NewRecentRecommendation = Omit<RecentRecommendation, 'id' | 'createdAt'>;

@Injectable()
export class RecentRecommendationsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async add(entry: NewRecentRecommendation): Promise<void> {
    const [{ id }] = await this.db
      .insert(recentRecommendations)
      .values(entry)
      .returning({ id: recentRecommendations.id });
    // Identity values only grow, so everything below the newest KEEP ids is older.
    await this.db.delete(recentRecommendations).where(lt(recentRecommendations.id, id - KEEP + 1));
  }

  /** Only requests made in `language`: the model wrote their descriptions in it. */
  list(limit: number, language: string): Promise<RecentRecommendation[]> {
    return this.db
      .select()
      .from(recentRecommendations)
      .where(eq(recentRecommendations.language, language))
      .orderBy(desc(recentRecommendations.createdAt))
      .limit(limit);
  }
}
