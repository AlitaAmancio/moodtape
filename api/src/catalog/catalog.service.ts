import { Injectable } from '@nestjs/common';
import { CatalogRepository, type Count, type Histogram } from './catalog.repository.js';

export interface CatalogResponse {
  tracks: number;
  artists: number;
  genres: Count[];
  topArtists: Count[];
  distributions: {
    valence: Histogram;
    energy: Histogram;
    danceability: Histogram;
    acousticness: Histogram;
    tempo: Histogram;
  };
  tracksWithoutTempo: number;
}

const TTL_MS = 60 * 60 * 1000;

@Injectable()
export class CatalogService {
  // The catalog only changes when db/load_tracks.py reloads it, so one answer serves every visitor.
  private cached?: { at: number; value: Promise<CatalogResponse> };

  constructor(private readonly repository: CatalogRepository) {}

  overview(): Promise<CatalogResponse> {
    if (!this.cached || Date.now() - this.cached.at > TTL_MS) {
      const value = this.compute();
      this.cached = { at: Date.now(), value };
      value.catch(() => {
        this.cached = undefined;
      });
    }
    return this.cached.value;
  }

  private async compute(): Promise<CatalogResponse> {
    const unit = (feature: 'valence' | 'energy' | 'danceability' | 'acousticness') =>
      this.repository.histogram(feature, 0, 1, 10);
    const [totals, genres, topArtists, valence, energy, danceability, acousticness, tempo, tracksWithoutTempo] =
      await Promise.all([
        this.repository.totals(),
        this.repository.genres(),
        this.repository.topArtists(10),
        unit('valence'),
        unit('energy'),
        unit('danceability'),
        unit('acousticness'),
        this.repository.histogram('tempo', 60, 200, 7),
        this.repository.withoutTempo(),
      ]);
    return {
      ...totals,
      genres,
      topArtists,
      distributions: { valence, energy, danceability, acousticness, tempo },
      tracksWithoutTempo,
    };
  }
}
