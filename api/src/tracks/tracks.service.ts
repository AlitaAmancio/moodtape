import { Injectable, NotFoundException } from '@nestjs/common';
import type { Track } from '../database/schema.js';
import { TracksRepository } from './tracks.repository.js';
import type {
  SearchQuery,
  SearchTracksResponse,
  SimilarQuery,
  SimilarTracksResponse,
  TrackResponse,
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

/** Public shape of a track: internal columns such as the standardized vector stay in the database. */
function toTrackResponse(track: Track): TrackResponse {
  return {
    id: track.trackId,
    name: track.trackName,
    artists: track.artists,
    album: track.albumName,
    genres: track.genres,
    popularity: track.popularity,
    explicit: track.explicit,
    durationMs: track.durationMs,
    audioFeatures: {
      danceability: track.danceability,
      energy: track.energy,
      loudness: track.loudness,
      speechiness: track.speechiness,
      acousticness: track.acousticness,
      instrumentalness: track.instrumentalness,
      liveness: track.liveness,
      valence: track.valence,
      tempo: track.tempo,
    },
  };
}

function round(value: number, decimals = 3): number {
  return Number(value.toFixed(decimals));
}
