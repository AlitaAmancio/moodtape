import { Module } from '@nestjs/common';
import { TracksRepository } from '../tracks/tracks.repository.js';
import { RecentRecommendationsRepository } from './recent-recommendations.repository.js';
import { RecommendationsController } from './recommendations.controller.js';
import { RecommendationsService } from './recommendations.service.js';

@Module({
  controllers: [RecommendationsController],
  providers: [RecommendationsService, TracksRepository, RecentRecommendationsRepository],
})
export class RecommendationsModule {}
