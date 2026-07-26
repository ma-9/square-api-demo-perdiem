import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { AppConfig } from '../../config/configuration';
import { SQUARE_API_VERSION, SQUARE_REQUEST_TIMEOUT_MS } from '../../common/constants';
import { ApiError } from '../../common/errors/api-error';
import { mapSquareError, type SquareApiError } from '../mappers/square-error.mapper';
import type {
  SquareListLocationsResponse,
  SquareSearchCatalogObjectsRequest,
  SquareSearchCatalogObjectsResponse,
} from '../interfaces/square.interfaces';

/**
 * The only class that knows the Square access token exists. Everything above it
 * works with typed request/response objects, keeping the credential in one
 * auditable place. All failure modes converge on an `ApiError`.
 */
@Injectable()
export class SquareClient {
  private readonly accessToken: string;
  private readonly baseUrl: string;

  constructor(config: ConfigService<AppConfig, true>) {
    const square = config.get('square', { infer: true });
    this.accessToken = square.accessToken;
    this.baseUrl = square.baseUrl;
  }

  listLocations(): Promise<SquareListLocationsResponse> {
    return this.request<SquareListLocationsResponse>('/v2/locations', { method: 'GET' });
  }

  /** One page of `SearchCatalogObjects`. Pagination is handled a layer up. */
  searchCatalogObjects(
    body: SquareSearchCatalogObjectsRequest,
  ): Promise<SquareSearchCatalogObjectsResponse> {
    return this.request<SquareSearchCatalogObjectsResponse>('/v2/catalog/search', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SQUARE_REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        ...init,
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Square-Version': SQUARE_API_VERSION,
          'Content-Type': 'application/json',
          ...init.headers,
        },
      });
    } catch (cause) {
      const aborted = cause instanceof Error && cause.name === 'AbortError';
      throw new ApiError(
        aborted ? 504 : 502,
        'UPSTREAM_ERROR',
        aborted
          ? 'The menu service took too long to respond. Please try again.'
          : 'Could not reach the menu service. Please try again later.',
        `square request to ${path} failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      );
    } finally {
      clearTimeout(timeout);
    }

    // Read once as text so a non-JSON error page doesn't blow up before mapping.
    const raw = await response.text();
    let parsed: unknown;
    try {
      parsed = raw ? JSON.parse(raw) : {};
    } catch {
      parsed = undefined;
    }

    if (!response.ok) {
      const errors = (parsed as { errors?: SquareApiError[] } | undefined)?.errors ?? [];
      throw mapSquareError(response.status, errors);
    }

    if (parsed === undefined) {
      throw new ApiError(
        502,
        'UPSTREAM_ERROR',
        'Received an unreadable response from the menu service.',
        `square returned a 2xx with a non-JSON body from ${path}`,
      );
    }

    return parsed as T;
  }
}
