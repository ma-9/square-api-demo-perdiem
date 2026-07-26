/**
 * Integration tests for the app shell.
 *
 * These render the real `App` with its real hooks, real state and real
 * rendering, stubbing only `fetch`. The stub behaves like the real backend: it
 * serves `/api/locations`, `/api/catalog/categories`, and `/api/catalog`
 * (applying the same `?q=` server-side filtering, via the shared `searchMenu`),
 * so the tests exercise the genuine data flow — nav from the categories
 * endpoint, items and search from the catalog endpoint.
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  countMenuItems,
  searchMenu,
  type CatalogResponse,
  type Location,
} from '@perdiem/shared';
import App from '../../src/App';

const locations: Location[] = [
  { id: 'LOC_MAIN', name: 'Downtown', address: '123 Main St', timezone: 'UTC', status: 'ACTIVE' },
  { id: 'LOC_OTHER', name: 'Airport', address: 'Terminal 4', timezone: 'UTC', status: 'ACTIVE' },
];

const mainMenu: CatalogResponse = {
  location_id: 'LOC_MAIN',
  item_count: 2,
  categories: [
    {
      id: 'CAT_MAINS',
      name: 'Mains',
      items: [
        {
          id: 'I1',
          name: 'Cheeseburger',
          description: 'Beef patty with cheddar',
          category: 'Mains',
          image_url: 'https://cdn.example/burger.png',
          variations: [
            { id: 'V1', name: 'Single', price: { amount: 900, currency: 'USD' } },
            { id: 'V2', name: 'Double', price: { amount: 1250, currency: 'USD' } },
          ],
        },
      ],
    },
    {
      id: 'CAT_DRINKS',
      name: 'Drinks',
      items: [
        {
          id: 'I2',
          name: 'Iced Coffee',
          description: null,
          category: 'Drinks',
          image_url: null,
          variations: [{ id: 'V3', name: 'Regular', price: { amount: 400, currency: 'USD' } }],
        },
      ],
    },
  ],
};

const airportMenu: CatalogResponse = {
  location_id: 'LOC_OTHER',
  item_count: 1,
  categories: [
    {
      id: 'CAT_SNACKS',
      name: 'Snacks',
      items: [
        {
          id: 'I3',
          name: 'Pretzel',
          description: null,
          category: 'Snacks',
          image_url: null,
          variations: [{ id: 'V4', name: 'Regular', price: { amount: 350, currency: 'USD' } }],
        },
      ],
    },
  ],
};

/**
 * Generous ceiling for assertions that must wait out the search debounce
 * (250ms) plus a refetch. Comfortably above it, so these stay deterministic
 * rather than racing the default 1s timeout.
 */
const DEBOUNCE_WAIT = 4000;

const emptyMenu = (locationId: string): CatalogResponse => ({
  location_id: locationId,
  categories: [],
  item_count: 0,
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

interface StubOptions {
  locationList?: Location[];
  menus?: Record<string, CatalogResponse>;
  /** Fail the catalog (items) endpoint this many times before succeeding. */
  failCatalogTimes?: number;
}

/**
 * Installs a fetch stub that mirrors the real backend across all three
 * endpoints, including server-side `?q=` filtering.
 */
function installStub(options: StubOptions = {}) {
  const locationList = options.locationList ?? locations;
  const menus = options.menus ?? { LOC_MAIN: mainMenu, LOC_OTHER: airportMenu };
  let catalogFailures = options.failCatalogTimes ?? 0;

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost');
      const locationId = url.searchParams.get('location_id') ?? '';
      const full = menus[locationId] ?? emptyMenu(locationId);

      if (url.pathname === '/api/locations') {
        return jsonResponse({ locations: locationList });
      }

      if (url.pathname === '/api/catalog/categories') {
        return jsonResponse({
          location_id: locationId,
          categories: full.categories.map((c) => ({
            id: c.id,
            name: c.name,
            item_count: c.items.length,
          })),
        });
      }

      if (url.pathname === '/api/catalog') {
        if (catalogFailures > 0) {
          catalogFailures -= 1;
          return jsonResponse(
            { error: { code: 'UPSTREAM_ERROR', message: 'The menu service is unavailable.' } },
            502,
          );
        }
        const q = url.searchParams.get('q') ?? '';
        const categories = q ? searchMenu(full.categories, q) : full.categories;
        return jsonResponse({
          location_id: locationId,
          categories,
          item_count: countMenuItems(categories),
        });
      }

      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'not found' } }, 404);
    }),
  );
}

