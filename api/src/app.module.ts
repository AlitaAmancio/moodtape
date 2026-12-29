import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { AiModule } from '@nestjs/ai';
import { Logger, Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { DrizzleModule } from '@nestjs/drizzle';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { CatalogModule } from './catalog/catalog.module.js';
import { RecommendationsModule } from './recommendations/recommendations.module.js';
import { TracksModule } from './tracks/tracks.module.js';

const DAY_MS = 24 * 60 * 60 * 1000;

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env',
      // The app refuses to start when a variable is missing or malformed.
      validationSchema: z.object({
        PORT: z.coerce.number().int().positive().default(3000),
        DATABASE_URL: z.url(),
        // Optional: without a key the model calls fail and the API falls back to audio similarity.
        GEMINI_API_KEY: z.string().min(1).optional(),
        GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
        GEMINI_FALLBACK_MODEL: z.string().min(1).default('gemini-3.5-flash'),
        // Which proxies may set X-Forwarded-For, in Express's 'trust proxy' syntax. 'loopback':
        // the Next.js server on the same machine, which forwards the visitor's address.
        TRUST_PROXY: z.string().min(1).default('loopback'),
      }),
    }),
    // Schema changes go through migrations (npm run db:migrate), not at startup:
    // see api/drizzle.config.ts and api/drizzle/.
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: config.getOrThrow<string>('DATABASE_URL'),
      }),
    }),
    AiModule.forRootAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const google = createGoogleGenerativeAI({ apiKey: config.get<string>('GEMINI_API_KEY') });
        return {
          models: {
            // Free-tier quotas are per model: when the main one runs out, calls move to the other.
            default: { model: google(config.getOrThrow<string>('GEMINI_MODEL')), fallback: 'reserve' },
            reserve: google(config.getOrThrow<string>('GEMINI_FALLBACK_MODEL')),
          },
          // Retries cover the free tier's 429 and 503 answers. A call answers in about 200-400
          // output tokens: the cap bounds what a request crafted to make the model ramble can spend.
          defaults: { timeout: '30s', retry: { attempts: 3 }, maxOutputTokens: 1_500 },
          onUsage: ({ label, model, usage, durationMs, finishReason }) =>
            new Logger('AiUsage').log(
              `${label} ${model.modelId}: ${usage.inputTokens} in, ${usage.outputTokens} out ` +
                `(${usage.reasoningTokens} reasoning), ${durationMs} ms, ${finishReason}`,
            ),
        };
      },
    }),
    // In memory. Recommendations set stricter limits of their own.
    ThrottlerModule.forRoot({
      throttlers: [
        { ttl: 60_000, limit: 60 },
        { name: 'day', ttl: DAY_MS, limit: 5_000 },
        // One counter for every client: a cap that holds even if a client fakes its address.
        { name: 'everyone', ttl: DAY_MS, limit: 1_000_000, getTracker: () => 'everyone' },
      ],
    }),
    TracksModule,
    CatalogModule,
    RecommendationsModule,
  ],
  providers: [
    // Validates every parameter declared with { schema } and answers 400 when it fails.
    // Registered as a provider (not in main.ts) so that tests get it too.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
