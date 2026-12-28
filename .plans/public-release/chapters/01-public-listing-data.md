---
name: Chapter C1 - Protect public listing data
overview: "The public sees only safe columns of visible listings, stored positions are rounded, and only checked database functions change stock and reservations."
id: C1
depends_on: []
touches: ["supabase/migrations/20261229100000_public_listing_privacy.sql", "supabase/checks/public_listing_privacy.sql", "scripts/rls-smoke.ts", "scripts/rls-smoke/support.ts", "scripts/rls-smoke/run.ts", "scripts/rls-smoke/public-read.check.ts", "scripts/rls-smoke/write-paths.check.ts", ".github/workflows/ci.yml", "src/features/listings/", "src/features/browse/"]
execution: chapter-implementer
isProject: false
---

# C1 - Protect public listing data

**Depends on:** none · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

A signed-out caller cannot read the `listing` table, and public results hold no seller ID, note, or expired row.
Stored positions have at most 2 decimals. Only `reserve_listing` and `cancel_reservation` let a user change reservations and the stock that depends on them.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I1, I2, I5, I8, and Decided. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Per-chapter gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D2, D3, D4, D5, D8, D9, O5.
- `supabase/migrations/`: all files. No file revokes a function grant.

The code shows these open paths today:

- Read: `listing_select_public` is `using (true)`. `listings_near` returns `seller_id`, `note`, and exact positions. `fetchListing` uses `select("*")`.
- `apply_listing_reserve_inventory` is `security definer` with no caller check. The default `PUBLIC` grant lets a signed-out caller change stock, upward with a negative count.
- `lock_listing_for_reserve` and `expire_listings` have the same default grant.
- `reservation_insert_buyer` allows a direct insert with any `egg_count` and no stock change. A later cancel adds that count to the stock.
- `reservation_update_participant` allows a change of `egg_count`, `status`, or `listing_id`. A new `listing_id` reveals the contact text of another listing.

## Coordination scope

**Add:**

- `supabase/migrations/20261229100000_public_listing_privacy.sql`
- `supabase/checks/public_listing_privacy.sql`
- `scripts/rls-smoke/support.ts`, `scripts/rls-smoke/run.ts`, `scripts/rls-smoke/public-read.check.ts`, `scripts/rls-smoke/write-paths.check.ts`

**Edit:**

- `scripts/rls-smoke.ts`, `.github/workflows/ci.yml`
- In `src/features/listings/`: `types/listing.ts`, `services/listingsApi.ts`, `containers/ListingDetail.tsx`, `containers/SellerListingDialog.tsx`, their tests, and `Listing` fixtures
- In `src/features/browse/`: test fixtures only

**Do not edit:**

- `src/features/location/services/geocodeApi.ts`. C7 owns it and rounds the coordinates that the browser sends.
- `supabase/seed.sql` and `src/i18n/strings.de.ts` (C4). Existing migration files.
- `BuyerListingDialog.tsx` and `ReserveButton.tsx`. Their behavior belongs to C11.

## Work items

Run `npx --yes supabase start` and `npx --yes supabase db reset` first.
The migration must succeed when pasted twice into the SQL editor. Use `create or replace`, and `drop ... if exists` before triggers, policies, and changed return types.
The checks of work items 1 to 3 go into `public-read.check.ts`. The write-path checks of work items 4 and 5 go into `write-paths.check.ts`, which enforces I8. Every check creates its listings with the `admin` client (D9).

### 1. Smoke runner and rounded positions

`support.ts` exports the shared setup, moved from `rls-smoke.ts`, with this contract:

```ts
export interface SignedInUser { client: SupabaseClient; id: string }
export interface SmokeContext {
  admin: SupabaseClient; // service role
  anon: SupabaseClient;
  signIn(label: string): Promise<SignedInUser>; // new user, unique email
  check(name: string, assertion: () => Promise<void>): Promise<void>;
}
export function assert(condition: boolean, message: string): void;
export function newListing(sellerId: string, overrides?: ListingOverrides): ListingInsert;
```

Define `ListingOverrides` and `ListingInsert` as precise types. `ListingOverrides` includes the optional keys `egg_count`, `status`, `expires_at`, `location`, and `seller_declared_at`. C4 passes the last one from `rls-smoke.ts`, so that no later chapter edits `support.ts`.
Every `*.check.ts` file exports `export async function run(context: SmokeContext): Promise<void>`.
`run.ts` imports each such file in its folder, in name order, and calls `run`. It exits 1 on a failed check, a missing `run`, or no check file.
A check module creates its own users and rows, and does not assume an empty database. Later chapters only add `*.check.ts` files.
In the `rls-smoke` job of `ci.yml`, add `- run: npx tsx scripts/rls-smoke/run.ts` after the `rls-smoke.ts` step.

