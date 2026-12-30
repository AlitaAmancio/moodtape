import { Controller, Get, Param, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { trackIdSchema } from '../tracks/tracks.schemas.js';
import { RecommendationsService } from './recommendations.service.js';
import {
  type LanguageQuery,
  languageQuerySchema,
  type RecentQuery,
  recentQuerySchema,
  type VibeQuery,
  vibeQuerySchema,
} from './recommendations.schemas.js';

const DAY_MS = 24 * 60 * 60 * 1000;

// Each request may spend two calls of the model's free daily quota, shared by every visitor.
const ModelLimits = () =>
  Throttle({
    default: { ttl: 60_000, limit: 5 },
    day: { ttl: DAY_MS, limit: 50 },
    everyone: { ttl: DAY_MS, limit: 300 },
  });

@Controller()
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get('recommendations')
  @ModelLimits()
  forVibe(@Query({ schema: vibeQuerySchema }) { vibe, lang }: VibeQuery) {
    return this.recommendations.forVibe(vibe, lang);
  }

  @Get('recommendations/recent')
  recent(@Query({ schema: recentQuerySchema }) { limit, lang }: RecentQuery) {
    return this.recommendations.recent(limit, lang);
  }

  @Get('tracks/:id/recommendations')
  @ModelLimits()
  forTrack(
    @Param('id', { schema: trackIdSchema }) id: string,
    @Query({ schema: languageQuerySchema }) { lang }: LanguageQuery,
  ) {
    return this.recommendations.forTrack(id, lang);
  }
}
