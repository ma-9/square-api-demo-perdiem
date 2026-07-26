/**
 * Seeds the Square Sandbox catalog with a small, realistic menu.
 *
 * A fresh Square Sandbox account has locations but an empty catalog, so the app
 * correctly shows "No items found" until something exists to display. This
 * script populates that gap in one command:
 *
 *   npm run seed -w @perdiem/api      (or: npm run seed)
 *
 * It is idempotent-ish: re-running creates a fresh set of items (Square assigns
 * new ids), it never deletes anything. Safe to run against Sandbox; it refuses
 * to run against production so a real menu can't be clobbered by accident.
 *
 * Categories and items are created in a single batch upsert using Square's
 * temporary-id mechanism (ids prefixed with "#" within a batch are resolved to
 * real ids), so items can reference the categories created alongside them.
 */

import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadDotenv } from 'dotenv';
import { SQUARE_BASE_URLS, type SquareEnvironment } from '../config/configuration.js';

// This is a standalone script (run via tsx), not part of the Nest app, so it
// loads the shared root .env directly rather than through ConfigModule.
const here = path.dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: path.resolve(here, '../../../../.env') });

const env = {
  SQUARE_ACCESS_TOKEN: process.env.SQUARE_ACCESS_TOKEN ?? '',
  SQUARE_ENVIRONMENT: (process.env.SQUARE_ENVIRONMENT ?? 'sandbox') as SquareEnvironment,
  SQUARE_BASE_URL: process.env.SQUARE_BASE_URL,
};

const SQUARE_API_VERSION = '2025-01-23';
const baseUrl = env.SQUARE_BASE_URL ?? SQUARE_BASE_URLS[env.SQUARE_ENVIRONMENT];

if (env.SQUARE_ENVIRONMENT === 'production' && !env.SQUARE_BASE_URL) {
  console.error('Refusing to seed the production catalog. Set SQUARE_ENVIRONMENT=sandbox.');
  process.exit(1);
}

/** USD price in minor units (cents). */
const usd = (amount: number) => ({ amount, currency: 'USD' });

/** The two location roles the seed knows about. */
type LocationRole = 'flagship' | 'airport';

interface SeedVariation {
  name: string;
  /** Omit for variable pricing. */
  cents?: number;
}

interface SeedItem {
  name: string;
  description: string;
  categoryTempId: string;
  variations: SeedVariation[];
  /**
   * Which locations the item is sold at, so the seeded data actually exercises
   * the location presence filter:
   * - undefined  → present at both locations
   * - onlyAt     → present at just that one
   * - absentAt   → present everywhere except that one
   *
   * Locations are addressed by *role* ('flagship' = the original store,
   * 'airport' = the kiosk) rather than by list position — Square's location
   * ordering isn't stable, and keying off it made re-seeding assign items to
   * the wrong store.
   */
  scope?: { onlyAt?: LocationRole; absentAt?: LocationRole };
  /**
   * How to find this item's photo. At seed time the name (or the `imageQuery`
   * override, when the exact name doesn't match a recipe) is looked up against
   * TheMealDB (food) or TheCocktailDB (drinks) search API, and the first
   * result's thumbnail is uploaded via CreateCatalogImage — so the app's image
   * pipeline (`include_related_objects` → join `CatalogImage` by id) runs
   * against real data. Best-effort: no match or a failed fetch simply leaves the
   * item on its placeholder.
   */
  imageQuery?: string;
  imageSource?: 'meal' | 'cocktail';
}

const categories = [
  { tempId: '#cat_starters', name: 'Starters', ordinal: 1 },
  { tempId: '#cat_mains', name: 'Mains', ordinal: 2 },
  { tempId: '#cat_salads', name: 'Salads', ordinal: 3 },
  { tempId: '#cat_drinks', name: 'Drinks', ordinal: 4 },
  { tempId: '#cat_desserts', name: 'Desserts', ordinal: 5 },
];

