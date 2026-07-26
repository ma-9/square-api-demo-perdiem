import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Server } from 'node:http';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { CacheService } from '../../src/cache/cache.service';

export interface TestApp {
  app: INestApplication;
  server: Server;
  cache: CacheService;
}

/** Boots the real Nest app for supertest, matching the production configuration. */
export async function createTestApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

  const app = moduleRef.createNestApplication({ rawBody: true, logger: false });
  configureApp(app);
  await app.init();

  return {
    app,
    server: app.getHttpServer() as Server,
    cache: app.get(CacheService),
  };
}