- **Red, happy:** `anon listings_near returns rounded coordinates`. Insert 52.523456, 13.404954 and expect 52.52, 13.4.
- **Red, negative:** `an owner update cannot store more than 2 decimals`.
- **Green:** a `before insert or update` trigger rounds longitude and latitude of `location` to 2 decimals. Then `update public.listing set location = location` rounds existing rows. Revoke execute on the trigger function from `public`, `anon`, and `authenticated` (I8).
- **Refactor:** `rls-smoke.ts` imports from `support.ts` and keeps no copy of the helpers.

### 2. Safe public functions

- **Red, happy:** `listing_public marks is_own for the owner only`.
- **Red, negative:** `public results hold no seller_id, note, expired row, or empty listing`.
- **Green:** drop `listings_near(double precision, double precision, int)` and create it again. Add `listing_public(p_listing_id uuid)`.
  - Both are `stable security definer` with `set search_path = public, extensions`.
  - Both return `id, egg_count, unit, price_per_egg_cents, currency, location_label, status, created_at, expires_at, lat, lng, is_own`.
  - `is_own` is `coalesce(seller_id = auth.uid(), false)`.
  - Both keep rows with `status = 'active'`, `egg_count > 0`, and `expires_at > now()`.
  - Revoke execute from `public`, then grant it to `anon` and `authenticated`.
- **Refactor:** the two functions repeat the columns and the filter. Extract one private SQL helper, or record why not. Revoke execute on a helper from `public`, `anon`, and `authenticated`.

### 3. Table read for owners and reservation holders

- **Red, happy:** `owner and reservation holder can select the listing row`. It passes today and guards the lockdown.
- **Red, negative:** `anon select on listing is denied`, and `an unrelated or cancelled buyer selects no listing row`.
- **Green:**
  - Add `has_active_reservation(p_listing_id uuid)`, `security definer`: `buyer_id = auth.uid()` and `status = 'active'`. Revoke execute from `public` and `anon`, then grant it to `authenticated`.
  - A direct subquery on `reservation` causes policy recursion, because `reservation_select_participant` reads `listing`.
  - Replace `listing_select_public` with `listing_select_owner_or_holder` for `authenticated`: `seller_id = auth.uid() or public.has_active_reservation(id)`.
  - Keep the owner test in the policy. `create_listing` uses `returning`, and a lookup helper cannot see the new row.
  - `revoke select on public.listing from anon`.
- In `rls-smoke.ts`, change `anon can select from listing` into `anon select on listing is denied`, with error code `42501`.
- **Refactor:** none expected.

After this step, reserving fails: `reservation_insert_buyer` reads `listing`, which the buyer can no longer see. Step 4 fixes it.

### 4. Close the function paths

- **Red, happy:** `a signed-in user without a reservation can still reserve`. Run it now and see it fail.
- **Red, negative:** each call returns error `42501` and leaves stock and status unchanged:
  - `anon and users cannot run apply_listing_reserve_inventory`, with a negative count
  - `anon and users cannot run lock_listing_for_reserve`
  - `anon and users cannot run expire_listings`
- **Green:**
  - Make `reserve_listing(uuid, int)` `security definer`. It rejects a null `auth.uid()` and a count that is null or not positive.
  - It keeps the calls to `lock_listing_for_reserve`, which checks active, unexpired, and remaining stock. It inserts `buyer_id = auth.uid()`.
  - Revoke both helpers and `expire_listings()` from `public, anon, authenticated`. Keep the `service_role` grant and the cron job.
  - Revoke `reserve_listing` from `public, anon`. Grant it to `authenticated`.
- **Refactor:** drop the `insufficient_privilege` handler in `reserve_listing`, which no longer applies.

### 5. Close direct reservation writes

- **Red, happy:** `buyer and seller can cancel through cancel_reservation` and stock returns once. This is a guard that passes today.
- **Red, negative:**
  - `a direct reservation insert is rejected and stock is unchanged`
  - `a direct update of egg_count, status, or listing_id is rejected`
  - `anon and a third user cannot cancel a reservation` (a guard that passes today, with no red phase)
- **Green:**
  - Drop `reservation_insert_buyer` and `reservation_update_participant`. Revoke `insert, update, delete` on `reservation` from `anon, authenticated`.
  - Make `cancel_reservation` `security definer`. Require `auth.uid()` to be the buyer or the listing's seller in the `update` itself. Keep its error message.
  - Revoke it from `public, anon`, and grant it to `authenticated`.
  - End the migration with `notify pgrst, 'reload schema'`.
- In `rls-smoke.ts`, one check inserts a reservation as user C. Make `admin` do that insert and expect `23505`, so the unique index stays tested. No check updates `reservation` directly.
- **Refactor:** keep each revoke next to its function.

### 6. Catalog check for the SQL editor

