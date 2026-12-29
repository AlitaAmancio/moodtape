import { Test } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogRepository } from './catalog.repository.js';
import { CatalogService } from './catalog.service.js';

describe('CatalogService', () => {
  const histogram = { min: 0, max: 1, counts: [1, 2] };
  const repository = {
    totals: vi.fn(),
    genres: vi.fn(),
    topArtists: vi.fn(),
    histogram: vi.fn(),
    withoutTempo: vi.fn(),
  };
  let service: CatalogService;

  beforeEach(async () => {
    vi.resetAllMocks();
    repository.totals.mockResolvedValue({ tracks: 3, artists: 2 });
    repository.genres.mockResolvedValue([{ name: 'mpb', tracks: 3 }]);
    repository.topArtists.mockResolvedValue([{ name: 'Gal Costa', tracks: 2 }]);
    repository.histogram.mockResolvedValue(histogram);
    repository.withoutTempo.mockResolvedValue(0);

    const moduleRef = await Test.createTestingModule({
      providers: [CatalogService, { provide: CatalogRepository, useValue: repository }],
    }).compile();
    service = moduleRef.get(CatalogService);
  });

  it('answers every visitor from one computation', async () => {
    const first = await service.overview();
    const second = await service.overview();

    expect(second).toBe(first);
    expect(repository.totals).toHaveBeenCalledTimes(1);
    expect(first).toMatchObject({ tracks: 3, artists: 2, distributions: { tempo: histogram } });
  });

  it('computes again after a failure instead of caching it', async () => {
    repository.totals.mockRejectedValueOnce(new Error('database down'));

    await expect(service.overview()).rejects.toThrow('database down');
    await expect(service.overview()).resolves.toMatchObject({ tracks: 3 });
  });
});
