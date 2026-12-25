import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

// Runs against the local database: start it, migrate and load the tracks first (see README).
const BROOKLYN_BABY = '3PWYDDiIbO4gTPArrAtir0';

describe('Tracks (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const search = (q: string) =>
    request(app.getHttpServer()).get('/tracks/search').query({ q, limit: 3 }).expect(200);

  it('finds a track by name, tolerating typos', async () => {
    const { body } = await search('brookln baby');

    expect(body.results[0]).toMatchObject({ id: BROOKLYN_BABY, artists: ['Lana Del Rey'] });
  });

  it('matches artists as well as names, ignoring accents', async () => {
    const { body } = await search('cassia eller');

    expect(body.results.length).toBeGreaterThan(0);
    for (const t of body.results as { artists: string[] }[]) {
      expect(t.artists).toContain('Cássia Eller');
    }
  });

  it('returns an empty list when nothing matches', async () => {
    const { body } = await search('zzqxv');

    expect(body.results).toEqual([]);
  });

  it('rejects a search shorter than 2 characters', async () => {
    await request(app.getHttpServer()).get('/tracks/search?q=a').expect(400);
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

  it('treats SQL in the query as text to search for', async () => {
    const { body } = await search("'; DROP TABLE tracks; --");

    expect(body.results).toEqual([]);
    await search('brooklyn baby'); // the table is still there
  });
});