The hosted project has no migration history and no terminal. The SQL editor shows only the last result.
So the check file is one read-only query that returns `check_name, ok`, joined with `union all`.

- **Red, happy:** after the migration, every row has `ok = true`.
- **Red, negative:** before the migration, rows show `ok = false` and no error occurs. Use `to_regprocedure` and `coalesce` for missing functions.
- **Green:** check these facts:
  - The trigger exists, and no position is unrounded.
  - The only `SELECT` or `ALL` policy on `listing` is the new one, and `anon` lacks table select.
  - The public functions, the helper, `reserve_listing`, and `cancel_reservation` are `security definer`.
  - No public result column is `seller_id` or `note`.
  - `anon` and `authenticated` cannot execute the two stock helpers or `expire_listings`. `anon` cannot execute reserve or cancel.
  - `reservation` has no write policy, and neither role has a write privilege.
- **Refactor:** one `select` per fact with a readable `check_name`.

### 7. Read one listing through `listing_public`

- **Red, happy:** `fetchListing calls listing_public and returns the row`.
- **Red, negative:** `fetchListing returns null when listing_public returns no row`.
- **Green:** call `supabase.rpc("listing_public", { p_listing_id: id })` and return `data?.[0] ?? null`. Remove the client-filter test, which step 2 replaces. Update the `supabase` mocks in `listingsApi.test.ts` and `ListingDetail.test.tsx`.
- **Refactor:** audit all of `listingsApi.ts`, which is over 100 lines. Keep its exports, because C11 uses the reservation functions.

### 8. Use `is_own` instead of `seller_id`

- **Red, happy:** `shows the seller dialog when is_own is true`. Assert that `useSellerReservations` receives the session user ID.
- **Red, negative:** `shows the buyer dialog when is_own is true but there is no session`.
- **Green:**
  - In `Listing`, remove `seller_id` and `note`, and add `is_own: boolean`. `ListingNear` still extends it.
  - `ListingDetail` shows the seller view when `listing.is_own && session`, and passes `sellerId={session.user.id}`.
  - `SellerListingDialog` takes `sellerId: string`. Rename its first test to `queries reservations by the sellerId prop`.
  - Update fixtures in the `ListingDetail`, `SellerListingDialog`, `listingsApi`, `ReserveButton`, and `ListingSummary` tests.
  - In `browse/`, update the `BuyerTab`, `MapView`, `useListingsNear`, `browseApi`, and `listingVisibility` tests.
- **Refactor:** audit all of `ListingDetail`. Two guards and two views need no factory.
- `npm run typecheck` finds missed consumers. `reservationsApi.ts` still filters on `listing.seller_id` for the owner, so keep it.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Rounding | `anon listings_near returns rounded coordinates` | `an owner update cannot store more than 2 decimals` |
| Public functions | `listing_public marks is_own for the owner only` | `public results hold no seller_id, note, expired row, or empty listing` |
| Table read | `owner and reservation holder can select the listing row` | `anon select on listing is denied` |
| Function paths | `a signed-in user without a reservation can still reserve` | `anon and users cannot run apply_listing_reserve_inventory` |
| Reservation writes | `buyer and seller can cancel through cancel_reservation` | `a direct reservation insert is rejected and stock is unchanged` |
| `listingsApi.test.ts` | `fetchListing calls listing_public and returns the row` | `fetchListing returns null when listing_public returns no row` |
| `ListingDetail.test.tsx` | `shows the seller dialog when is_own is true` | `shows the buyer dialog when is_own is true but there is no session` |
| Catalog query | Every row is `ok = true` | Rows are `ok = false` before the migration |

## Review gate

- `./ci.sh` and the database gate pass, and the CI step is in `ci.yml`.
- The migration runs a second time on the same database without an error.
- Every `security definer` function sets `search_path`. Each one that writes checks its caller or has no execute grant for users.
- No `seller_id` or `note` appears in a public result or in the `Listing` type.
- `./ci.sh` does not lint or type-check `scripts/`. Read the new script files for `any` and untyped values.
- No new analytics, tracker, or remote font (I7).

## Out of scope

- Rounding before the geocoder request, and the map provider: C7.
- Contact text rules in the buyer dialog: C11.
- Deleting expired rows: C2.
- Applying the SQL on the hosted project: C10.

## Verification

```bash
# Run from the repository root.
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
docker exec -i supabase_db_eggs psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20261229100000_public_listing_privacy.sql
docker exec -i supabase_db_eggs psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/checks/public_listing_privacy.sql
./ci.sh
```

Expected: every command exits 0. Both smoke commands report `0 failed`. Every catalog row shows `ok` as `t`.

## Refactor report

_To be filled in by the implementer: what each refactor pass changed, or "no refactor needed" with the reason._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c1-listing-privacy`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
