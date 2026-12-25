import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';

describe('Recommendations (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // Invalid requests never reach the model, but they count: the rate limit runs before validation.
  it('limits each client to 5 requests a minute', async () => {
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer()).get('/recommendations').query({ vibe: 'a' }).expect(400);
    }

    const response = await request(app.getHttpServer()).get('/recommendations').query({ vibe: 'a' }).expect(429);
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('serves the recent feed without the model limits', async () => {
    for (let i = 0; i < 7; i++) {
      const { body } = await request(app.getHttpServer()).get('/recommendations/recent').query({ limit: 3 }).expect(200);
      expect(Array.isArray(body.recent)).toBe(true);
      expect(body.recent.length).toBeLessThanOrEqual(3);
    }
  });

  it('rejects an invalid feed limit', async () => {
    await request(app.getHttpServer()).get('/recommendations/recent').query({ limit: 99 }).expect(400);
  });
});