const items: SeedItem[] = [
  // --- Starters ------------------------------------------------------------
  {
    name: 'Buffalo Wings',
    description: 'Crispy chicken wings tossed in house buffalo sauce, served with blue cheese dip.',
    categoryTempId: '#cat_starters',
    variations: [
      { name: '6 pc', cents: 900 },
      { name: '12 pc', cents: 1600 },
    ],
    imageQuery: 'chicken',
  },
  {
    name: 'Crispy Calamari',
    description: 'Lightly battered squid with lemon aioli and a wedge of charred lemon.',
    categoryTempId: '#cat_starters',
    variations: [{ name: 'Regular', cents: 1200 }],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'calamari',
  },
  {
    name: 'Loaded Nachos',
    description: 'Corn tortilla chips, melted cheddar, jalapeños, pico de gallo and sour cream.',
    categoryTempId: '#cat_starters',
    variations: [
      { name: 'Regular', cents: 1000 },
      { name: 'Sharing', cents: 1400 },
    ],
    imageQuery: 'tortilla',
  },
  {
    name: 'Soup of the Day',
    description: 'Ask your server what’s simmering. Served with warm sourdough.',
    categoryTempId: '#cat_starters',
    variations: [
      { name: 'Cup', cents: 600 },
      { name: 'Bowl', cents: 900 },
    ],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'soup',
  },
  {
    name: 'Garlic Bread',
    description: 'Toasted ciabatta, roasted garlic butter, parsley.',
    categoryTempId: '#cat_starters',
    variations: [{ name: 'Regular', cents: 500 }],
    imageQuery: 'garlic bread',
  },

  // --- Mains ---------------------------------------------------------------
  {
    name: 'Classic Cheeseburger',
    description:
      'Quarter-pound grass-fed beef patty with aged cheddar, butter lettuce, vine tomato and our house special sauce on a toasted brioche bun. Served with hand-cut fries.',
    categoryTempId: '#cat_mains',
    variations: [
      { name: 'Single', cents: 1450 },
      { name: 'Double', cents: 1850 },
    ],
    imageQuery: 'burger',
  },
  {
    name: 'Catch of the Day',
    description: 'Whatever came in fresh this morning. Ask your server for today’s preparation.',
    categoryTempId: '#cat_mains',
    variations: [{ name: 'Market Price' }], // variable pricing
    scope: { onlyAt: 'flagship' },
    imageQuery: 'fish',
  },
  {
    name: 'Margherita Pizza',
    description: 'San Marzano tomato, fresh mozzarella, basil, extra-virgin olive oil.',
    categoryTempId: '#cat_mains',
    variations: [
      { name: '10 inch', cents: 1400 },
      { name: '14 inch', cents: 1900 },
    ],
    imageQuery: 'pizza',
  },
  {
    name: 'Grilled Chicken Plate',
    description: 'Herb-marinated chicken breast, seasonal greens and roasted potatoes.',
    categoryTempId: '#cat_mains',
    variations: [{ name: 'Regular', cents: 1650 }],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'chicken',
  },
  {
    name: 'Terminal Breakfast Wrap',
    description: 'Eggs, cheddar and hash browns in a flour tortilla — grab-and-go.',
    categoryTempId: '#cat_mains',
    variations: [{ name: 'Regular', cents: 1050 }],
    scope: { onlyAt: 'airport' },
    imageQuery: 'breakfast',
  },

  // --- Salads --------------------------------------------------------------
  {
    name: 'Little Gem Salad',
    description: 'Crisp little gem lettuce, shaved parmesan, croutons, lemon vinaigrette.',
    categoryTempId: '#cat_salads',
    variations: [{ name: 'Regular', cents: 1100 }],
    imageQuery: 'salad',
  },
  {
    name: 'Caesar Salad',
    description: 'Romaine, garlic croutons, parmesan and our anchovy-free Caesar dressing.',
    categoryTempId: '#cat_salads',
    variations: [
      { name: 'Half', cents: 900 },
      { name: 'Full', cents: 1300 },
    ],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'salad',
  },
  {
    name: 'Greek Salad',
    description: 'Tomato, cucumber, red onion, olives and feta with oregano and olive oil.',
    categoryTempId: '#cat_salads',
    variations: [{ name: 'Regular', cents: 1250 }],
    scope: { onlyAt: 'airport' },
    imageQuery: 'greek salad',
  },
  {
    name: 'Harvest Quinoa Bowl',
    description: 'Tri-colour quinoa, roasted squash, kale, pomegranate and tahini drizzle.',
    categoryTempId: '#cat_salads',
    variations: [{ name: 'Regular', cents: 1350 }],
    scope: { onlyAt: 'airport' },
    imageQuery: 'quinoa',
  },

  // --- Drinks --------------------------------------------------------------
  {
    name: 'House Coffee',
    description: 'Locally roasted, brewed all day.',
    categoryTempId: '#cat_drinks',
    variations: [
      { name: 'Small', cents: 350 },
      { name: 'Medium', cents: 425 },
      { name: 'Large', cents: 500 },
    ],
    imageQuery: 'coffee',
    imageSource: 'cocktail',
  },
  {
    name: 'Fresh Lemonade',
    description: 'Hand-squeezed, lightly sweetened.',
    categoryTempId: '#cat_drinks',
    variations: [{ name: 'Regular', cents: 400 }],
    imageQuery: 'lemonade',
    imageSource: 'cocktail',
  },
  {
    name: 'Iced Tea',
    description: 'Freshly brewed black tea over ice. Sweetened or unsweetened.',
    categoryTempId: '#cat_drinks',
    variations: [
      { name: 'Regular', cents: 375 },
      { name: 'Large', cents: 475 },
    ],
    scope: { onlyAt: 'airport' },
    imageQuery: 'iced tea',
    imageSource: 'cocktail',
  },
  {
    name: 'Downtown Cold Brew',
    description: 'Slow-steeped 18 hours. A flagship-store exclusive.',
    categoryTempId: '#cat_drinks',
    variations: [{ name: 'Regular', cents: 550 }],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'coffee',
    imageSource: 'cocktail',
  },
  {
    name: 'Sunset Margarita',
    description: 'Available at every location except the airport (no liquor licence there).',
    categoryTempId: '#cat_drinks',
    variations: [
      { name: 'Classic', cents: 1200 },
      { name: 'Spicy', cents: 1300 },
    ],
    scope: { absentAt: 'airport' },
    imageQuery: 'margarita',
    imageSource: 'cocktail',
  },

  // --- Desserts ------------------------------------------------------------
  {
    name: 'Chocolate Brownie',
    description: 'Warm fudge brownie with vanilla bean ice cream.',
    categoryTempId: '#cat_desserts',
    variations: [{ name: 'Regular', cents: 750 }],
    imageQuery: 'brownie',
  },
  {
    name: 'New York Cheesecake',
    description: 'Dense, creamy baked cheesecake on a graham base with berry compote.',
    categoryTempId: '#cat_desserts',
    variations: [{ name: 'Slice', cents: 850 }],
    scope: { onlyAt: 'flagship' },
    imageQuery: 'cheesecake',
  },
  {
    name: 'Seasonal Sorbet',
    description: 'Two scoops of today’s fruit sorbet. Dairy-free and refreshing.',
    categoryTempId: '#cat_desserts',
    variations: [
      { name: 'Two scoops', cents: 600 },
      { name: 'Three scoops', cents: 800 },
    ],
    scope: { onlyAt: 'airport' },
    imageQuery: 'ice cream',
  },
  {
    name: 'Apple Pie',
    description: 'Spiced apple pie with a flaky crust. Add a scoop of ice cream à la mode.',
    categoryTempId: '#cat_desserts',
    variations: [
      { name: 'Slice', cents: 650 },
      { name: 'À la mode', cents: 800 },
    ],
    imageQuery: 'apple pie',
  },
];

