# Square Menu Viewer

A mobile-first web app that displays a restaurant's menu from the Square Catalog API, filtered by location and grouped by category.

The Square access token lives only on the server. The browser talks exclusively to this project's own API.

---

## Quick start

```bash
# 1. Install (npm workspaces — one install covers all three packages)
npm install

# 2. Configure
cp .env.example .env
#    Then put your Square Sandbox access token in .env

# 3. (Optional) Seed the Sandbox with a demo menu — see note below
npm run seed

# 4. Run both servers
npm run dev
```

- Web app → <http://localhost:5173>
- API → <http://localhost:3000>

### Seeding a demo menu

A fresh Square Sandbox account has **one location and an empty catalog**, so the
app correctly shows "This location is empty" until something exists to display.
One command populates a realistic menu — 5 categories, 4–5 items each, multi-size
variations and a variable-priced special:

```bash
npm run seed
```

It also **creates two more locations**: an "Airport Kiosk" and an intentionally
empty "Riverside — Opening Soon" (so the empty-location state is demonstrable).
Items are split across the two stocked locations so **switching location visibly
changes the menu**, with some overlap. Each item's **photo is resolved by name**
from the free TheMealDB / TheCocktailDB *search* API and uploaded via
`CreateCatalogImage`, so the image join runs against live Square data. Images are
**de-duplicated** — each product gets a distinct photo — and any dish with no
match simply keeps its placeholder (best-effort). The seed is idempotent (it
resets the catalog to the same known state each run rather than stacking
duplicates) and refuses to touch a production account.

> **After seeding, restart the API.** The server caches each location's menu for
> `CACHE_TTL_SECONDS`, so a menu it already fetched as empty stays empty until
> the cache expires or the process restarts. This is expected caching behaviour,
> not a bug.

### Getting a Square Sandbox token

1. Sign up at <https://developer.squareup.com> and create an application.
2. In the Developer Dashboard, switch to the **Sandbox** tab.
3. Copy the **Sandbox Access Token** into `SQUARE_ACCESS_TOKEN` in `.env`.
4. The sandbox ships with test catalog data. To add your own, open the Sandbox Seller Dashboard from the same page.

> **Note on sandbox data:** the quickest way to get a well-categorised menu is
> `npm run seed` (above). Alternatively, add items by hand in the Sandbox Seller
> Dashboard — but note Square's own default sandbox items are often uncategorised
> and marked present at all locations, so they land in an `Uncategorized` group.

### Docker

The whole stack runs with one command (needs a `.env` at the repo root):

```bash
docker compose up --build
```

Then open <http://localhost:8080>. nginx serves the built SPA and reverse-proxies
`/api` to the API container, so the browser talks to a single origin — no CORS
config and no API URL baked into the bundle. The web container waits on the
API's `/health` check before starting.

### Deploying to Vercel

Vercel runs OCI images as container Functions, so the same Docker approach
deploys — but **not** via `docker-compose`, which Vercel doesn't use.

Deployment is a **single container**: [`Dockerfile.vercel`](Dockerfile.vercel) at
the repo root. Vercel auto-detects that filename and routes all traffic to it;
the committed [`vercel.json`](vercel.json) is intentionally minimal (schema only).
It builds the SPA, then runs the API with `WEB_DIST_DIR` pointing at the bundle,
so one process serves both on one origin — which is what keeps the client's
relative `/api/...` calls working with no CORS setup and no API host baked into
the build.

Project settings for the import:

| Setting | Value |
| --- | --- |
| Root Directory | `./` (repo root) |
| Framework Preset | Other |
| Environment Variables | `SQUARE_ACCESS_TOKEN`, `SQUARE_ENVIRONMENT`, optionally `SQUARE_WEBHOOK_*` |

**Root Directory must be the repo root.** This is an npm-workspaces monorepo:
the API imports `@perdiem/shared` and the lockfile lives at the top level, so a
narrower root (e.g. `apps/api`) can neither install nor resolve them — and the
root `Dockerfile.vercel` would never be seen. Pointing it at `apps/api`
produces a build that finishes in milliseconds with *"Build output contains no
functions or static directory"* and a site that 404s on every path.

