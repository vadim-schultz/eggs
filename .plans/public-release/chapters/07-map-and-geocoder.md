---
name: Chapter C7 - Map and place-name provider
overview: "Map tiles and place names come from a provider that the owner chose, set by build variables, with rounded and cached lookups."
id: C7
depends_on: ["C1"]
touches: ["src/features/browse/components/MapView/MapView.tsx", "src/features/browse/components/MapView/MapView.test.tsx", "src/features/location/services/", "src/lib/env.ts", "src/lib/env.test.ts", ".env.example", ".env.test"]
execution: chapter-implementer
isProject: false
---

# C7 - Map and place-name provider

**Depends on:** C1 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The app loads tiles and place names only from the configured provider, and it
shows the attribution. The geocoder receives coordinates with at most 3
decimals, and one page load looks up each rounded position once.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I6 and I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): the C7 row, the per-chapter gate, and the final gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): O8.
- [../legal-checklist.md](../legal-checklist.md): F6 and the map row.

## Coordination scope

**Add:**

- `src/features/location/services/mapProvider.ts`, the one module that reads the provider settings

**Edit:**

- `src/features/browse/components/MapView/MapView.tsx` and `MapView.test.tsx`
- `src/features/location/services/` (`geocodeApi.ts`, `municipality.ts`, and their tests)
- `src/lib/env.ts`, `src/lib/env.test.ts`, `.env.example`, `.env.test`

**Do not edit:**

- `src/features/listings/` and the rest of `src/features/browse/` (C1, C4, C5, C6, C11)
- `src/features/location/hooks/`. The callers of `reverseMunicipality` keep its signature.
- `docs/operations/deploy.md` (C8) and `wrangler.jsonc` (C5)

## Work items

**Blocked: question O8 is open.** Do not assign this chapter until the owner
chooses a provider and a budget.

### 1. Choose the provider

The chief of staff does this step with the owner, before the chapter branch
exists. Compare candidate providers for tiles and reverse geocoding:

- Terms that permit public use from a browser
- EU location of the processing
- Processor agreement
- Price, free tier, rate limit, and behavior when the quota ends
- API shape: raster tile URL for Leaflet `TileLayer`, reverse response format, and permission to cache results
- Restriction of a public key by domain
- Required attribution

Cite the URL and the read date for each fact. Record the choice and the budget
in `../gaps-and-decisions.md`, and close O8. A provider that needs a new npm
dependency needs a written reason.

### 2. Settings

- Variables: `VITE_MAP_TILE_URL`, `VITE_MAP_ATTRIBUTION`, `VITE_GEOCODER_URL`. Add `VITE_GEOCODER_KEY` only if the provider needs a separate key. It is then required.
- A key is public in the bundle. Restrict it to `eierbauer.cc`. Use a separate key for local development. Commit no real key.
- Red: `returns the map provider settings when present` and `throws when VITE_MAP_TILE_URL is missing`, with the same negative test for each other variable. Each error names its variable.
- Green: add `getMapEnv` to `env.ts`. `mapProvider.ts` calls it at module load, so a missing variable stops the start. Put dummy `.test` domain values in `.env.test` and empty entries in `.env.example`.
- Refactor: audit all of `env.ts`. Reuse `requireVar`.

### 3. Tiles

- Red: `loads tiles from the configured provider with its attribution` and `requests no tile from the public OpenStreetMap servers`. Read the `src` of `img.leaflet-tile` and the text of the attribution control. If jsdom creates no tile, give the map container a size in the test.
- Green: `TileLayer` takes `url` and `attribution` from `mapProvider.ts`.
- Refactor: audit all of `MapView`. Extract the user marker inside the same file.

### 4. Rounded lookup

- Red: `sends coordinates rounded to 3 decimals` and `returns null when the request rejects`. Change the existing query test to `resolves a point to its municipality name through the configured geocoder`.
- Green: round in `geocodeApi.ts`, build the URL from the configured values, and map the provider response. Return `null` for a network error, a bad response, or a bad body.
- Keep `returns null after one request when the response is not ok`. It guards against a retry and already passes.
- Refactor: one adapter only, so add no factory. Separate URL building, rounding, and response mapping. Rename the `Nominatim` types.

### 5. Cache

- Red: `looks up the same rounded position once` and `sends a new request after a failed lookup`. The second test is a guard and passes before the change.
- Green: keep one in-memory entry for each rounded position. Calls in flight share it. Remove the entry after a failure, so only a new user action sends a new request. Add no automatic retry.
- Use different coordinates in each test, because the cache lives in the module.
- Refactor: move the cache to its own small helper if `geocodeApi.ts` holds two concerns or exceeds about 100 lines.

### 6. Build variables

Vite puts `VITE_` values into the bundle at build time. `./ci.sh` and the CI
workflow build without the map variables, and the build still passes. The check
runs only in the browser. Vitest reads the dummy values from `.env.test`.

**The release chapter, C10, must set the variables in the Cloudflare build
settings before the merge.** Otherwise the live site fails to start. Developers
add the same variables to `.env.local` for `npm run dev`.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Settings | `returns the map provider settings when present` | `throws when VITE_GEOCODER_URL is missing` |
| Tiles | `loads tiles from the configured provider with its attribution` | `requests no tile from the public OpenStreetMap servers` |
| Rounding and failure | `sends coordinates rounded to 3 decimals` | `returns null when the request rejects` |
| Cache | `looks up the same rounded position once` | `sends a new request after a failed lookup` |

## Review gate

- O8 is closed, and the code matches the recorded provider.
- No real key is in the repository. The owner confirms the domain restriction.
- The attribution matches the provider terms.
- `package.json` is unchanged, or the reason for the new dependency is recorded.
- No new analytics, trackers, or remote fonts (I7).

## Out of scope

- Naming the provider in the privacy notice: C5.
- Processor list, processor agreement record, and deploy runbook variables: C8.
- Accepting agreements and checking network requests: C9 and C10.
- Stored position precision: C1.

## Verification

```bash
# Run from the repository root.
npx vitest run src/lib/env.test.ts src/features/location src/features/browse/components/MapView
git grep -nE '(tile|nominatim)\.openstreetmap\.org' -- src ':!*.test.ts' ':!*.test.tsx'
./ci.sh
```

Expected: the tests pass. `git grep` prints nothing and exits 1. `./ci.sh` exits 0.

## Refactor report

_To be filled in by the implementer._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c7-map-provider`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