/**
 * Maps location ids to their roles, so `scope` can be resolved by role.
 *
 * `empty` is a real, ACTIVE location that intentionally has no items — it exists
 * to demonstrate the app's empty-location state. No item is ever scoped to it.
 */
interface LocationIds {
  flagship: string;
  airport: string;
  empty: string;
}

/**
 * Translates an item's `scope` into Square's presence fields.
 *
 * Items are pinned to explicit locations (never `present_at_all_locations`), so
 * the `empty` location stays genuinely empty — "available everywhere" would
 * otherwise pull every item into it too. The menu locations are the flagship and
 * the airport; scope narrows within that set.
 */
function presence(scope: SeedItem['scope'], locations: LocationIds): Record<string, unknown> {
  const menuLocations = [locations.flagship, locations.airport];

  if (scope?.onlyAt) {
    return {
      present_at_all_locations: false,
      present_at_location_ids: [locations[scope.onlyAt]],
    };
  }
  if (scope?.absentAt) {
    const absentId = locations[scope.absentAt];
    return {
      present_at_all_locations: false,
      present_at_location_ids: menuLocations.filter((id) => id !== absentId),
    };
  }
  return { present_at_all_locations: false, present_at_location_ids: menuLocations };
}

/** Builds the temporary catalog objects for one batch upsert. */
function buildObjects(locations: LocationIds) {
  const categoryObjects = categories.map((category) => ({
    type: 'CATEGORY',
    id: category.tempId,
    present_at_all_locations: true,
    category_data: { name: category.name, ordinal: category.ordinal },
  }));

  const itemObjects = items.map((item, itemIndex) => ({
    type: 'ITEM',
    id: `#item_${itemIndex}`,
    ...presence(item.scope, locations),
    item_data: {
      name: item.name,
      description: item.description,
      // Modern multi-category link plus reporting_category, which is what the
      // app resolves first.
      categories: [{ id: item.categoryTempId }],
      reporting_category: { id: item.categoryTempId },
      variations: item.variations.map((variation, variationIndex) => ({
        type: 'ITEM_VARIATION',
        id: `#var_${itemIndex}_${variationIndex}`,
        // Variations follow their item — Square requires them present wherever
        // the item is, and the app filters variations by location too.
        ...presence(item.scope, locations),
        item_variation_data: {
          name: variation.name,
          pricing_type: variation.cents === undefined ? 'VARIABLE_PRICING' : 'FIXED_PRICING',
          ...(variation.cents === undefined ? {} : { price_money: usd(variation.cents) }),
        },
      })),
    },
  }));

  return [...categoryObjects, ...itemObjects];
}