`.env` is never deployed — `.dockerignore` excludes it, so secrets can't land in
an image layer. Set them in **Project Settings → Environment Variables**
instead. Don't set `PORT`: the Dockerfile sets it to `80`, which is where Vercel
routes by default.

`docker-compose.yml` and `docker/Dockerfile.{api,web}` are the local /
any-other-host path and are unaffected by any of this. They differ from the
Vercel image in two ways worth knowing: compose runs the API on port 3000 with
nginx as a separate container proxying `/api` to it, whereas the Vercel image
runs one process on port 80 and serves the static files from Express.

> **Caching behaves differently on serverless.** Container Functions are
> stateless and scale to zero after ~5 minutes idle, so the in-memory TTL cache
> is per-instance and disappears on cold start — expect a lower hit rate than a
> long-lived server, and note that a webhook only invalidates the instance that
> received it. For a real deployment this is the point at which the cache should
> move to Redis / Vercel KV; the cache interface (`get`/`set`/`invalidate`/
> `invalidateAll`) is already shaped for that swap. The app is correct either
> way — this costs extra Square calls, not correctness.

> **Optional cost tweak:** the web service is a container here for symmetry with
> compose. Serving the SPA from Vercel's native static build instead would put
> it on the CDN with no cold start and no Active-CPU billing — worth doing if
> this were more than a demo.

### Other commands

| Command | Description |
| --- | --- |
| `npm run seed` | Reset the Sandbox catalog to a demo menu |
| `npm test` | Run every test in both workspaces |
| `npm run typecheck` | Typecheck all three packages |
| `npm run build` | Typecheck and produce the production web bundle |
| `npm run dev:api` / `npm run dev:web` | Run one side only |

---

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `SQUARE_ACCESS_TOKEN` | yes | — | Square API token. Server-side only. |
| `SQUARE_ENVIRONMENT` | no | `sandbox` | `sandbox` or `production`. |
| `PORT` | no | `3000` | API port. |
| `CACHE_TTL_SECONDS` | no | `300` | Cache lifetime. `0` disables caching. |
| `LOG_LEVEL` | no | `info` | `debug`, `info`, or `silent`. |
| `SQUARE_BASE_URL` | no | — | Overrides the Square base URL. For pointing at a local mock; leave unset normally. |
| `SQUARE_WEBHOOK_SIGNATURE_KEY` | no | — | Enables the webhook endpoint. Without it, webhooks are refused. |
| `SQUARE_WEBHOOK_NOTIFICATION_URL` | no | — | The exact public webhook URL registered with Square (it is part of the signed payload). |

Config is validated with Zod at boot ([`apps/api/src/config/env.ts`](apps/api/src/config/env.ts)). A missing or malformed value fails immediately with a readable message rather than surfacing as a confusing 500 on the first real request.

---

## Architecture

```
perdiem_task/
├── packages/shared/        # Wire types — the API contract, defined once
├── apps/api/               # Express proxy for the Square API
│   └── src/
│       ├── app.ts          # App factory (exported so tests can mount it)
│       ├── config/         # Zod-validated env
│       ├── middleware/     # Request logging, central error handling
│       ├── routes/         # Thin: validate → call service → respond
│       ├── services/       # Square client, pagination, mapping, caching
│       └── lib/            # TTL cache, error types, logger
└── apps/web/               # Vite + React client
    └── src/
        ├── api/            # Typed fetch wrapper (the only place HTTP lives)
        ├── constants/      # Config, storage keys, animation settings
        ├── types/          # Shared UI interfaces
        ├── utils/          # Formatting, ratings, category icons, highlight
        ├── context/        # CartProvider (demo cart)
        ├── hooks/          # Data loading + all business logic / behaviours
        ├── components/     # Purely presentational, reusable UI (+ states/)
        ├── containers/     # Section orchestration (MenuContent, MenuSection)
        └── pages/          # MenuPage — composition + page layout
```

