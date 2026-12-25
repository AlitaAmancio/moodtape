import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import type { Track } from '../database/schema.js';
import { TracksRepository } from './tracks.repository.js';
import { TracksService } from './tracks.service.js';

const track = (id: string, name: string): Track => ({
  trackId: id,
  trackName: name,
  artists: ['Artist'],
  albumName: 'Album',
  genres: ['indie'],
  popularity: 50,
  explicit: false,
  durationMs: 200_000,
  key: 0,
  mode: 1,
  timeSignature: 4,
  danceability: 0.5,
  energy: 0.5,
  loudness: -6,
  speechiness: 0.05,
  acousticness: 0.3,
  instrumentalness: 0,
  liveness: 0.1,
  valence: 0.4,
  tempo: 120,
  features: [0, 0, 0, 0, 0, 0, 0, 0, 0],
  searchText: `${name.toLowerCase()} artist`,
});

describe('TracksService', () => {
  const repository = { findById: vi.fn(), findNearest: vi.fn(), search: vi.fn() };
  let service: TracksService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [TracksService, { provide: TracksRepository, useValue: repository }],
    }).compile();
    service = moduleRef.get(TracksService);
  });

  it('maps search results to the public shape, without internal columns', async () => {
    repository.search.mockResolvedValue([track('t1', 'Brooklyn Baby')]);

    const { results } = await service.search({ q: 'brooklyn', limit: 5 });

    expect(repository.search).toHaveBeenCalledWith('brooklyn', 5);
    expect(results).toEqual([expect.objectContaining({ id: 't1', name: 'Brooklyn Baby' })]);
    expect(results[0]).not.toHaveProperty('features');
    expect(results[0]).not.toHaveProperty('searchText');
  });

  it('answers 404 for an unknown track without searching', async () => {
    repository.findById.mockResolvedValue(undefined);

    await expect(service.findSimilar('missing', { limit: 10 })).rejects.toThrow(NotFoundException);
    expect(repository.findNearest).not.toHaveBeenCalled();
  });

  it('searches around the reference vector, excluding the reference itself', async () => {
    const reference = track('ref', 'Reference');
    repository.findById.mockResolvedValue(reference);
    repository.findNearest.mockResolvedValue([]);

    await service.findSimilar('ref', { limit: 5, genres: ['indie'] });

    expect(repository.findNearest).toHaveBeenCalledWith(reference.features, {
      excludeId: 'ref',
      limit: 5,
      genres: ['indie'],
    });
  });

  it('maps rows to the public shape, without the standardized vector', async () => {
    repository.findById.mockResolvedValue(track('ref', 'Reference'));
    repository.findNearest.mockResolvedValue([{ ...track('n1', 'Neighbour'), distance: 0.61234 }]);

    const result = await service.findSimilar('ref', { limit: 10 });

    expect(result.track.name).toBe('Reference');
    expect(result.similar).toHaveLength(1);
    expect(result.similar[0]).toMatchObject({ id: 'n1', name: 'Neighbour', distance: 0.612 });
    expect(result.similar[0]).not.toHaveProperty('features');
    expect(result.similar[0].audioFeatures.valence).toBe(0.4);
  });
});
