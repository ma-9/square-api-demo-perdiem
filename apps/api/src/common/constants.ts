export const SQUARE_API_VERSION = '2025-01-23';
export const SQUARE_REQUEST_TIMEOUT_MS = 10_000;

/** Square's maximum page size for catalog search. Fewer pages, fewer calls. */
export const CATALOG_PAGE_LIMIT = 1000;

/**
 * Hard ceiling on catalog pages per request. A cursor loop driven by upstream
 * data is unbounded; a non-advancing cursor would otherwise spin forever. At
 * 1000 items/page this allows a 50,000-item catalog.
 */
export const CATALOG_MAX_PAGES = 50;

export const CACHE_KEYS = {
  locations: 'locations',
  catalogPrefix: 'catalog:',
} as const;

export const catalogCacheKey = (locationId: string): string => `${CACHE_KEYS.catalogPrefix}${locationId}`;

export const X_CACHE_HEADER = 'X-Cache';
export const SQUARE_SIGNATURE_HEADER = 'x-square-hmacsha256-signature';

export const LOCATION_ID_REQUIRED = 'location_id query parameter is required';