The client follows a layered architecture: **pages** compose sections and own
layout; **containers** orchestrate related UI; **components** are purely
presentational; **hooks** hold every piece of business logic, derived state and
behaviour (`useMenuPage` is the page's brain, with focused hooks like
`useLocations`, `useMenu`, `useDebouncedValue`, `useAddToCart` and
`useVariation` beneath it); **utils/constants/types** stay free of React.

Styling is **Tailwind CSS**, written as utility classes in the JSX. The palette
is a set of CSS custom properties (in `styles.css`) mapped into the Tailwind
theme, so the `[data-theme='dark']` overrides re-skin every utility at runtime
with no `dark:` variants. `styles.css` holds only what utilities can't express
cleanly — the tokens, base resets, and the WOW.js/animate.css reveal hooks.

**Request flow**

```
Browser → /api/catalog?location_id=X
            ↓
        route (validate)
            ↓
        catalogService ──► TTL cache ──HIT──► response
            ↓ MISS
        squareClient ──► Square SearchCatalogObjects (all pages)
            ↓
        catalogMapper (filter by location → join → group)
            ↓
        cache + respond
```

### Three decisions worth calling out

**One cached menu serves both catalog endpoints.** `/api/catalog` and `/api/catalog/categories` are built from the same cached, normalized value. The frontend calls both — the categories endpoint drives the navigation rail, the catalog endpoint provides the items — but the second call costs no extra Square round trip, and the two responses can never disagree about what's on the menu. It also makes "only return categories with at least one item at this location" correct by construction — an empty category group is never built in the first place, so it cannot be returned.

**Search is filtered on the server.** `GET /api/catalog?q=` narrows the (already-cached) menu server-side and returns the same grouped shape, so searching costs no extra Square call and stays consistent with the unfiltered view. The client debounces keystrokes into these requests. (The brief allows purely client-side filtering; server-side keeps the filtering logic in one place — the shared `searchMenu` — and would scale to catalogs too large to ship whole.)

**Pure mapping is separated from I/O.** Every tricky transformation — location presence, related-object joins, variable pricing — lives in [`catalogMapper.ts`](apps/api/src/services/catalogMapper.ts) as pure functions over plain objects. That's what makes them directly unit-testable without mocking HTTP, and it keeps the service layer to orchestration.

**The token is confined to one module.** [`squareClient.ts`](apps/api/src/services/squareClient.ts) is the only file that reads `SQUARE_ACCESS_TOKEN`. Everything above it works with typed request/response objects.

---

## API

### `GET /api/locations`

Active locations only, sorted by name.

```json
{
  "locations": [
    {
      "id": "L1",
      "name": "Brooklyn",
      "address": "123 Bedford Ave, Brooklyn, NY 11211",
      "timezone": "America/New_York",
      "status": "ACTIVE"
    }
  ]
}
```

### `GET /api/catalog?location_id=<ID>[&q=<TEXT>]`

Menu for a location, grouped by category and ordered by the merchant's category ordinal. The optional `q` filters items by name or description, server-side; categories with no match are dropped and `item_count` reflects the filtered result.

```json
{
  "location_id": "L1",
  "item_count": 12,
  "categories": [
    {
      "id": "CAT_MAINS",
      "name": "Mains",
      "items": [
        {
          "id": "ITEM_1",
          "name": "Classic Cheeseburger",
          "description": "Quarter-pound grass-fed beef patty…",
          "category": "Mains",
          "image_url": "https://…/burger.png",
          "variations": [
            { "id": "V1", "name": "Single", "price": { "amount": 1450, "currency": "USD" } },
            { "id": "V2", "name": "Double", "price": { "amount": 1850, "currency": "USD" } }
          ]
        }
      ]
    }
  ]
}
```

### `GET /api/catalog/categories?location_id=<ID>`

```json
{
  "location_id": "L1",
  "categories": [{ "id": "CAT_MAINS", "name": "Mains", "item_count": 3 }]
}
```

### `POST /api/webhooks/square`

