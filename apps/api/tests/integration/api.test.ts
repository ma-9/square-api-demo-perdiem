/**
 * Integration tests: HTTP request in, HTTP response out, through the real app.
 */

import { http, HttpResponse } from 'msw';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UNCATEGORIZED_LABEL } from '@perdiem/shared';
import { createTestApp, type TestApp } from './test-app';
import { mockSquare, SQUARE_BASE } from './setup.js';
import {
  locationsResponse,
  MAIN_LOCATION,
  OTHER_LOCATION,
  paginatedCatalogPageOne,
  paginatedCatalogPageTwo,
  singlePageCatalog,
} from './fixtures.js';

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
  // Caches are shared across the app instance; reset between tests so ordering
  // can't decide whether a request hits the mock or a cached earlier value.
  await ctx.cache.invalidateAll();
});

/** Registers a handler for the locations endpoint. */
function mockLocations(body: unknown, status = 200) {
  mockSquare.use(
    http.get(`${SQUARE_BASE}/v2/locations`, () => HttpResponse.json(body as never, { status })),
  );
}

/** Registers a catalog handler that returns each response in sequence. */
function mockCatalogPages(...pages: unknown[]) {
  const calls: Array<Record<string, unknown>> = [];
  let index = 0;

  mockSquare.use(
    http.post(`${SQUARE_BASE}/v2/catalog/search`, async ({ request: req }) => {
      calls.push((await req.json()) as Record<string, unknown>);
      const page = pages[Math.min(index, pages.length - 1)];
      index += 1;
      return HttpResponse.json(page as never);
    }),
  );

  return { calls, callCount: () => calls.length };
}

// ---------------------------------------------------------------------------
// GET /api/locations
// ---------------------------------------------------------------------------

describe('GET /api/locations', () => {
  it('returns only active locations, in the documented shape', async () => {
    mockLocations(locationsResponse);

    const response = await request(app).get('/api/locations').expect(200);

    expect(response.body.locations).toHaveLength(2);
    expect(response.body.locations.map((l: { id: string }) => l.id)).not.toContain('LOC_CLOSED');

    // Sorted by name, and the nested Square address flattened to one line.
    expect(response.body.locations[0]).toEqual({
      id: OTHER_LOCATION,
      name: 'Airport Kiosk',
      address: 'Queens, NY',
      timezone: 'America/New_York',
      status: 'ACTIVE',
    });
    expect(response.body.locations[1].address).toBe('123 Main St, Brooklyn, NY 11201');
  });

  it('sends the access token upstream but never back to the client', async () => {
    let authHeader: string | null = null;
    mockSquare.use(
      http.get(`${SQUARE_BASE}/v2/locations`, ({ request: req }) => {
        authHeader = req.headers.get('authorization');
        return HttpResponse.json(locationsResponse);
      }),
    );

    const response = await request(app).get('/api/locations').expect(200);

    expect(authHeader).toBe('Bearer test-token-not-a-real-credential');
    expect(JSON.stringify(response.body)).not.toContain('test-token');
  });

  it('returns an empty list rather than an error when the merchant has no locations', async () => {
    mockLocations({});

    const response = await request(app).get('/api/locations').expect(200);
    expect(response.body).toEqual({ locations: [] });
  });
});

// ---------------------------------------------------------------------------
// GET /api/catalog
// ---------------------------------------------------------------------------

