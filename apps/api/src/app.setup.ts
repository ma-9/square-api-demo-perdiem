import type { INestApplication } from '@nestjs/common';
import type { Express } from 'express';

/**
 * Runtime configuration shared by the real bootstrap and the test harness, so
 * both exercise an identically-configured app. (Global pipe and exception
 * filter are registered as module providers in AppModule.)
 */
export function configureApp(app: INestApplication): void {
  const instance = app.getHttpAdapter().getInstance() as Express;
  instance.set('trust proxy', true);
  instance.disable('x-powered-by');

  // Stop accepting connections, drain in-flight requests, then exit on SIGTERM.
  app.enableShutdownHooks();
}
