import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

// Runs against the local database: start it, migrate and load the tracks first (see README).
const BROOKLYN_BABY = '3PWYDDiIbO4gTPArrAtir0';

describe('GET /tracks/:id/similar (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns the closest tracks, closest first', async () => {
    const { body } = await request(app.getHttpServer())
      .get(`/tracks/${BROOKLYN_BABY}/similar?limit=5`)
      .expect(200);

    expect(body.track.name).toBe('Brooklyn Baby');
    expect(body.similar).toHaveLength(5);
    const distances = body.similar.map((t: { distance: number }) => t.distance);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(body.similar.map((t: { id: string }) => t.id)).not.toContain(BROOKLYN_BABY);
  });

  it('restricts results to the requested genres', async () => {
    const { body } = await request(app.getHttpServer())
      .get(`/tracks/${BROOKLYN_BABY}/similar?genres=indie-pop,synth-pop`)
      .expect(200);

    for (const t of body.similar as { genres: string[] }[]) {
      expect(t.genres.some((g) => ['indie-pop', 'synth-pop'].includes(g))).toBe(true);
    }
  });

  it('rejects an id that is not a Spotify track ID', async () => {
    await request(app.getHttpServer()).get('/tracks/abc/similar').expect(400);
  });

  it('rejects a limit above 50', async () => {
    await request(app.getHttpServer()).get(`/tracks/${BROOKLYN_BABY}/similar?limit=51`).expect(400);
  });

  it('answers 404 for a track that is not in the catalog', async () => {
    await request(app.getHttpServer()).get('/tracks/0000000000000000000000/similar').expect(404);
  });
});
