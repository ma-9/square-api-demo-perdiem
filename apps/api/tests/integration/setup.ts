/**
 * Integration test harness (MSW boundary).
 *
 * These tests exercise the *real* NestJS app — real controllers, pipes, filter,
 * services, cache — with only the outermost boundary replaced. MSW intercepts
 * at the HTTP layer, so the Square client's own fetch, headers, status and
 * JSON parsing all genuinely run; the only thing that isn't real is Square.
 */

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

/** Must match SQUARE_ENVIRONMENT in vitest.config.ts. */
export const SQUARE_BASE = 'https://connect.squareupsandbox.com';

export const mockSquare = setupServer();

beforeAll(() => {
  mockSquare.listen({
    // Supertest drives the app over loopback, so MSW sees those requests too;
    // they must pass through. Anything non-loopback is an unanticipated call to
    // the real Square API and should fail loudly.
    onUnhandledRequest(request, print) {
      const { hostname } = new URL(request.url);
      if (hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1') return;
      print.error();
    },
  });
});

afterEach(() => {
  mockSquare.resetHandlers();
});

afterAll(() => {
  mockSquare.close();
});
