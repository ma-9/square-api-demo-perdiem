/**
 * Hand-written types for the subset of the Square REST API we consume.
 *
 * Why not the official SDK? See the README trade-offs section — the short
 * version is that this service is a thin proxy over three endpoints, the SDK
 * has churned through several incompatible rewrites, and it models money
 * amounts as `BigInt` (which `JSON.stringify` refuses to serialize). Owning
 * ~80 lines of types buys predictability and makes the HTTP layer exactly
 * mockable in tests.
 *
 * Everything here is modelled as optional unless Square documents it as always
 * present, because a proxy that assumes structure it hasn't verified is a proxy
 * that throws on real-world data.
 */

// ---------------------------------------------------------------------------
// Common
// ---------------------------------------------------------------------------

export interface SquareMoney {
  /**
   * Amount in the currency's minor unit. Square documents this as an integer;
   * the REST API returns it as a JSON number.
   */
  amount?: number;
  currency?: string;
}

export interface SquareAddress {
  address_line_1?: string;
  address_line_2?: string;
  address_line_3?: string;
  locality?: string; // city
  administrative_district_level_1?: string; // state / province
  postal_code?: string;
  country?: string;
}

// ---------------------------------------------------------------------------
// Locations — GET /v2/locations
// ---------------------------------------------------------------------------

export interface SquareLocation {
  id?: string;
  name?: string;
  address?: SquareAddress;
  timezone?: string;
  status?: string;
}

export interface SquareListLocationsResponse {
  locations?: SquareLocation[];
}

// ---------------------------------------------------------------------------
// Catalog — POST /v2/catalog/search
// ---------------------------------------------------------------------------

/**
 * Fields shared by every catalog object, and the ones that decide whether an
 * object is visible at a given location. All three matter — see
 * `isPresentAtLocation`.
 */
export interface SquareCatalogObjectBase {
  type?: string;
  id?: string;
  is_deleted?: boolean;
  present_at_all_locations?: boolean;
  present_at_location_ids?: string[];
  absent_at_location_ids?: string[];
}

export interface SquareCatalogItemVariation {
  name?: string;
  /** Absent for VARIABLE_PRICING variations — the price is set at checkout. */
  price_money?: SquareMoney;
  pricing_type?: 'FIXED_PRICING' | 'VARIABLE_PRICING' | string;
  ordinal?: number;
}

/**
 * The newer per-item category link. Square added this (alongside
 * `reporting_category`) when items gained support for multiple categories,
 * deprecating the singular `category_id`.
 */
export interface SquareCatalogObjectCategory {
  id?: string;
  ordinal?: number;
}

export interface SquareCatalogItem {
  name?: string;
  description?: string;
  /**
   * Square's newer plain-text description field. When both are present this one
   * is authoritative; `description` may contain legacy HTML.
   */
  description_plaintext?: string;
  /** @deprecated by Square in favour of `categories` / `reporting_category`. */
  category_id?: string;
  categories?: SquareCatalogObjectCategory[];
  reporting_category?: SquareCatalogObjectCategory;
  image_ids?: string[];
  variations?: SquareCatalogObject[];
  is_archived?: boolean;
}

export interface SquareCatalogCategory {
  name?: string;
  ordinal?: number;
}

export interface SquareCatalogImage {
  name?: string;
  url?: string;
  caption?: string;
}

/**
 * A catalog object. Square uses a single polymorphic envelope discriminated by
 * `type`, with the payload on a type-specific `*_data` key.
 */
export interface SquareCatalogObject extends SquareCatalogObjectBase {
  item_data?: SquareCatalogItem;
  item_variation_data?: SquareCatalogItemVariation;
  category_data?: SquareCatalogCategory;
  image_data?: SquareCatalogImage;
}

export interface SquareSearchCatalogObjectsRequest {
  object_types?: string[];
  include_related_objects?: boolean;
  include_deleted_objects?: boolean;
  cursor?: string;
  limit?: number;
}

export interface SquareSearchCatalogObjectsResponse {
  objects?: SquareCatalogObject[];
  /** Categories and images referenced by `objects`, joined by id. */
  related_objects?: SquareCatalogObject[];
  /** Present when more pages remain. Absent on the final page. */
  cursor?: string;
}