Receives Square notifications. On `catalog.version.updated` it clears the
catalog cache, so a menu edit shows up within seconds instead of waiting out the
TTL — this is the cache *invalidation* half of the caching story.

Every request must carry a valid `x-square-hmacsha256-signature`; the signature
is HMAC-SHA256 over `notificationUrl + rawBody`, compared in constant time.
Unsigned or mis-signed requests get `401` and do **not** touch the cache — an
unverified cache-busting endpoint would be a free way to hammer Square through
us. If the signature key isn't configured the endpoint returns `503` rather than
accepting anything blindly.

Verifying the signature needs the exact bytes Square sent, so `express.json()`
captures the raw body via its `verify` hook (a re-serialized body would not
reproduce the hash).

See `.env.example` for the ngrok + dashboard setup. Deployed, the registered URL
is just your public one (e.g. `https://<project>.vercel.app/api/webhooks/square`)
— it must match `SQUARE_WEBHOOK_NOTIFICATION_URL` exactly, since the URL is part
of the signed payload.

### Errors

Every non-2xx response has the same shape. Upstream detail is logged, never returned.

```json
{ "error": { "code": "UPSTREAM_ERROR", "message": "Unable to reach the menu service." } }
```

| Code | Status | Cause |
| --- | --- | --- |
| `BAD_REQUEST` | 400 | Missing or blank `location_id` |
| `NOT_FOUND` | 404 | Unknown route, or Square reported the resource missing |
| `RATE_LIMITED` | 429 | Square rate limit |
| `UPSTREAM_ERROR` | 502 | Square unreachable, unauthenticated, or erroring |
| `INTERNAL_ERROR` | 500 | Unhandled bug |

Responses carry `X-Cache: HIT | MISS`, and the request log line reports the same, so caching is visible without instrumentation:

```
2026-02-19T13:54:55.101Z INFO  GET /api/catalog?location_id=L1 200 4.2ms cache=hit
```

---

## Handling Square's data model

The parts of the integration most likely to be silently wrong, and how they're handled:

**Location presence takes three fields, not two.** An object present at all locations can still be *excluded* from specific ones:

```ts
present_at_all_locations
  ? !absent_at_location_ids?.includes(locationId)   // ← easy to miss
  : present_at_location_ids?.includes(locationId)
```

Missing `absent_at_location_ids` means showing a merchant items they deliberately removed from that store. Variations are filtered by the same rule independently of their parent item, since an item can be sold at a location while some of its sizes are not.

**Categories moved twice.** Square has shipped three generations of the item→category link. All three are read, newest first: `categories[]` (current, multi-category — lowest ordinal wins), then `reporting_category`, then the deprecated `category_id`. This means the app works regardless of which API version an account is on. Items with no resolvable category go into an `Uncategorized` group rather than disappearing.

**Images and categories are joined from `related_objects`, not re-fetched.** With `include_related_objects: true`, one `SearchCatalogObjects` call returns the referenced `CatalogCategory` and `CatalogImage` objects alongside the items. Those are indexed into a `Map` once (`indexById`), then each item resolves its category name and its first image URL by id — O(1) lookups rather than a call per item. `resolveImageUrl` walks `item_data.image_ids` and reads `CatalogImage.image_data.url`; a missing image resolves to `null` and the client shows a placeholder. (`npm run seed` uploads real photos via `CreateCatalogImage`, so this path runs against live Square data, not just fixtures.)

**Pagination is drained, not sampled.** `SearchCatalogObjects` is called until the cursor is exhausted, accumulating objects *and* related objects across all pages before mapping — a category referenced on page one often arrives on page two. A 50-page ceiling guards against an unbounded loop.

**Prices live on variations and can be absent.** `price_money` is omitted entirely for `VARIABLE_PRICING` items. Those are sent as `null` and rendered as "Variable"; rendering `$0.00` would put a wrong price on a menu. Money crosses the wire as minor units plus a currency code and is formatted client-side with `Intl.NumberFormat`, so it follows the viewer's locale.

