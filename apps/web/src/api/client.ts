/**
 * Typed fetch wrapper for this app's API.
 *
 * Response types come from `@perdiem/shared`, the same definitions the server
 * uses to build them, so a contract change is a compile error rather than a
 * runtime surprise.
 */

import type {
  ApiErrorResponse,
  CatalogResponse,
  CategoriesResponse,
  LocationsResponse,
} from '@perdiem/shared';

/**
 * An error carrying the server's client-safe message, so the UI can show what
 * actually went wrong instead of a generic "something failed".
 */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, { signal, headers: { Accept: 'application/json' } });
  } catch (cause) {
    // Let cancellation propagate untouched — an aborted request is not an
    // error the user should ever see, it means they moved on.
    if (cause instanceof DOMException && cause.name === 'AbortError') throw cause;

    throw new ApiRequestError(
      0,
      'NETWORK_ERROR',
      'Could not connect. Check your connection and try again.',
    );
  }

  if (!response.ok) {
    // The server guarantees this shape, but a proxy or gateway in front of it
    // may not, so fall back rather than throwing while building the error.
    let message = 'Something went wrong. Please try again.';
    let code = 'UNKNOWN';

    try {
      const body = (await response.json()) as ApiErrorResponse;
      if (body?.error?.message) message = body.error.message;
      if (body?.error?.code) code = body.error.code;
    } catch {
      // Keep the defaults.
    }

    throw new ApiRequestError(response.status, code, message);
  }

  return (await response.json()) as T;
}

export const api = {
  getLocations: (signal?: AbortSignal) => request<LocationsResponse>('/api/locations', signal),

  /**
   * @param q Optional search term. When set, the server returns only matching
   *   items (still grouped), filtered against the cached menu.
   */
  getCatalog: (locationId: string, q?: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ location_id: locationId });
    if (q) params.set('q', q);
    return request<CatalogResponse>(`/api/catalog?${params.toString()}`, signal);
  },

  getCategories: (locationId: string, signal?: AbortSignal) => {
    const params = new URLSearchParams({ location_id: locationId });
    return request<CategoriesResponse>(`/api/catalog/categories?${params.toString()}`, signal);
  },
};
