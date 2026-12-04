// Load apps/api/.env before anything reads process.env (PrismaService needs
// DATABASE_URL). In production the container gets real env vars; dotenv never
// overrides values that are already set.
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody: sign-in from AppHub checks its HMAC signature on the exact request bytes (hub/hub.controller.ts).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  // A gate signature carries the evidence snapshot the signer was shown; on a large gate (Gate 10: claims, SKUs, dossier rows) it passes the 100 kb default
  // and signing failed with 413. Keep a generous but bounded limit for JSON bodies.
  app.useBodyParser('json', { limit: '10mb' });
  app.use(cookieParser());
  // All routes live under /api — the same prefix the Vite dev proxy and the
  // production nginx reverse proxy route to this service.
  app.setGlobalPrefix('api');
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`MBc360 API listening on http://localhost:${port}/api`);
}

void bootstrap();
