/**
 * Unit tests — pure functions only.
 *
 * No HTTP, no Express, no mocks: every function under test takes plain objects
 * and returns plain objects. These cover the transformation rules that are
 * easy to get subtly wrong and hard to notice in a running app.
 */

import { describe, expect, it } from 'vitest';
import { UNCATEGORIZED_ID, UNCATEGORIZED_LABEL } from '@perdiem/shared';
import {
  buildMenu,
  indexById,
  isPresentAtLocation,
  mapItem,
  mapVariation,
  resolveCategoryId,
  resolveImageUrl,
} from '../../src/square/mappers/catalog.mapper';
import type { SquareCatalogObject } from '../../src/square/interfaces/square.interfaces';

const LOCATION = 'LOC_MAIN';
const OTHER_LOCATION = 'LOC_OTHER';

describe('isPresentAtLocation', () => {
  it('includes an object present at all locations', () => {
    expect(isPresentAtLocation({ present_at_all_locations: true }, LOCATION)).toBe(true);
  });

  it('excludes an object present at all locations but explicitly absent at this one', () => {
    // The case most implementations miss: `absent_at_location_ids` overrides
    // the present-everywhere flag. Getting this wrong shows a merchant items
    // they deliberately removed from that store.
    expect(
      isPresentAtLocation(
        { present_at_all_locations: true, absent_at_location_ids: [LOCATION] },
        LOCATION,
      ),
    ).toBe(false);
  });

  it('includes an object explicitly present at this location', () => {
    expect(
      isPresentAtLocation(
        { present_at_all_locations: false, present_at_location_ids: [LOCATION] },
        LOCATION,
      ),
    ).toBe(true);
  });

  it('excludes an object present only at a different location', () => {
    expect(
      isPresentAtLocation(
        { present_at_all_locations: false, present_at_location_ids: [OTHER_LOCATION] },
        LOCATION,
      ),
    ).toBe(false);
  });

  it('excludes an object with no presence information at all', () => {
    // Square's documented default for the flag is false, so "no information"
    // must mean "not present" rather than "present everywhere".
    expect(isPresentAtLocation({}, LOCATION)).toBe(false);
  });
});

describe('resolveCategoryId', () => {
  it('prefers the modern categories[] field', () => {
    expect(
      resolveCategoryId({
        categories: [{ id: 'CAT_NEW', ordinal: 1 }],
        reporting_category: { id: 'CAT_REPORTING' },
        category_id: 'CAT_LEGACY',
      }),
    ).toBe('CAT_NEW');
  });

  it('picks the lowest-ordinal category when an item has several', () => {
    expect(
      resolveCategoryId({
        categories: [
          { id: 'CAT_SECOND', ordinal: 5 },
          { id: 'CAT_FIRST', ordinal: 2 },
        ],
      }),
    ).toBe('CAT_FIRST');
  });

  it('falls back to reporting_category when categories[] is absent', () => {
    expect(
      resolveCategoryId({ reporting_category: { id: 'CAT_REPORTING' }, category_id: 'CAT_LEGACY' }),
    ).toBe('CAT_REPORTING');
  });

  it('falls back to the deprecated category_id for older API versions', () => {
    // Older sandbox accounts still return only this field; dropping support
    // would make the app appear to have no categories at all.
    expect(resolveCategoryId({ category_id: 'CAT_LEGACY' })).toBe('CAT_LEGACY');
  });

  it('returns null when the item has no category of any kind', () => {
    expect(resolveCategoryId({ name: 'Uncategorised item' })).toBeNull();
    expect(resolveCategoryId(undefined)).toBeNull();
  });
});

describe('resolveImageUrl', () => {
  const related = indexById([
    { id: 'IMG_1', type: 'IMAGE', image_data: { url: 'https://cdn.example/burger.png' } },
    { id: 'IMG_NO_URL', type: 'IMAGE', image_data: {} },
  ]);

  it('resolves the first image id to its URL', () => {
    expect(resolveImageUrl({ image_ids: ['IMG_1'] }, related)).toBe(
      'https://cdn.example/burger.png',
    );
  });

  it('skips image ids that resolve to no usable URL', () => {
    expect(resolveImageUrl({ image_ids: ['IMG_NO_URL', 'IMG_1'] }, related)).toBe(
      'https://cdn.example/burger.png',
    );
  });

  it('returns null when the referenced image is missing from related objects', () => {
    expect(resolveImageUrl({ image_ids: ['IMG_ABSENT'] }, related)).toBeNull();
  });

  it('returns null when the item has no images', () => {
    expect(resolveImageUrl({}, related)).toBeNull();
  });
});