describe('GET /api/catalog', () => {
  it('rejects a request with no location_id', async () => {
    const response = await request(app).get('/api/catalog').expect(400);

    expect(response.body).toEqual({
      error: { code: 'BAD_REQUEST', message: 'location_id query parameter is required' },
    });
  });

  it('rejects a blank location_id', async () => {
    await request(app).get('/api/catalog?location_id=%20%20').expect(400);
  });

  it('groups items by category with joined names, images and prices', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);

    expect(response.body.location_id).toBe(MAIN_LOCATION);
    // Mains (ordinal 1) before Drinks (ordinal 2).
    expect(response.body.categories.map((c: { name: string }) => c.name)).toEqual([
      'Mains',
      'Drinks',
    ]);

    const mains = response.body.categories[0];
    const burger = mains.items.find((i: { name: string }) => i.name === 'Cheeseburger');

    expect(burger).toEqual({
      id: 'ITEM_BURGER',
      name: 'Cheeseburger',
      description: 'A classic cheeseburger with all the trimmings.',
      category: 'Mains',
      image_url: 'https://cdn.example/burger.png',
      variations: [
        { id: 'VAR_BURGER_S', name: 'Single', price: { amount: 900, currency: 'USD' } },
        { id: 'VAR_BURGER_D', name: 'Double', price: { amount: 1250, currency: 'USD' } },
      ],
    });
  });

  it('sends a null image and a null price where Square has none', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);

    const fish = response.body.categories[0].items.find(
      (i: { name: string }) => i.name === 'Catch of the Day',
    );

    expect(fish.image_url).toBeNull();
    // Variable pricing must not be reported as $0.00.
    expect(fish.variations[0].price).toBeNull();
  });

  it('filters items by location, honouring the absent-at exclusion list', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);

    const names = response.body.categories.flatMap((c: { items: { name: string }[] }) =>
      c.items.map((i) => i.name),
    );

    // "Airport Soda" is present_at_all_locations but absent at this one.
    expect(names).not.toContain('Airport Soda');
    expect(names).toContain('House Coffee');
    expect(response.body.item_count).toBe(3);
  });

  it('returns a different menu for a different location from the same catalog', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${OTHER_LOCATION}`)
      .expect(200);

    const names = response.body.categories.flatMap((c: { items: { name: string }[] }) =>
      c.items.map((i) => i.name),
    );

    expect(names).toContain('Airport Soda');
    // Explicitly present only at the main location.
    expect(names).not.toContain('House Coffee');
  });

  it('drains every page of a paginated catalog before responding', async () => {
    // The single highest-value test here: an implementation that ignores the
    // cursor returns a menu that is quietly missing items, which looks like
    // working software right up until a merchant has more than one page.
    const catalog = mockCatalogPages(paginatedCatalogPageOne, paginatedCatalogPageTwo);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(200);

    expect(catalog.callCount()).toBe(2);
    // Page two's cursor was echoed back to Square on the follow-up call.
    expect(catalog.calls[0]?.cursor).toBeUndefined();
    expect(catalog.calls[1]?.cursor).toBe('CURSOR_PAGE_2');

    const names = response.body.categories.flatMap((c: { items: { name: string }[] }) =>
      c.items.map((i) => i.name),
    );
    expect(names).toContain('Cheeseburger');
    expect(names).toContain('House Coffee');

    // The Drinks category object only arrived on page two; related objects
    // must be accumulated across pages for this join to resolve.
    const coffeeGroup = response.body.categories.find((c: { name: string }) => c.name === 'Drinks');
    expect(coffeeGroup).toBeDefined();
    expect(coffeeGroup.name).not.toBe(UNCATEGORIZED_LABEL);
  });

  it('requests items with related objects included', async () => {
    const catalog = mockCatalogPages(singlePageCatalog);

    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    expect(catalog.calls[0]).toMatchObject({
      object_types: ['ITEM'],
      include_related_objects: true,
    });
  });

  it('returns an empty menu, not an error, when the location has no items', async () => {
    mockCatalogPages({ objects: [], related_objects: [] });

    const response = await request(app).get('/api/catalog?location_id=LOC_EMPTY').expect(200);

    expect(response.body.categories).toEqual([]);
    expect(response.body.item_count).toBe(0);
  });

  it('filters items server-side when given a search query', async () => {
    const catalog = mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}&q=coffee`)
      .expect(200);

    const names = response.body.categories.flatMap((c: { items: { name: string }[] }) =>
      c.items.map((i) => i.name),
    );

    // "House Coffee" matches; the burger, salad, etc. do not.
    expect(names).toEqual(['House Coffee']);
    expect(response.body.item_count).toBe(1);
    // Categories left with no match are dropped, not returned empty.
    expect(response.body.categories).toHaveLength(1);
    // Search reuses the same Square fetch — filtering is post-cache, not a
    // second upstream call.
    expect(catalog.callCount()).toBe(1);
  });

  it('matches the search against the description as well as the name', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}&q=trimmings`)
      .expect(200);

    const names = response.body.categories.flatMap((c: { items: { name: string }[] }) =>
      c.items.map((i) => i.name),
    );
    // "A classic cheeseburger with all the trimmings." matches on description.
    expect(names).toEqual(['Cheeseburger']);
  });

  it('returns an empty menu when the query matches nothing', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}&q=sushi`)
      .expect(200);

    expect(response.body.categories).toEqual([]);
    expect(response.body.item_count).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Caching