beforeEach(() => {
  window.localStorage.clear();

  // jsdom implements neither of these, and both run on mount.
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App', () => {
  it('loads locations and renders the menu grouped by category', async () => {
    installStub();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Mains' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Drinks' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cheeseburger' })).toBeInTheDocument();
  });

  it('drives the category navigation from the categories endpoint', async () => {
    installStub();
    render(<App />);

    await screen.findByRole('heading', { name: 'Cheeseburger' });

    // The rail is populated from /api/catalog/categories, with its item counts.
    const nav = screen.getByRole('navigation', { name: 'Menu categories' });
    expect(within(nav).getByRole('button', { name: /Mains/ })).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: /Drinks/ })).toBeInTheDocument();
  });

  it('opens the details modal and updates the price when the size changes', async () => {
    installStub();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Cheeseburger' });

    // The size selector lives in the details modal, opened from the card.
    await user.click(screen.getByRole('button', { name: 'View details for Cheeseburger' }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('$9.00')).toBeInTheDocument();
    expect(within(dialog).queryByText('$12.50')).not.toBeInTheDocument();

    // The size picker is a custom listbox: open it, then choose the option.
    await user.click(within(dialog).getByLabelText('Choose a size for Cheeseburger'));
    await user.click(within(dialog).getByRole('option', { name: 'Double' }));

    expect(within(dialog).getByText('$12.50')).toBeInTheDocument();
    expect(within(dialog).queryByText('$9.00')).not.toBeInTheDocument();
  });

  it('shows a placeholder instead of a broken image when an item has none', async () => {
    installStub();
    const { container } = render(<App />);

    await screen.findByRole('heading', { name: 'Iced Coffee' });

    // Only the burger has an image; images are decorative (alt="") so query by
    // tag rather than role.
    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute('src', 'https://cdn.example/burger.png');
    expect(screen.getAllByTestId('product-placeholder')).toHaveLength(1);
  });

  it('persists the selected location across a remount', async () => {
    installStub();
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    await screen.findByRole('heading', { name: 'Mains' });
    await user.click(screen.getByLabelText('Choose a location'));
    await user.click(await screen.findByRole('option', { name: /Airport/ }));

    expect(await screen.findByRole('heading', { name: 'Snacks' })).toBeInTheDocument();

    unmount();
    render(<App />);

    // The reload picks up the stored location, not the first in the list.
    expect(await screen.findByRole('heading', { name: 'Snacks' })).toBeInTheDocument();
  });

  it('ignores a stored location that is no longer available', async () => {
    window.localStorage.setItem('perdiem.selectedLocationId', 'LOC_DELETED');
    installStub();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Mains' })).toBeInTheDocument();
  });

  it('filters via the backend as the user types and hides emptied categories', async () => {
    installStub();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Cheeseburger' });
    await user.type(screen.getByLabelText('Search the menu'), 'coffee');

    // The debounced request hits /api/catalog?q=coffee; the server-shaped stub
    // filters, so only the coffee remains.
    //
    // Timeout raised well above the 250ms search debounce: the default 1s left
    // too little headroom once the debounce, the refetch and a loaded CI
    // machine stacked up, which made this assertion flaky.
    await waitFor(
      () => {
        expect(screen.queryByRole('heading', { name: 'Cheeseburger' })).not.toBeInTheDocument();
      },
      { timeout: DEBOUNCE_WAIT },
    );
    expect(screen.getByRole('heading', { name: 'Iced Coffee' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Mains' })).not.toBeInTheDocument();

    // Confirm the query actually went to the backend.
    const calledCatalogWithQuery = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls.some(
      ([input]) => String(input).includes('/api/catalog?') && String(input).includes('q=coffee'),
    );
    expect(calledCatalogWithQuery).toBe(true);
  });

  it('shows a no-matches empty state for a query with no results', async () => {
    installStub();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Cheeseburger' });
    await user.type(screen.getByLabelText('Search the menu'), 'sushi');

    expect(
      await screen.findByText('No matches', {}, { timeout: DEBOUNCE_WAIT }),
    ).toBeInTheDocument();
  });

  it('clears the search when the location changes', async () => {
    installStub();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Cheeseburger' });
    await user.type(screen.getByLabelText('Search the menu'), 'burger');
    await user.click(screen.getByLabelText('Choose a location'));
    await user.click(await screen.findByRole('option', { name: /Airport/ }));

    expect(
      await screen.findByRole('heading', { name: 'Pretzel' }, { timeout: DEBOUNCE_WAIT }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Search the menu')).toHaveValue('');
  });

  it('expands a long description behind Read more', async () => {
    const longText = 'A'.repeat(200);
    installStub({
      menus: {
        LOC_MAIN: {
          ...mainMenu,
          categories: [
            {
              ...mainMenu.categories[0]!,
              items: [{ ...mainMenu.categories[0]!.items[0]!, description: longText }],
            },
          ],
        },
      },
    });

    const user = userEvent.setup();
    render(<App />);

    const toggle = await screen.findByRole('button', { name: /Read more/ });
    expect(screen.queryByText(longText)).not.toBeInTheDocument();

    await user.click(toggle);
    expect(screen.getByText(longText)).toBeInTheDocument();
  });

  it('shows the server error message with a working retry', async () => {
    installStub({ failCatalogTimes: 1 });
    const user = userEvent.setup();
    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('The menu service is unavailable.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'Cheeseburger' })).toBeInTheDocument();
  });

  it('shows an empty state when the location has no items', async () => {
    installStub({ menus: { LOC_MAIN: emptyMenu('LOC_MAIN') } });
    render(<App />);

    expect(await screen.findByText('This location is empty')).toBeInTheDocument();
  });

  it('shows an empty state when the merchant has no active locations', async () => {
    installStub({ locationList: [] });
    render(<App />);

    expect(await screen.findByText('No locations available')).toBeInTheDocument();
  });
});