describe('mapVariation', () => {
  it('maps a fixed-price variation', () => {
    expect(
      mapVariation({
        id: 'VAR_1',
        item_variation_data: {
          name: 'Small',
          pricing_type: 'FIXED_PRICING',
          price_money: { amount: 450, currency: 'USD' },
        },
      }),
    ).toEqual({ id: 'VAR_1', name: 'Small', price: { amount: 450, currency: 'USD' } });
  });

  it('maps a variable-price variation to a null price rather than zero', () => {
    // $0.00 would be a wrong price on a menu; null lets the UI say "Variable".
    expect(
      mapVariation({
        id: 'VAR_2',
        item_variation_data: { name: 'Market Price', pricing_type: 'VARIABLE_PRICING' },
      }),
    ).toEqual({ id: 'VAR_2', name: 'Market Price', price: null });
  });

  it('treats a price with a currency but no amount as unpriced', () => {
    expect(
      mapVariation({ id: 'VAR_3', item_variation_data: { price_money: { currency: 'USD' } } })
        ?.price,
    ).toBeNull();
  });

  it('preserves a zero price, which is a real price', () => {
    expect(
      mapVariation({
        id: 'VAR_4',
        item_variation_data: { price_money: { amount: 0, currency: 'USD' } },
      })?.price,
    ).toEqual({ amount: 0, currency: 'USD' });
  });

  it('names an unnamed variation "Regular"', () => {
    expect(mapVariation({ id: 'VAR_5', item_variation_data: {} })?.name).toBe('Regular');
  });

  it('returns null for a variation with no id', () => {
    expect(mapVariation({ item_variation_data: { name: 'Orphan' } })).toBeNull();
  });
});

describe('mapItem', () => {
  const related = indexById([
    { id: 'CAT_1', type: 'CATEGORY', category_data: { name: 'Burgers' } },
    { id: 'IMG_1', type: 'IMAGE', image_data: { url: 'https://cdn.example/burger.png' } },
  ]);

  const item: SquareCatalogObject = {
    id: 'ITEM_1',
    type: 'ITEM',
    present_at_all_locations: true,
    item_data: {
      name: 'Cheeseburger',
      description: 'A burger with cheese',
      category_id: 'CAT_1',
      image_ids: ['IMG_1'],
      variations: [
        {
          id: 'VAR_1',
          present_at_all_locations: true,
          item_variation_data: { name: 'Single', price_money: { amount: 900, currency: 'USD' } },
        },
      ],
    },
  };

  it('maps an item with its joined category and image', () => {
    const result = mapItem(item, LOCATION, related);

    expect(result?.categoryId).toBe('CAT_1');
    expect(result?.item).toEqual({
      id: 'ITEM_1',
      name: 'Cheeseburger',
      description: 'A burger with cheese',
      category: 'Burgers',
      image_url: 'https://cdn.example/burger.png',
      variations: [{ id: 'VAR_1', name: 'Single', price: { amount: 900, currency: 'USD' } }],
    });
  });

  it('prefers description_plaintext over the legacy HTML-capable description', () => {
    const result = mapItem(
      {
        ...item,
        item_data: {
          ...item.item_data,
          description: '<p>HTML version</p>',
          description_plaintext: 'Plain version',
        },
      },
      LOCATION,
      related,
    );

    expect(result?.item.description).toBe('Plain version');
  });

  it('falls back to the Uncategorized label when the category cannot be resolved', () => {
    const result = mapItem(
      { ...item, item_data: { ...item.item_data, category_id: 'CAT_MISSING' } },
      LOCATION,
      related,
    );

    expect(result?.item.category).toBe(UNCATEGORIZED_LABEL);
  });

  it('drops variations that are not sold at this location', () => {
    const result = mapItem(
      {
        ...item,
        item_data: {
          ...item.item_data,
          variations: [
            {
              id: 'VAR_HERE',
              present_at_all_locations: false,
              present_at_location_ids: [LOCATION],
              item_variation_data: { name: 'Here' },
            },
            {
              id: 'VAR_ELSEWHERE',
              present_at_all_locations: false,
              present_at_location_ids: [OTHER_LOCATION],
              item_variation_data: { name: 'Elsewhere' },
            },
          ],
        },
      },
      LOCATION,
      related,
    );

    expect(result?.item.variations.map((v) => v.id)).toEqual(['VAR_HERE']);
  });

  it('returns null when no variation is available at this location', () => {
    // An item with no purchasable variation has no price to show, so rendering
    // it would produce a card the customer cannot act on.
    const result = mapItem(
      {
        ...item,
        item_data: {
          ...item.item_data,
          variations: [
            {
              id: 'VAR_ELSEWHERE',
              present_at_all_locations: false,
              present_at_location_ids: [OTHER_LOCATION],
              item_variation_data: {},
            },
          ],
        },
      },
      LOCATION,
      related,
    );

    expect(result).toBeNull();
  });

  it('returns null for an item with no name', () => {
    expect(mapItem({ id: 'ITEM_X', item_data: {} }, LOCATION, related)).toBeNull();
  });
});

