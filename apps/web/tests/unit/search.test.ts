/**
 * Unit tests for the shared menu-search helpers.
 *
 * These live in `@perdiem/shared` because the backend (`/api/catalog?q=`) and
 * the client apply exactly the same matching rules; testing them here exercises
 * the same code both sides use.
 */

import { describe, expect, it } from 'vitest';
import { countMenuItems, searchMenu, type MenuCategoryGroup } from '@perdiem/shared';

const menu: MenuCategoryGroup[] = [
  {
    id: 'CAT_MAINS',
    name: 'Mains',
    items: [
      {
        id: 'I1',
        name: 'Cheeseburger',
        description: 'Beef patty with cheddar',
        category: 'Mains',
        image_url: null,
        variations: [],
      },
      {
        id: 'I2',
        name: 'Veggie Wrap',
        description: 'Grilled vegetables in a tortilla',
        category: 'Mains',
        image_url: null,
        variations: [],
      },
    ],
  },
  {
    id: 'CAT_DRINKS',
    name: 'Drinks',
    items: [
      {
        id: 'I3',
        name: 'Iced Coffee',
        description: null,
        category: 'Drinks',
        image_url: null,
        variations: [],
      },
    ],
  },
];

describe('searchMenu', () => {
  it('returns the menu unchanged for an empty query', () => {
    expect(searchMenu(menu, '')).toBe(menu);
  });

  it('treats a whitespace-only query as no filter', () => {
    expect(searchMenu(menu, '   ')).toBe(menu);
  });

  it('matches on item name, case-insensitively', () => {
    const result = searchMenu(menu, 'CHEESE');
    expect(result).toHaveLength(1);
    expect(result[0]?.items.map((i) => i.name)).toEqual(['Cheeseburger']);
  });

  it('matches on description as well as name', () => {
    const result = searchMenu(menu, 'tortilla');
    expect(result[0]?.items.map((i) => i.name)).toEqual(['Veggie Wrap']);
  });

  it('drops categories left with no matches instead of showing empty headings', () => {
    const result = searchMenu(menu, 'coffee');
    expect(result.map((group) => group.name)).toEqual(['Drinks']);
  });

  it('handles items with no description without throwing', () => {
    expect(() => searchMenu(menu, 'iced')).not.toThrow();
    expect(searchMenu(menu, 'iced')[0]?.items).toHaveLength(1);
  });

  it('returns an empty menu when nothing matches', () => {
    expect(searchMenu(menu, 'sushi')).toEqual([]);
  });

  it('does not mutate the input menu', () => {
    const before = JSON.stringify(menu);
    searchMenu(menu, 'cheese');
    expect(JSON.stringify(menu)).toBe(before);
  });
});

describe('countMenuItems', () => {
  it('totals items across categories', () => {
    expect(countMenuItems(menu)).toBe(3);
  });

  it('returns zero for an empty menu', () => {
    expect(countMenuItems([])).toBe(0);
  });
});