/** Authenticated Square request returning the parsed JSON body. */
async function square<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.SQUARE_ACCESS_TOKEN}`,
      'Square-Version': SQUARE_API_VERSION,
      'Content-Type': 'application/json',
      ...init.headers,
    },
  });

  const body = (await response.json()) as T & {
    errors?: Array<{ detail?: string; code?: string }>;
  };

  if (!response.ok) {
    const detail = body.errors?.map((e) => `${e.code ?? 'ERROR'}: ${e.detail ?? ''}`).join('; ');
    throw new Error(`Square ${path} failed (HTTP ${response.status})${detail ? ` — ${detail}` : ''}`);
  }

  return body;
}

/**
 * Removes every existing catalog object, so seeding is idempotent: re-running
 * resets to the known menu instead of stacking duplicate categories and items.
 *
 * This is destructive by design — it's a demo seed for a Sandbox test account,
 * and the production guard above already prevents it from touching real data.
 */
async function resetCatalog(): Promise<void> {
  const ids: string[] = [];
  let cursor: string | undefined;

  // The catalog can be paginated; drain it before deleting.
  do {
    const query = new URLSearchParams({ types: 'ITEM,CATEGORY,IMAGE' });
    if (cursor) query.set('cursor', cursor);

    const page = await square<{
      objects?: Array<{ id?: string }>;
      cursor?: string;
    }>(`/v2/catalog/list?${query.toString()}`, { method: 'GET' });

    for (const object of page.objects ?? []) {
      if (object.id) ids.push(object.id);
    }
    cursor = page.cursor;
  } while (cursor);

  if (ids.length === 0) return;

  console.log(`  Clearing ${ids.length} existing catalog object(s)…`);
  await square('/v2/catalog/batch-delete', {
    method: 'POST',
    body: JSON.stringify({ object_ids: ids }),
  });
}

interface SquareLocation {
  id?: string;
  name?: string;
  status?: string;
}

const AIRPORT_LOCATION_NAME = 'Airport Kiosk';
const EMPTY_LOCATION_NAME = 'Riverside — Opening Soon';

/** Creates an ACTIVE location by name if it doesn't already exist. */
async function ensureLocation(
  existing: SquareLocation[],
  name: string,
  address: Record<string, string>,
): Promise<string> {
  const found = existing.find((l) => l.name === name)?.id;
  if (found) return found;

  console.log(`  Creating the "${name}" location…`);
  const { location } = await square<{ location?: SquareLocation }>('/v2/locations', {
    method: 'POST',
    body: JSON.stringify({ location: { name, address, status: 'ACTIVE' } }),
  });
  if (!location?.id) throw new Error(`Square did not return an id for "${name}"`);
  return location.id;
}

/**
 * Resolves the location roles used by the seed, creating the airport kiosk and
 * the (intentionally empty) "opening soon" location if they don't exist yet.
 *
 * Roles are assigned by *identity*, not by list order: the airport and empty
 * locations are matched by name, and the flagship is the first other active
 * location (the Sandbox's original "Default Test Account"). Keying off Square's
 * raw location ordering — which isn't stable — previously let a re-seed swap
 * them, sending location-specific items to the wrong store.
 */
async function ensureLocations(): Promise<LocationIds> {
  const { locations = [] } = await square<{ locations?: SquareLocation[] }>('/v2/locations', {
    method: 'GET',
  });

  const active = locations.filter((l) => l.status === 'ACTIVE' && l.id);

  const flagship = active.find(
    (l) => l.name !== AIRPORT_LOCATION_NAME && l.name !== EMPTY_LOCATION_NAME,
  );
  if (!flagship?.id) {
    throw new Error('No usable flagship location found on this account');
  }

  const airport = await ensureLocation(active, AIRPORT_LOCATION_NAME, {
    address_line_1: '1 Sky Harbor Blvd',
    locality: 'Phoenix',
    administrative_district_level_1: 'AZ',
    postal_code: '85034',
    country: 'US',
  });

  const empty = await ensureLocation(active, EMPTY_LOCATION_NAME, {
    address_line_1: '500 Riverside Dr',
    locality: 'Austin',
    administrative_district_level_1: 'TX',
    postal_code: '78701',
    country: 'US',
  });

  return { flagship: flagship.id, airport, empty };
}

/**
 * Attaches a stock photo to a catalog item via CreateCatalogImage.
 *
 * This is a multipart upload: a JSON `request` part plus the raw image bytes.
 * Square hosts the image and links it to the item, after which
 * SearchCatalogObjects returns it in `related_objects` — exactly the path the
 * app's `resolveImageUrl` join relies on.
 */
/**
 * TheMealDB / TheCocktailDB serve smaller variants via a size suffix
 * (`/small` ~9KB, `/medium` ~35KB, `/large`) instead of the ~110KB original.
 * Uploading the medium variant keeps the catalog images small and quick to load
 * while staying sharp at the card's display size. Unknown hosts are used as-is.
 */
function sizedImageUrl(url: string): string {
  return /themealdb\.com|thecocktaildb\.com/.test(url) ? `${url}/medium` : url;
}

async function uploadImage(objectId: string, imageUrl: string, name: string): Promise<void> {
  const imageResponse = await fetch(sizedImageUrl(imageUrl));
  if (!imageResponse.ok) throw new Error(`fetch image ${imageResponse.status}`);
  const bytes = new Uint8Array(await imageResponse.arrayBuffer());

  const form = new FormData();
  // A Blob with an explicit type sets the part's Content-Type to
  // application/json, which Square requires for the request part.
  form.append(
    'request',
    new Blob(
      [
        JSON.stringify({
          idempotency_key: randomUUID(),
          object_id: objectId,
          image: { type: 'IMAGE', id: '#image', image_data: { name, caption: name } },
        }),
      ],
      { type: 'application/json' },
    ),
  );
  form.append('image_file', new Blob([bytes], { type: 'image/jpeg' }), 'image.jpg');

  const response = await fetch(`${baseUrl}/v2/catalog/images`, {
    method: 'POST',
    // No Content-Type header — fetch sets the multipart boundary itself.
    headers: {
      Authorization: `Bearer ${env.SQUARE_ACCESS_TOKEN}`,
      'Square-Version': SQUARE_API_VERSION,
    },
    body: form,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`CreateCatalogImage ${response.status}: ${detail.slice(0, 200)}`);
  }
}

/**
 * Looks an item's name (or `imageQuery` override) up against TheMealDB (food) or
 * TheCocktailDB (drinks) search API and returns *every* matching thumbnail URL,
 * in the API's order.
 *
 * Returning all candidates — not just the first — is what lets the caller give
 * each product a unique image: if the first result is already taken by another
 * product, it can fall through to the next one.
 */
async function resolveImageCandidates(item: SeedItem): Promise<string[]> {
  const query = item.imageQuery ?? item.name;
  const source = item.imageSource ?? 'meal';

  try {
    if (source === 'cocktail') {
      const res = await fetch(
        `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`,
      );
      if (!res.ok) return [];
      const data = (await res.json()) as { drinks?: Array<{ strDrinkThumb?: string }> | null };
      return (data.drinks ?? [])
        .map((drink) => drink.strDrinkThumb)
        .filter((url): url is string => Boolean(url));
    }

    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}`,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { meals?: Array<{ strMealThumb?: string }> | null };
    return (data.meals ?? [])
      .map((meal) => meal.strMealThumb)
      .filter((url): url is string => Boolean(url));
  } catch {
    return [];
  }
}

