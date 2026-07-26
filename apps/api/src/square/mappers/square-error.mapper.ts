import type { ApiErrorCode } from '@perdiem/shared';
import { ApiError } from '../../common/errors/api-error';

/** A single error entry as returned by the Square API. */
export interface SquareApiError {
  category?: string;
  code?: string;
  detail?: string;
  field?: string;
}

/**
 * Translates a failed Square response into an `ApiError`, driven by Square's
 * error `category`. Upstream specifics are kept for the logs (`internalDetail`)
 * but never surface in the client message — echoing an upstream 401 to the
 * browser would blame the user for *our* credential problem.
 */
export function mapSquareError(httpStatus: number, errors: SquareApiError[] = []): ApiError {
  const first = errors[0];
  const category = first?.category;

  const internalDetail = first
    ? `square: ${httpStatus} ${category ?? 'UNKNOWN'}/${first.code ?? 'UNKNOWN'}${
        first.detail ? ` — ${first.detail}` : ''
      }`
    : `square: ${httpStatus} (no structured error body)`;

  const upstream = (message: string, status = 502, code: ApiErrorCode = 'UPSTREAM_ERROR') =>
    new ApiError(status, code, message, internalDetail);

  switch (category) {
    case 'AUTHENTICATION_ERROR':
      return upstream('Unable to reach the menu service. Please try again later.');

    case 'RATE_LIMIT_ERROR':
      return upstream('Too many requests. Please try again in a moment.', 429, 'RATE_LIMITED');

    case 'INVALID_REQUEST_ERROR':
      if (first?.code === 'NOT_FOUND') {
        return upstream('The requested resource was not found.', 404, 'NOT_FOUND');
      }
      return upstream('The menu service rejected the request.');

    default:
      if (httpStatus === 429) {
        return upstream('Too many requests. Please try again in a moment.', 429, 'RATE_LIMITED');
      }
      return upstream('The menu service is temporarily unavailable. Please try again later.');
  }
}
