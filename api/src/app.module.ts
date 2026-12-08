import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { z } from 'zod';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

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
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