**Upstream 401 becomes 502.** A bad server-side token is an upstream failure. Returning 401 to the browser would tell users *their* request was unauthorized, sending them to debug the wrong thing.

---

## Frontend

Mobile-first (designed at 375px) and styled as a premium restaurant ordering
platform: a sticky glass navbar with search as the primary element, a category
sidebar, a hero banner, product cards with quick actions, a details modal, and a
rich footer.

- **Navbar** — sticky, with the brand on the left, the **search bar** as the
  primary element in the centre, and the **location selector**, **cart badge**
  and **theme toggle** on the right. On mobile the search drops to its own row
  and the navbar stays compact.
- **Location selector** — a native `<select>` layered invisibly over a branded
  "Ordering from …" pill, so it keeps platform-correct touch behaviour, keyboard
  support and screen reader semantics. The choice persists in `localStorage`; a
  stored id that's no longer active is discarded rather than leaving the app
  stuck. Selecting a location clears the search (a leftover query would silently
  filter the new menu).
- **Category navigation** — from `GET /api/catalog/categories`, with per-category
  item counts. It renders as a **fixed sidebar on desktop** and a **horizontal,
  scrollable pill rail on mobile** (a drawer would read as page navigation, not
  filtering). The active category is driven by `IntersectionObserver` on the
  section headings and clicking one smooth-scrolls to it.
- **Product cards** — a large image (lazy-loaded below the fold, fading in over a
  shimmer, with a placeholder for both "no image" and "failed to load"), demo
  **rating stars**, **favourite (heart)** and **view details (eye)** quick
  actions, the name, a description collapsed behind *Read more* only when text is
  genuinely hidden, and — for multi-variation items — **one dynamic price with a
  size dropdown**, beside a full-width **Add to cart** button. Search terms are
  highlighted in the name and description.
- **Product details modal** — opened from a card, rendered through a portal: a
  large image on one side; name, rating, description, size dropdown, quantity
  stepper, dynamic price, add-to-cart and favourite on the other. Backdrop blur,
  entrance animation, focus moved in and restored on close, Escape-to-close and
  body-scroll lock.
- **Search** — debounced input that queries `GET /api/catalog?q=`, so filtering
  happens on the server (against its cached menu). Previous results stay on
  screen while the next request is in flight, so typing never flashes a skeleton;
  emptied categories are hidden and matches are highlighted.
- **States** — skeletons shaped like the real cards, an error state with a working
  retry, and distinct empty states for "no locations", an empty location (with a
  *Change location* CTA — the seed ships one empty location to show this), and
  "nothing matches your search".
- **Dark mode** — a navbar toggle, persisted to `localStorage`, defaulting to the
  OS `prefers-color-scheme`. An inline script in `index.html` resolves the theme
  *before* first paint, so there's no flash. Only colour tokens are redefined for
  dark; every component reads through them.
- **Animations** — scroll-reveal on cards and sections via WOW.js + animate.css,
  a glow on add-to-cart, and a heart pop on favourite — all skipped under
  `prefers-reduced-motion`.
- **Accessibility** — labelled controls, `aria-current` on the active category,
  `aria-pressed` on toggles, `role="alert"` on errors, a polite live region for
  loading/result counts, a labelled `role="dialog"` modal, visible focus rings,
  and generous touch targets.

State is handled with small hooks rather than a state library. `useAsync` returns
the same `{ data, loading, error, retry }` shape everywhere — which is what lets
every consumer render the same three branches — and `useLocations`,
`useCategories` and `useMenu` are thin wrappers over it. `useMenuPage` composes
those into everything the page needs, keeping the page and its components purely
presentational.

---

## Testing

```bash
npm test              # 142 tests across both workspaces (113 API, 29 web)
```

**Unit tests** (`tests/unit/`) — pure functions, no I/O, no mocks. Location presence across all four branches, the three-generation category resolution, image joins, variable pricing, address flattening, TTL expiry via an injected clock, Square error mapping, webhook signature verification (including tampered bodies and length-mismatch safety), currency formatting, search filtering.

**Integration tests** (`tests/integration/`) — the real app end to end with only the outermost boundary replaced.

