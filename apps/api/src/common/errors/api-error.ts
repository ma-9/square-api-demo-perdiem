import type { ApiErrorCode } from '@perdiem/shared';

/**
 * An error carrying the HTTP status and client-safe code it should be rendered
 * as. `internalDetail` is operator-facing — logged, never serialized into a
 * response. Anything thrown that isn't an `ApiError` becomes a generic 500.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly internalDetail?: string;

  constructor(status: number, code: ApiErrorCode, message: string, internalDetail?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.internalDetail = internalDetail;
  }

  static badRequest(message: string): ApiError {
    return new ApiError(400, 'BAD_REQUEST', message);
  }

  static notFound(message: string): ApiError {
    return new ApiError(404, 'NOT_FOUND', message);
  }
}