describe('buildMenu', () => {
  const related: SquareCatalogObject[] = [
    { id: 'CAT_DRINKS', type: 'CATEGORY', category_data: { name: 'Drinks', ordinal: 2 } },
    { id: 'CAT_MAINS', type: 'CATEGORY', category_data: { name: 'Mains', ordinal: 1 } },
  ];

  const makeItem = (
    id: string,
    name: string,
    categoryId: string | undefined,
    overrides: Partial<SquareCatalogObject> = {},
  ): SquareCatalogObject => ({
    id,
    type: 'ITEM',
    present_at_all_locations: true,
    item_data: {
      name,
      ...(categoryId ? { category_id: categoryId } : {}),
      variations: [
        {
          id: `${id}_VAR`,
          present_at_all_locations: true,
          item_variation_data: { price_money: { amount: 100, currency: 'USD' } },
        },
      ],
    },
    ...overrides,
  });

  it('groups items under their category and orders groups by ordinal', () => {
    const menu = buildMenu(
      [makeItem('I1', 'Cola', 'CAT_DRINKS'), makeItem('I2', 'Steak', 'CAT_MAINS')],
      related,
      LOCATION,
    );

    expect(menu.map((group) => group.name)).toEqual(['Mains', 'Drinks']);
  });

  it('sorts items alphabetically within a group', () => {
    const menu = buildMenu(
      [
        makeItem('I1', 'Zucchini', 'CAT_MAINS'),
        makeItem('I2', 'Aubergine', 'CAT_MAINS'),
        makeItem('I3', 'Mushroom', 'CAT_MAINS'),
      ],
      related,
      LOCATION,
    );

    expect(menu[0]?.items.map((item) => item.name)).toEqual([
      'Aubergine',
      'Mushroom',
      'Zucchini',
    ]);
  });

  it('collects uncategorised items into a trailing group rather than dropping them', () => {
    const menu = buildMenu(
      [makeItem('I1', 'Mystery Special', undefined), makeItem('I2', 'Steak', 'CAT_MAINS')],
      related,
      LOCATION,
    );

    expect(menu.map((group) => group.name)).toEqual(['Mains', UNCATEGORIZED_LABEL]);
    expect(menu[1]?.id).toBe(UNCATEGORIZED_ID);
  });

  it('excludes items that are not present at the requested location', () => {
    const menu = buildMenu(
      [
        makeItem('I1', 'Local Special', 'CAT_MAINS', {
          present_at_all_locations: false,
          present_at_location_ids: [OTHER_LOCATION],
        }),
        makeItem('I2', 'Steak', 'CAT_MAINS'),
      ],
      related,
      LOCATION,
    );

    expect(menu[0]?.items.map((item) => item.name)).toEqual(['Steak']);
  });

  it('excludes deleted and archived items', () => {
    const archived = makeItem('I3', 'Old Item', 'CAT_MAINS');
    archived.item_data!.is_archived = true;

    const menu = buildMenu(
      [
        makeItem('I1', 'Deleted Item', 'CAT_MAINS', { is_deleted: true }),
        archived,
        makeItem('I2', 'Steak', 'CAT_MAINS'),
      ],
      related,
      LOCATION,
    );

    expect(menu[0]?.items.map((item) => item.name)).toEqual(['Steak']);
  });

  it('never produces an empty category group', () => {
    // This is what makes /api/catalog/categories correct by construction: a
    // category with no items at this location is never created in the first
    // place, so it cannot appear in the navigation.
    const menu = buildMenu(
      [
        makeItem('I1', 'Elsewhere Only', 'CAT_DRINKS', {
          present_at_all_locations: false,
          present_at_location_ids: [OTHER_LOCATION],
        }),
        makeItem('I2', 'Steak', 'CAT_MAINS'),
      ],
      related,
      LOCATION,
    );

    expect(menu.map((group) => group.name)).toEqual(['Mains']);
    expect(menu.every((group) => group.items.length > 0)).toBe(true);
  });

  it('returns an empty menu when nothing is present at the location', () => {
    expect(buildMenu([], related, LOCATION)).toEqual([]);
  });
});
