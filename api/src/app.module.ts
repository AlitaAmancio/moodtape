import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_PIPE } from '@nestjs/core';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { TracksModule } from './tracks/tracks.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '../.env',
      // The app refuses to start when a variable is missing or malformed.
      validationSchema: z.object({
        PORT: z.coerce.number().int().positive().default(3000),
        DATABASE_URL: z.url(),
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
    TracksModule,
  ],
  providers: [
    // Validates every parameter declared with { schema } and answers 400 when it fails.
    // Registered as a provider (not in main.ts) so that tests get it too.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
