import { Controller, Get, Param, Query } from '@nestjs/common';
import { TracksService } from './tracks.service.js';
import { type SimilarQuery, similarQuerySchema, trackIdSchema } from './tracks.schemas.js';

@Controller('tracks')
export class TracksController {
  constructor(private readonly tracks: TracksService) {}

  @Get(':id/similar')
  findSimilar(
    @Param('id', { schema: trackIdSchema }) id: string,
    @Query({ schema: similarQuerySchema }) query: SimilarQuery,
  ) {
    return this.tracks.findSimilar(id, query);
  }
}
