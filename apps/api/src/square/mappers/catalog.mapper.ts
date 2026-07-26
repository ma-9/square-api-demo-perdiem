/**
 * Pure transformation from Square's catalog format into our menu format.
 *
 * Deliberately free of I/O and framework: every function takes plain objects
 * and returns plain objects, so the tricky parts (location presence rules,
 * related-object joins, variable pricing) are unit-testable without the network.
 */

import {
  UNCATEGORIZED_ID,
  UNCATEGORIZED_LABEL,
  type MenuCategoryGroup,
  type MenuItem,
  type MenuItemVariation,
  type Money,
} from '@perdiem/shared';
import type { SquareCatalogObject } from '../interfaces/square.interfaces';

/**
 * Decides whether a catalog object is visible at a given location.
 *
 * - `present_at_all_locations: true` — available everywhere *except* the
 *   locations in `absent_at_location_ids` (the easy-to-miss exclusion list).
 * - `present_at_all_locations: false` — available only at
 *   `present_at_location_ids`.
 *
 * A missing flag defaults to `false` (present nowhere), matching Square.
 */
export function isPresentAtLocation(object: SquareCatalogObject, locationId: string): boolean {
  if (object.present_at_all_locations === true) {
    return !object.absent_at_location_ids?.includes(locationId);
  }
  return object.present_at_location_ids?.includes(locationId) === true;
}

/** Indexes `related_objects` by id, so each join is O(1). */
export function indexById(objects: SquareCatalogObject[] = []): Map<string, SquareCatalogObject> {
  const index = new Map<string, SquareCatalogObject>();
  for (const object of objects) {
    if (object.id) index.set(object.id, object);
  }
  return index;
}

/**
 * Resolves an item's category id across Square's three generations of the
 * field, newest first: `categories[]` (lowest ordinal wins), then
 * `reporting_category`, then the deprecated `category_id`.
 */
export function resolveCategoryId(item: SquareCatalogObject['item_data']): string | null {
  const categories = item?.categories?.filter((category) => Boolean(category.id));

  if (categories && categories.length > 0) {
    const primary = [...categories].sort(
      (a, b) => (a.ordinal ?? Number.MAX_SAFE_INTEGER) - (b.ordinal ?? Number.MAX_SAFE_INTEGER),
    )[0];
    if (primary?.id) return primary.id;
  }

  return item?.reporting_category?.id ?? item?.category_id ?? null;
}

/** Joins the item's first image id against the related `CatalogImage` objects. */
export function resolveImageUrl(
  item: SquareCatalogObject['item_data'],
  related: Map<string, SquareCatalogObject>,
): string | null {
  for (const imageId of item?.image_ids ?? []) {
    const url = related.get(imageId)?.image_data?.url;
    if (url) return url;
  }
  return null;
}

/**
 * Maps a Square variation to ours. Price is `null` for VARIABLE_PRICING —
 * rendering it as $0.00 would misprice the menu.
 */
export function mapVariation(variation: SquareCatalogObject): MenuItemVariation | null {
  if (!variation.id) return null;

  const data = variation.item_variation_data;
  const priceMoney = data?.price_money;

  const price: Money | null =
    typeof priceMoney?.amount === 'number' && priceMoney.currency
      ? { amount: priceMoney.amount, currency: priceMoney.currency }
      : null;

  return {
    id: variation.id,
    name: data?.name?.trim() || 'Regular',
    price,
  };
}

/**
 * Maps a Square ITEM to a menu item. Returns `null` for objects that can't be
 * rendered (no id/name) or that have no variation available at this location.
 */
export function mapItem(
  object: SquareCatalogObject,
  locationId: string,
  related: Map<string, SquareCatalogObject>,
): { item: MenuItem; categoryId: string | null } | null {
  const data = object.item_data;
  if (!object.id || !data?.name) return null;

  const variations = (data.variations ?? [])
    .filter((variation) => isPresentAtLocation(variation, locationId))
    .map(mapVariation)
    .filter((variation): variation is MenuItemVariation => variation !== null);

  if (variations.length === 0) return null;

  const categoryId = resolveCategoryId(data);
  const categoryObject = categoryId ? related.get(categoryId) : undefined;

  return {
    categoryId,
    item: {
      id: object.id,
      name: data.name,
      description: data.description_plaintext?.trim() || data.description?.trim() || null,
      category: categoryObject?.category_data?.name?.trim() || UNCATEGORIZED_LABEL,
      image_url: resolveImageUrl(data, related),
      variations,
    },
  };
}

/**
 * Turns flat catalog pages into the grouped menu. Ordering is deterministic —
 * by category ordinal, then alphabetically — and `Uncategorized` is forced
 * last. Deleted/archived items and items not present at the location are
 * excluded.
 */
export function buildMenu(
  objects: SquareCatalogObject[],
  related: SquareCatalogObject[],
  locationId: string,
): MenuCategoryGroup[] {
  const relatedIndex = indexById(related);
  const groups = new Map<string, MenuCategoryGroup>();

  for (const object of objects) {
    if (object.is_deleted || object.item_data?.is_archived) continue;
    if (!isPresentAtLocation(object, locationId)) continue;

    const mapped = mapItem(object, locationId, relatedIndex);
    if (!mapped) continue;

    const groupId = mapped.categoryId ?? UNCATEGORIZED_ID;
    let group = groups.get(groupId);
    if (!group) {
      group = { id: groupId, name: mapped.item.category, items: [] };
      groups.set(groupId, group);
    }
    group.items.push(mapped.item);
  }

  const ordinalOf = (groupId: string): number => {
    if (groupId === UNCATEGORIZED_ID) return Number.MAX_SAFE_INTEGER;
    return relatedIndex.get(groupId)?.category_data?.ordinal ?? Number.MAX_SAFE_INTEGER - 1;
  };

  for (const group of groups.values()) {
    group.items.sort((a, b) => a.name.localeCompare(b.name));
  }

  return [...groups.values()].sort((a, b) => {
    const byOrdinal = ordinalOf(a.id) - ordinalOf(b.id);
    return byOrdinal !== 0 ? byOrdinal : a.name.localeCompare(b.name);
  });
}