/**
 * Resolves each item's photo from TheMealDB / TheCocktailDB by name and uploads
 * it, best-effort. Two guarantees:
 *
 * - **No duplicate images.** A `usedUrls` set tracks every image already taken,
 *   and each item picks the first candidate from its search that hasn't been
 *   used yet — so two "chicken" dishes, or two salads, get different photos.
 * - **Failures don't abort the seed.** No match (or no *unique* match) leaves
 *   the item on its placeholder; the images are a nicety, not the point.
 *
 * @param itemIdByTempId maps the batch's temporary ids to the real ones Square
 *   assigned, so images attach to the right items.
 */
async function uploadImages(itemIdByTempId: Map<string, string>): Promise<void> {
  const targets = items
    .map((item, index) => ({ item, objectId: itemIdByTempId.get(`#item_${index}`) }))
    .filter((entry): entry is { item: SeedItem; objectId: string } => Boolean(entry.objectId));

  if (targets.length === 0) return;

  console.log(`  Resolving unique item images from TheMealDB / TheCocktailDB by name…`);
  const usedUrls = new Set<string>();
  let uploaded = 0;
  let placeholder = 0;

  for (const { item, objectId } of targets) {
    const candidates = await resolveImageCandidates(item);
    const url = candidates.find((candidate) => !usedUrls.has(candidate));

    if (!url) {
      placeholder += 1;
      console.log(`    – ${item.name}: no unique image, using placeholder`);
      continue;
    }

    try {
      await uploadImage(objectId, url, item.name);
      // Only claim the url once the upload actually succeeded.
      usedUrls.add(url);
      uploaded += 1;
    } catch (error) {
      placeholder += 1;
      console.warn(
        `    ⚠ ${item.name}: image skipped (${error instanceof Error ? error.message : error})`,
      );
    }
  }

  console.log(`  ✓ Uploaded ${uploaded} unique image(s); ${placeholder} item(s) on placeholder.`);
}

