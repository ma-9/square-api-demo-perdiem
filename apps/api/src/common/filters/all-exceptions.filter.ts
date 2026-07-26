import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Response } from 'express';
import type { ApiErrorCode, ApiErrorResponse } from '@perdiem/shared';
import { ApiError } from '../errors/api-error';

const STATUS_TO_CODE: Record<number, ApiErrorCode> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  404: 'NOT_FOUND',
  429: 'RATE_LIMITED',
};

const GENERIC_MESSAGE: Record<ApiErrorCode, string> = {
  BAD_REQUEST: 'The request was invalid.',
  UNAUTHORIZED: 'Not authorized.',
  NOT_FOUND: 'The requested resource was not found.',
  RATE_LIMITED: 'Too many requests. Please try again in a moment.',
  UPSTREAM_ERROR: 'The menu service is temporarily unavailable. Please try again later.',
  INTERNAL_ERROR: 'Something went wrong. Please try again.',
};

/**
 * The single place that writes an error response. Every failure — thrown
 * `ApiError`, framework `HttpException`, or an unhandled bug — is normalized to
 * the one documented shape, with upstream detail logged but never serialized.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (response.headersSent) return;

    const { status, code, message, internalDetail } = this.normalize(exception);

    if (internalDetail) this.logger.error(`${code}: ${message}`, internalDetail);
    else if (status >= 500) this.logger.error(`${code}: ${message}`);

    const body: ApiErrorResponse = { error: { code, message } };
    response.status(status).json(body);
  }

  private normalize(exception: unknown): {
    status: number;
    code: ApiErrorCode;
    message: string;
    internalDetail?: string;
  } {
    if (exception instanceof ApiError) {
      return {
        status: exception.status,
        code: exception.code,
        message: exception.message,
        internalDetail: exception.internalDetail,
      };
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code = STATUS_TO_CODE[status] ?? 'INTERNAL_ERROR';
      return { status, code, message: GENERIC_MESSAGE[code] };
    }

    return {
      status: 500,
      code: 'INTERNAL_ERROR',
      message: GENERIC_MESSAGE.INTERNAL_ERROR,
      internalDetail: exception instanceof Error ? (exception.stack ?? exception.message) : String(exception),
    };
  }
}