- *API:* MSW intercepts at the HTTP layer, so the Square client's own fetch, headers, status handling and JSON parsing all genuinely run — the only thing that isn't real is Square. Supertest drives the actual Express app. Covers multi-page cursor draining, per-location filtering, server-side `?q=` search, cache hits (asserting Square is called exactly once), and that no token or upstream detail appears in an error response.
- *Webhooks:* a correctly signed `catalog.version.updated` is shown to actually bust the cache (the next request re-hits Square), while unsigned, mis-signed and tampered payloads are rejected **and leave the cache intact**.
- *Web:* React Testing Library renders the real `App` with `fetch` stubbed, driving it as a user would — select a location, type a search, expand a description, click retry after a failure.

**No end-to-end tests.** Cut for time, and worth being explicit about rather than papering over with a smoke test. A genuine e2e layer here would run the real API against Square's sandbox in a browser and assert the full path: pick a location → categories render → search narrows results → refresh restores the location. The distinction from the integration tests above is that nothing would be stubbed, including the network and Square itself.

---

## Trade-offs and limitations

**A hand-written Square client instead of the SDK.** This service is a thin proxy over two endpoints. The official SDK has churned through several incompatible rewrites and models money as `BigInt`, which `JSON.stringify` refuses to serialize. Owning ~80 lines of types ([`types/square.ts`](apps/api/src/types/square.ts)) buys version stability and makes the HTTP layer exactly mockable. For broader Square usage — payments, orders, webhooks — the SDK would win.

**In-memory cache, not Redis.** Correct and dependency-free for a single instance. With more than one API instance you'd want Redis, both so instances share a view and so invalidation reaches all of them. The cache interface (`get`/`set`/`invalidate`/`invalidateAll`) is deliberately Redis-shaped to make that swap mechanical.

**No cache stampede protection.** Two concurrent requests for a cold key will both call Square. Self-correcting and harmless at this scale; a single-flight map is the fix if upstream cost mattered.

**Cache invalidation needs the webhook configured.** With `SQUARE_WEBHOOK_*` set, a `catalog.version.updated` notification clears the cache immediately. Without it the cache is purely time-based, so a menu edit can take up to `CACHE_TTL_SECONDS` to appear — correct, just less prompt.

**No state library on the client.** Three hooks cover this app's needs. React Query would earn its place with more endpoints, background refetching, or shared cache across routes.

**No ACL.** Explicitly out of scope per the brief. The API is unauthenticated and serves one merchant's catalog — whichever account the token belongs to.

**The API runs through `tsx` rather than a compiled bundle.** Fine for development and for this exercise; a production deployment would compile ahead of time.

**The premium UI has a demo-only layer.** The card ratings, the favourite (heart) toggle, and the cart (add / quantity / navbar badge) are presentation-layer showcase features — the Square catalog has no ratings, and this is a menu *viewer* with no order/checkout API. Ratings are a stable value derived from the item id, favourites persist in `localStorage`, and the cart is in-memory for the session; nothing is sent anywhere. Scroll-reveal animations use [WOW.js](https://wowjs.uk/) + animate.css: WOW.js ships as a global script so it's loaded from [`public/vendor/wow.js`](apps/web/public/vendor/wow.js) rather than bundled, pre-hiding is gated behind a `wow-on` class set only in a real browser with motion enabled, and the whole layer is skipped under `prefers-reduced-motion`.

---

## Screenshots

Captured at a 375px-wide viewport (the target mobile width). To reproduce: run
`npm run dev`, open <http://localhost:5173>, and grab the menu grid, an active
search, and the error state (stop the API to trigger it).

| Menu | Search | Error |
| --- | --- | --- |
| ![Menu grid](docs/screenshots/menu.png) | ![Active search](docs/screenshots/search.png) | ![Error state](docs/screenshots/error.png) |

> Image files live in `docs/screenshots/`. They are the one deliverable that
> must be captured on a machine with a real Square Sandbox token and a browser,
> so they are added at submission time rather than generated by the build.
