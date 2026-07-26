/**
 * Unit tests for the Square → client error translation.
 *
 * The security-relevant assertion running through all of these: nothing from
 * the upstream body reaches the client-facing `message`.
 */

import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/common/errors/api-error';
import { mapSquareError } from '../../src/square/mappers/square-error.mapper';

describe('mapSquareError', () => {
  it('maps an authentication failure to 502, not 401', () => {
    // A bad server-side token is an upstream failure. Returning 401 would tell
    // the user *their* request was unauthorized, which is simply untrue and
    // sends them off debugging the wrong thing.
    const error = mapSquareError(401, [
      { category: 'AUTHENTICATION_ERROR', code: 'UNAUTHORIZED', detail: 'This request could not be authorized.' },
    ]);

    expect(error.status).toBe(502);
    expect(error.code).toBe('UPSTREAM_ERROR');
  });

  it('maps a rate limit error to 429', () => {
    const error = mapSquareError(429, [{ category: 'RATE_LIMIT_ERROR', code: 'RATE_LIMITED' }]);

    expect(error.status).toBe(429);
    expect(error.code).toBe('RATE_LIMITED');
  });

  it('maps a bare HTTP 429 with no structured body to 429', () => {
    const error = mapSquareError(429, []);

    expect(error.status).toBe(429);
    expect(error.code).toBe('RATE_LIMITED');
  });

  it('maps an upstream NOT_FOUND to 404', () => {
    const error = mapSquareError(404, [
      { category: 'INVALID_REQUEST_ERROR', code: 'NOT_FOUND', detail: 'Location not found.' },
    ]);

    expect(error.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });

  it('maps other invalid-request errors to 502, since they indicate our bug', () => {
    const error = mapSquareError(400, [
      { category: 'INVALID_REQUEST_ERROR', code: 'BAD_REQUEST', detail: 'Malformed query.' },
    ]);

    expect(error.status).toBe(502);
    expect(error.code).toBe('UPSTREAM_ERROR');
  });

  it('maps an unrecognised category to a generic 502', () => {
    const error = mapSquareError(500, [{ category: 'SOMETHING_NEW', code: 'WHO_KNOWS' }]);

    expect(error.status).toBe(502);
    expect(error.code).toBe('UPSTREAM_ERROR');
  });

  it('handles a response with no structured error body at all', () => {
    const error = mapSquareError(503);

    expect(error.status).toBe(502);
    expect(error.internalDetail).toContain('no structured error body');
  });

  it('keeps upstream detail for the logs but out of the client message', () => {
    const error = mapSquareError(401, [
      {
        category: 'AUTHENTICATION_ERROR',
        code: 'UNAUTHORIZED',
        detail: 'Token sq0atp-INTERNAL-SECRET is invalid',
      },
    ]);

    expect(error.internalDetail).toContain('sq0atp-INTERNAL-SECRET');
    expect(error.message).not.toContain('sq0atp');
    expect(error.message).not.toContain('INTERNAL-SECRET');
  });
});

describe('ApiError', () => {
  it('builds a 400 via the badRequest helper', () => {
    const error = ApiError.badRequest('location_id is required');

    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(400);
    expect(error.code).toBe('BAD_REQUEST');
    expect(error.message).toBe('location_id is required');
  });

  it('builds a 404 via the notFound helper', () => {
    const error = ApiError.notFound('nope');

    expect(error.status).toBe(404);
    expect(error.code).toBe('NOT_FOUND');
  });
});