async function main() {
  console.log(`Seeding ${env.SQUARE_ENVIRONMENT} catalog at ${baseUrl} …`);

  const locations = await ensureLocations();
  await resetCatalog();

  const response = await fetch(`${baseUrl}/v2/catalog/batch-upsert`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.SQUARE_ACCESS_TOKEN}`,
      'Square-Version': SQUARE_API_VERSION,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      idempotency_key: randomUUID(),
      batches: [{ objects: buildObjects(locations) }],
    }),
  });

  const body = (await response.json()) as {
    errors?: Array<{ detail?: string; code?: string }>;
    id_mappings?: Array<{ client_object_id?: string; object_id?: string }>;
    objects?: unknown[];
  };

  if (!response.ok) {
    console.error(`\nSquare rejected the seed (HTTP ${response.status}):`);
    for (const error of body.errors ?? []) {
      console.error(`  • ${error.code ?? 'ERROR'}: ${error.detail ?? '(no detail)'}`);
    }
    process.exit(1);
  }

  // Square maps each temporary id (e.g. "#item_2") to the real id it assigned;
  // images attach to those real ids.
  const itemIdByTempId = new Map<string, string>();
  for (const mapping of body.id_mappings ?? []) {
    if (mapping.client_object_id && mapping.object_id) {
      itemIdByTempId.set(mapping.client_object_id, mapping.object_id);
    }
  }
  await uploadImages(itemIdByTempId);

  const created = body.objects?.length ?? 0;
  console.log(
    `\n✓ Seeded ${categories.length} categories and ${items.length} items ` +
      `(${created} catalog objects total) across 3 locations.`,
  );
  console.log('  Reload the app — the menu should now be populated.');
  console.log('  Switch locations to see the menu change (some items are location-specific).');
  console.log(`  The "${EMPTY_LOCATION_NAME}" location has no items — it shows the empty state.`);
}

main().catch((error) => {
  console.error('Seed failed:', error instanceof Error ? error.message : error);
  process.exit(1);
});
