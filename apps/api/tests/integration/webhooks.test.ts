/**
 * Integration tests for the Square webhook listener.
 *
 * These drive the real Express app end to end: a signed request in, a cache
 * invalidation observed by watching whether the next catalog request re-hits
 * (the mocked) Square.
 */

import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { computeSquareSignature } from '../../src/webhooks/webhook-signature.util';
import { createTestApp, type TestApp } from './test-app';
import { mockSquare, SQUARE_BASE } from './setup.js';
import { MAIN_LOCATION, singlePageCatalog } from './fixtures.js';

let ctx: TestApp;
let app: TestApp['server'];

beforeAll(async () => {
  ctx = await createTestApp();
  app = ctx.server;
});

afterAll(async () => {
  await ctx.app.close();
});

beforeEach(async () => {
  await ctx.cache.invalidateAll();
});

// Must match vitest.config.ts.
const SIGNATURE_KEY = 'test-webhook-signature-key';
const NOTIFICATION_URL = 'https://example.test/api/webhooks/square';

/** Counts catalog calls so cache invalidation is observable. */
function mockCatalog() {
  let calls = 0;
  mockSquare.use(
    http.post(`${SQUARE_BASE}/v2/catalog/search`, () => {
      calls += 1;
      return HttpResponse.json(singlePageCatalog);
    }),
  );
  return { callCount: () => calls };
}

/** Posts a webhook body with a correctly computed signature. */
function postSigned(body: unknown) {
  const raw = JSON.stringify(body);
  return request(app)
    .post('/api/webhooks/square')
    .set('Content-Type', 'application/json')
    .set(
      'x-square-hmacsha256-signature',
      computeSquareSignature(SIGNATURE_KEY, NOTIFICATION_URL, raw),
    )
    .send(raw);
}

describe('POST /api/webhooks/square', () => {
  it('busts the catalog cache on catalog.version.updated', async () => {
    const catalog = mockCatalog();

    // Prime the cache.
    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);
    const cached = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);
    expect(cached.headers['x-cache']).toBe('HIT');
    expect(catalog.callCount()).toBe(1);

    await postSigned({ type: 'catalog.version.updated', event_id: 'evt_1' }).expect(200);

    // The next request must go back to Square rather than serve a stale menu.
    const afterWebhook = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);
    expect(afterWebhook.headers['x-cache']).toBe('MISS');
    expect(catalog.callCount()).toBe(2);
  });

  it('acknowledges but ignores unrelated events', async () => {
    const catalog = mockCatalog();
    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    await postSigned({ type: 'payment.created', event_id: 'evt_2' }).expect(200);

    // Cache untouched — an unrelated event must not cost a Square round trip.
    const afterWebhook = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);
    expect(afterWebhook.headers['x-cache']).toBe('HIT');
    expect(catalog.callCount()).toBe(1);
  });

  it('rejects a request with an invalid signature', async () => {
    const catalog = mockCatalog();
    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    const response = await request(app)
      .post('/api/webhooks/square')
      .set('Content-Type', 'application/json')
      .set('x-square-hmacsha256-signature', 'not-a-valid-signature')
      .send(JSON.stringify({ type: 'catalog.version.updated' }))
      .expect(401);

    expect(response.body.error.code).toBe('UNAUTHORIZED');

    // An unverified caller must not be able to clear the cache — that would be
    // a free way to hammer Square through us.
    const afterWebhook = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);
    expect(afterWebhook.headers['x-cache']).toBe('HIT');
    expect(catalog.callCount()).toBe(1);
  });

  it('rejects a request with no signature header', async () => {
    await request(app)
      .post('/api/webhooks/square')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ type: 'catalog.version.updated' }))
      .expect(401);
  });

  it('rejects a body that was tampered with after signing', async () => {
    const signedBody = JSON.stringify({ type: 'catalog.version.updated', event_id: 'evt_3' });
    const signature = computeSquareSignature(SIGNATURE_KEY, NOTIFICATION_URL, signedBody);

    await request(app)
      .post('/api/webhooks/square')
      .set('Content-Type', 'application/json')
      .set('x-square-hmacsha256-signature', signature)
      .send(JSON.stringify({ type: 'catalog.version.updated', event_id: 'tampered' }))
      .expect(401);
  });
});
