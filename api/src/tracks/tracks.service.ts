import { Injectable, NotFoundException } from '@nestjs/common';
import { toTrackResponse } from './track-response.js';
import { TracksRepository } from './tracks.repository.js';
import type {
  SearchQuery,
  SearchTracksResponse,
  SimilarQuery,
  SimilarTracksResponse,
} from './tracks.schemas.js';

@Injectable()
export class TracksService {
  constructor(private readonly repository: TracksRepository) {}

  async search({ q, limit }: SearchQuery): Promise<SearchTracksResponse> {
    const results = await this.repository.search(q, limit);
    return { results: results.map(toTrackResponse) };
  }

  async findSimilar(id: string, { limit, genres }: SimilarQuery): Promise<SimilarTracksResponse> {
    const track = await this.repository.findById(id);
    if (!track) {
      throw new NotFoundException(`Track ${id} not found`);
    }

    const nearest = await this.repository.findNearest(track.features, { excludeId: id, limit, genres });
    return {
      track: toTrackResponse(track),
      similar: nearest.map((row) => ({ ...toTrackResponse(row), distance: round(row.distance) })),
    };
  }
}

function round(value: number, decimals = 3): number {
  return Number(value.toFixed(decimals));
}