// ---------------------------------------------------------------------------

describe('caching', () => {
  it('serves a repeated catalog request from cache without calling Square again', async () => {
    const catalog = mockCatalogPages(singlePageCatalog);

    const first = await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);
    const second = await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    expect(first.headers['x-cache']).toBe('MISS');
    expect(second.headers['x-cache']).toBe('HIT');
    expect(catalog.callCount()).toBe(1);
    expect(second.body).toEqual(first.body);
  });

  it('caches per location rather than globally', async () => {
    const catalog = mockCatalogPages(singlePageCatalog);

    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);
    const other = await request(app)
      .get(`/api/catalog?location_id=${OTHER_LOCATION}`)
      .expect(200);

    // A second location must not be served the first location's menu.
    expect(other.headers['x-cache']).toBe('MISS');
    expect(catalog.callCount()).toBe(2);
  });

  it('serves categories from the catalog cache without a second Square call', async () => {
    const catalog = mockCatalogPages(singlePageCatalog);

    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);
    const categories = await request(app)
      .get(`/api/catalog/categories?location_id=${MAIN_LOCATION}`)
      .expect(200);

    expect(categories.headers['x-cache']).toBe('HIT');
    expect(catalog.callCount()).toBe(1);
  });

  it('caches locations across requests', async () => {
    let calls = 0;
    mockSquare.use(
      http.get(`${SQUARE_BASE}/v2/locations`, () => {
        calls += 1;
        return HttpResponse.json(locationsResponse);
      }),
    );

    await request(app).get('/api/locations').expect(200);
    const second = await request(app).get('/api/locations').expect(200);

    expect(second.headers['x-cache']).toBe('HIT');
    expect(calls).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// GET /api/catalog/categories
// ---------------------------------------------------------------------------

describe('GET /api/catalog/categories', () => {
  it('returns categories with item counts for the given location', async () => {
    mockCatalogPages(singlePageCatalog);

    const response = await request(app)
      .get(`/api/catalog/categories?location_id=${MAIN_LOCATION}`)
      .expect(200);

    expect(response.body).toEqual({
      location_id: MAIN_LOCATION,
      categories: [
        { id: 'CAT_MAINS', name: 'Mains', item_count: 2 },
        { id: 'CAT_DRINKS', name: 'Drinks', item_count: 1 },
      ],
    });
  });

  it('omits categories that have no items at this location', async () => {
    mockCatalogPages(singlePageCatalog);

    // At the airport, Drinks has an item but Mains still has both, so use a
    // location where a whole category drops out instead.
    const response = await request(app)
      .get(`/api/catalog/categories?location_id=${OTHER_LOCATION}`)
      .expect(200);

    const names = response.body.categories.map((c: { name: string }) => c.name);
    expect(names).toContain('Drinks');
    expect(response.body.categories.every((c: { item_count: number }) => c.item_count > 0)).toBe(
      true,
    );
  });

  it('requires a location_id', async () => {
    await request(app).get('/api/catalog/categories').expect(400);
  });
});

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------

describe('error handling', () => {
  it('maps a Square authentication failure to a clean 502 with no token leakage', async () => {
    mockSquare.use(
      http.get(`${SQUARE_BASE}/v2/locations`, () =>
        HttpResponse.json(
          {
            errors: [
              {
                category: 'AUTHENTICATION_ERROR',
                code: 'UNAUTHORIZED',
                detail: 'This request could not be authorized.',
              },
            ],
          },
          { status: 401 },
        ),
      ),
    );

    const response = await request(app).get('/api/locations').expect(502);

    expect(response.body).toEqual({
      error: {
        code: 'UPSTREAM_ERROR',
        message: 'Unable to reach the menu service. Please try again later.',
      },
    });

    const serialized = JSON.stringify(response.body);
    expect(serialized).not.toContain('test-token');
    expect(serialized).not.toContain('AUTHENTICATION_ERROR');
    expect(serialized).not.toContain('could not be authorized');
  });

  it('maps a Square rate limit to 429', async () => {
    mockSquare.use(
      http.post(`${SQUARE_BASE}/v2/catalog/search`, () =>
        HttpResponse.json(
          { errors: [{ category: 'RATE_LIMIT_ERROR', code: 'RATE_LIMITED' }] },
          { status: 429 },
        ),
      ),
    );

    const response = await request(app)
      .get(`/api/catalog?location_id=${MAIN_LOCATION}`)
      .expect(429);

    expect(response.body.error.code).toBe('RATE_LIMITED');
  });

  it('does not cache a failed upstream response', async () => {
    let calls = 0;
    mockSquare.use(
      http.post(`${SQUARE_BASE}/v2/catalog/search`, () => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json({ errors: [{ category: 'API_ERROR' }] }, { status: 500 })
          : HttpResponse.json(singlePageCatalog);
      }),
    );

    // A transient failure must not poison the cache for the whole TTL.
    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(502);
    const retry = await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    expect(retry.body.item_count).toBeGreaterThan(0);
    expect(calls).toBe(2);
  });

  it('handles a non-JSON response from Square without crashing', async () => {
    mockSquare.use(
      http.get(`${SQUARE_BASE}/v2/locations`, () =>
        HttpResponse.text('<html>502 Bad Gateway</html>', { status: 502 }),
      ),
    );

    const response = await request(app).get('/api/locations').expect(502);
    expect(response.body.error.code).toBe('UPSTREAM_ERROR');
  });

  it('returns a structured 404 for an unknown route', async () => {
    const response = await request(app).get('/api/does-not-exist').expect(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('stops paginating instead of looping forever on a repeating cursor', async () => {
    // Guards against an upstream bug turning into an unbounded loop that holds
    // the client connection open indefinitely.
    let calls = 0;
    mockSquare.use(
      http.post(`${SQUARE_BASE}/v2/catalog/search`, () => {
        calls += 1;
        return HttpResponse.json({ ...singlePageCatalog, cursor: 'NEVER_ENDING' });
      }),
    );

    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    expect(calls).toBe(50);
  }, 20_000);
});

// ---------------------------------------------------------------------------
// Health
// ---------------------------------------------------------------------------

describe('GET /health', () => {
  it('reports ok without touching Square', async () => {
    // No MSW handler is registered, and onUnhandledRequest is 'error', so this
    // passing proves the probe makes no upstream call.
    const response = await request(app).get('/health').expect(200);
    expect(response.body.status).toBe('ok');
  });
});

// ---------------------------------------------------------------------------
// Request logging
// ---------------------------------------------------------------------------

describe('request logging', () => {
  it('logs method, path, status and duration for each request', async () => {
    // The logging middleware writes through the Nest Logger; assert on the
    // recorded call rather than stdout (output is disabled in the test app).
    const { Logger } = await import('@nestjs/common');
    const spy = vi.spyOn(Logger.prototype, 'log');

    mockCatalogPages(singlePageCatalog);
    await request(app).get(`/api/catalog?location_id=${MAIN_LOCATION}`).expect(200);

    const line = spy.mock.calls
      .map(([message]) => message)
      .find((message): message is string => typeof message === 'string' && message.includes('/api/catalog'));

    expect(line).toBeDefined();
    expect(line).toMatch(/^GET \/api\/catalog\?location_id=LOC_MAIN 200 [\d.]+ms cache=miss$/);

    spy.mockRestore();
  });
});
