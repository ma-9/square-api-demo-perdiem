import 'reflect-metadata';
import { Logger, type LogLevel as NestLogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import type { AppConfig, LogLevel } from './config/configuration';

const LOG_LEVELS: Record<LogLevel, NestLogLevel[]> = {
  silent: [],
  info: ['error', 'warn', 'log'],
  debug: ['error', 'warn', 'log', 'debug', 'verbose'],
};

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    // Square webhook signatures are computed over the raw payload.
    rawBody: true,
    logger: LOG_LEVELS[(process.env.LOG_LEVEL as LogLevel) ?? 'info'],
  });

  configureApp(app);

  const config = app.get(ConfigService<AppConfig, true>);
  const port = config.get('port', { infer: true });
  const square = config.get('square', { infer: true });

  await app.listen(port);

  new Logger('Bootstrap').log(
    `API listening on http://localhost:${port} (square=${square.environment})`,
  );
}

void bootstrap();
