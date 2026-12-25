import { Controller, Get, Param, Query } from '@nestjs/common';
import { TracksService } from './tracks.service.js';
import {
  type SearchQuery,
  searchQuerySchema,
  type SimilarQuery,
  similarQuerySchema,
  trackIdSchema,
} from './tracks.schemas.js';

@Controller('tracks')
export class TracksController {
  constructor(private readonly tracks: TracksService) {}

  @Get('search')
  search(@Query({ schema: searchQuerySchema }) query: SearchQuery) {
    return this.tracks.search(query);
  }

  @Get(':id/similar')
  findSimilar(
    @Param('id', { schema: trackIdSchema }) id: string,
    @Query({ schema: similarQuerySchema }) query: SimilarQuery,
  ) {
    return this.tracks.findSimilar(id, query);
  }
}
