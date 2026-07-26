/**
 * Square-shaped fixtures for the integration tests.
 *
 * Modelled on real `SearchCatalogObjects` responses: items carry presence
 * flags, categories and images arrive in `related_objects` and must be joined
 * by id, and prices live on variations rather than on the item.
 */

import type {
  SquareCatalogObject,
  SquareListLocationsResponse,
  SquareSearchCatalogObjectsResponse,
} from '../../src/square/interfaces/square.interfaces';

export const MAIN_LOCATION = 'LOC_MAIN';
export const OTHER_LOCATION = 'LOC_OTHER';

export const locationsResponse: SquareListLocationsResponse = {
  locations: [
    {
      id: MAIN_LOCATION,
      name: 'Downtown',
      status: 'ACTIVE',
      timezone: 'America/New_York',
      address: {
        address_line_1: '123 Main St',
        locality: 'Brooklyn',
        administrative_district_level_1: 'NY',
        postal_code: '11201',
      },
    },
    {
      id: OTHER_LOCATION,
      name: 'Airport Kiosk',
      status: 'ACTIVE',
      timezone: 'America/New_York',
      address: { locality: 'Queens', administrative_district_level_1: 'NY' },
    },
    {
      id: 'LOC_CLOSED',
      name: 'Former Location',
      status: 'INACTIVE',
      timezone: 'America/New_York',
    },
  ],
};

export const relatedObjects: SquareCatalogObject[] = [
  { id: 'CAT_MAINS', type: 'CATEGORY', category_data: { name: 'Mains', ordinal: 1 } },
  { id: 'CAT_DRINKS', type: 'CATEGORY', category_data: { name: 'Drinks', ordinal: 2 } },
  {
    id: 'IMG_BURGER',
    type: 'IMAGE',
    image_data: { url: 'https://cdn.example/burger.png' },
  },
];

/** Available everywhere, has an image, has three sizes. */
export const burger: SquareCatalogObject = {
  id: 'ITEM_BURGER',
  type: 'ITEM',
  present_at_all_locations: true,
  item_data: {
    name: 'Cheeseburger',
    description: 'A classic cheeseburger with all the trimmings.',
    category_id: 'CAT_MAINS',
    image_ids: ['IMG_BURGER'],
    variations: [
      {
        id: 'VAR_BURGER_S',
        present_at_all_locations: true,
        item_variation_data: { name: 'Single', price_money: { amount: 900, currency: 'USD' } },
      },
      {
        id: 'VAR_BURGER_D',
        present_at_all_locations: true,
        item_variation_data: { name: 'Double', price_money: { amount: 1250, currency: 'USD' } },
      },
    ],
  },
};

/** No image, variable pricing — exercises both null paths. */
export const marketFish: SquareCatalogObject = {
  id: 'ITEM_FISH',
  type: 'ITEM',
  present_at_all_locations: true,
  item_data: {
    name: 'Catch of the Day',
    category_id: 'CAT_MAINS',
    variations: [
      {
        id: 'VAR_FISH',
        present_at_all_locations: true,
        item_variation_data: { name: 'Market Price', pricing_type: 'VARIABLE_PRICING' },
      },
    ],
  },
};

/** Present at all locations *except* the main one — the exclusion-list case. */
export const airportOnlySoda: SquareCatalogObject = {
  id: 'ITEM_SODA',
  type: 'ITEM',
  present_at_all_locations: true,
  absent_at_location_ids: [MAIN_LOCATION],
  item_data: {
    name: 'Airport Soda',
    category_id: 'CAT_DRINKS',
    variations: [
      {
        id: 'VAR_SODA',
        present_at_all_locations: true,
        item_variation_data: { name: 'Can', price_money: { amount: 300, currency: 'USD' } },
      },
    ],
  },
};

/** Explicitly present only at the main location. */
export const localCoffee: SquareCatalogObject = {
  id: 'ITEM_COFFEE',
  type: 'ITEM',
  present_at_all_locations: false,
  present_at_location_ids: [MAIN_LOCATION],
  item_data: {
    name: 'House Coffee',
    description: 'Locally roasted.',
    category_id: 'CAT_DRINKS',
    variations: [
      {
        id: 'VAR_COFFEE',
        present_at_all_locations: true,
        item_variation_data: { name: 'Regular', price_money: { amount: 400, currency: 'USD' } },
      },
    ],
  },
};

/** A single-page response containing everything. */
export const singlePageCatalog: SquareSearchCatalogObjectsResponse = {
  objects: [burger, marketFish, airportOnlySoda, localCoffee],
  related_objects: relatedObjects,
};

/**
 * A two-page response. The category object lives only on page two, so a
 * implementation that stops after the first page — or that maps each page in
 * isolation instead of accumulating first — will fail to resolve the drink
 * category and land those items in "Uncategorized".
 */
export const paginatedCatalogPageOne: SquareSearchCatalogObjectsResponse = {
  objects: [burger, marketFish],
  related_objects: [relatedObjects[0]!, relatedObjects[2]!],
  cursor: 'CURSOR_PAGE_2',
};

export const paginatedCatalogPageTwo: SquareSearchCatalogObjectsResponse = {
  objects: [localCoffee],
  related_objects: [relatedObjects[1]!],
  // No cursor — this is the final page.
};
