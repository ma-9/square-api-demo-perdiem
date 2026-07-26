/**
 * The API contract.
 *
 * These types are the single source of truth for every payload that crosses the
 * network boundary. `@perdiem/api` imports them to type its responses and
 * `@perdiem/web` imports them to type its fetches, so a change to a response
 * shape breaks compilation on both sides at once instead of failing silently at
 * runtime.
 *
 * Field names here are deliberately `snake_case` to match the shape specified in
 * the challenge brief (`image_url`, `item_count`, …). Internal service code uses
 * idiomatic `camelCase`; the mapping happens at the edge, in the route layer.
 *
 * This package is consumed directly as TypeScript source (the API runs through
 * `tsx`, the web app through Vite), so there is no build step to keep in sync.
 * It is types plus a couple of shared constants — nothing more.
 */

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/**
 * A monetary amount, kept in the smallest unit of its currency (cents for USD)
 * exactly as Square reports it.
 *
 * We deliberately do NOT send a pre-formatted string like "$12.50" from the
 * server: formatting is a presentation concern that depends on the viewer's
 * locale, so the client does it with `Intl.NumberFormat`.
 */
export interface Money {
  /** Amount in the currency's minor unit, e.g. 1250 means $12.50 for USD. */
  amount: number;
  /** ISO 4217 currency code, e.g. "USD". */
  currency: string;
}

// ---------------------------------------------------------------------------
// Locations
// ---------------------------------------------------------------------------

/**
 * Square models several location states, but the brief only asks us to
 * distinguish active from inactive — and `/api/locations` only ever returns
 * ACTIVE ones. The field is kept in the response anyway so the client never has
 * to infer it.
 */
export type LocationStatus = 'ACTIVE' | 'INACTIVE';

export interface Location {
  id: string;
  name: string;
  /**
   * The location's address flattened to a single display-ready line, e.g.
   * "1455 Market St, San Francisco, CA 94103".
   *
   * Square returns a nested address object with a dozen optional fields. The
   * only consumer here is a dropdown label, so we collapse it server-side
   * rather than pushing that formatting logic into the client. `null` when
   * Square has no address on file for the location.
   */
  address: string | null;
  /** IANA timezone, e.g. "America/New_York". `null` if Square omits it. */
  timezone: string | null;
  status: LocationStatus;
}

export interface LocationsResponse {
  locations: Location[];
}

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

/**
 * A single purchasable variation of an item — "Small", "Large", "12 inch".
 *
 * Every Square item has at least one variation; that is where price actually
 * lives. An item-level price does not exist in the Square data model.
 */
export interface MenuItemVariation {
  id: string;
  /**
   * Variation name, e.g. "Small". Square allows this to be empty for
   * single-variation items (the variation is then usually called "Regular").
   */
  name: string;
  /**
   * `null` when the variation uses VARIABLE_PRICING — the price is decided at
   * the point of sale, so there is genuinely nothing to display. The UI renders
   * these as "Variable" rather than "$0.00", which would be a lie.
   */
  price: Money | null;
}

export interface MenuItem {
  id: string;
  name: string;
  /** `null` when the merchant hasn't written one. */
  description: string | null;
  /**
   * Resolved category *name* (not id), joined from the catalog's related
   * objects. Items with no category resolve to `UNCATEGORIZED_LABEL` rather
   * than being dropped from the menu.
   */
  category: string;
  /**
   * Absolute URL of the item's first image, joined from the related
   * `CatalogImage` objects. `null` when the item has no image — the client
   * shows a placeholder.
   */
  image_url: string | null;
  /** Always at least one entry, ordered as Square returns them. */
  variations: MenuItemVariation[];
}

/** Items grouped under their category, which is how the menu is rendered. */
export interface MenuCategoryGroup {
  /**
   * Category id, or `UNCATEGORIZED_ID` for the synthetic catch-all group.
   * Used as the DOM anchor id for category navigation.
   */
  id: string;
  name: string;
  items: MenuItem[];
}

export interface CatalogResponse {
  location_id: string;
  /** Ordered for display: by Square's category ordinal, then alphabetically. */
  categories: MenuCategoryGroup[];
  /** Total item count across all groups — saves the client a reduce. */
  item_count: number;
}

/**
 * Lightweight category listing for the navigation tabs, so the client can
 * render navigation without waiting on (or re-deriving from) the full catalog.
 */
export interface CategorySummary {
  id: string;
  name: string;
  item_count: number;
}

export interface CategoriesResponse {
  location_id: string;
  categories: CategorySummary[];
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

/**
 * Every non-2xx response from this API has exactly this shape — no exceptions,
 * no raw upstream payloads leaking through. See `apps/api/src/lib/errors.ts`.
 */
export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export type ApiErrorCode =
  /** The request was malformed — e.g. a missing `location_id`. */
  | 'BAD_REQUEST'
  /** Authentication failed — e.g. a webhook with a bad signature. */
  | 'UNAUTHORIZED'
  /** The requested resource does not exist upstream. */
  | 'NOT_FOUND'
  /** Too many requests, upstream or otherwise. */
  | 'RATE_LIMITED'
  /** Square rejected or failed our call. Deliberately opaque to the client. */
  | 'UPSTREAM_ERROR'
  /** Anything unhandled. */
  | 'INTERNAL_ERROR';

// ---------------------------------------------------------------------------
// Shared constants
// ---------------------------------------------------------------------------

/**
 * Synthetic category used for items Square returns without a resolvable
 * category. Dropping such items would silently hide part of the merchant's
 * menu, which is worse than showing them under a generic heading.
 */
export const UNCATEGORIZED_ID = '__uncategorized__';
export const UNCATEGORIZED_LABEL = 'Uncategorized';

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

/**
 * Filters a grouped menu to items whose name or description matches `query`,
 * dropping any category left with no matches.
 *
 * Defined here so the backend (`/api/catalog?q=`) and any client apply exactly
 * the same matching rules — case-insensitive substring over name + description.
 * The input is never mutated.
 */
export function searchMenu(categories: MenuCategoryGroup[], query: string): MenuCategoryGroup[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return categories;

  return categories
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        `${item.name} ${item.description ?? ''}`.toLowerCase().includes(needle),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

/** Total number of items across every category group. */
export function countMenuItems(categories: MenuCategoryGroup[]): number {
  return categories.reduce((total, group) => total + group.items.length, 0);
}
