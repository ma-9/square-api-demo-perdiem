import { Injectable, Logger, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { X_CACHE_HEADER } from '../constants';

/**
 * Logs method, path, status, duration and cache result for every request.
 *
 * Hooked to the response's `finish` event rather than the handler return, so it
 * reports the status actually written — including error-filter responses — and
 * can read the `X-Cache` header the controller set.
 */
@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const cache = res.getHeader(X_CACHE_HEADER);

      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms` +
          (cache ? ` cache=${String(cache).toLowerCase()}` : ''),
      );
    });

    next();
  }
}
