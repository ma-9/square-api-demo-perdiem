import { Module, ValidationPipe, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { CacheModule } from './cache/cache.module';
import { CatalogModule } from './catalog/catalog.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { LoggingMiddleware } from './common/middleware/logging.middleware';
import { validationExceptionFactory } from './common/validation.factory';
import { ConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';
import { LocationsModule } from './locations/locations.module';
import { SquareModule } from './square/square.module';
import { WebhooksModule } from './webhooks/webhooks.module';

/**
 * When `WEB_DIST_DIR` is set (single-container deploy), the API also serves the
 * built SPA on the same origin. `/api/*` is excluded so unmatched API routes
 * still return a JSON 404 rather than the HTML shell.
 */
const webDistDir = process.env.WEB_DIST_DIR;
const staticModules = webDistDir
  ? [
      ServeStaticModule.forRoot({
        rootPath: webDistDir,
        exclude: ['/api/(.*)'],
        serveStaticOptions: { index: false },
      }),
    ]
  : [];

@Module({
  imports: [
    ConfigModule,
    CacheModule,
    SquareModule,
    CatalogModule,
    LocationsModule,
    WebhooksModule,
    HealthModule,
    ...staticModules,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        exceptionFactory: validationExceptionFactory,
      }),
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(LoggingMiddleware).forRoutes('*');
  }
}
