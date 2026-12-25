import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  // Rate limits count per client address: without this, every visitor of the web app would
  // share the address of the Next.js server that calls the API for them.
  app.set('trust proxy', config.getOrThrow<string>('TRUST_PROXY'));
  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
