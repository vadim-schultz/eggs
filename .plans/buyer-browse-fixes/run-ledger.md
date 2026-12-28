# Buyer and seller live location, expiry, and fixed radius - run ledger

Loop started on 2026-12-28. Loop branch `feat/plans-buyer-browse-fixes` cut from `main` at `28657dc`. Batch 1 (C1, C2) is in progress. The read-only live check (D1) is recorded below.

Open-question defaults in effect: O1 is 24 hours after posting (D12). O2 is `v0.2.0` (D11). O3 is open and blocks C5.

## Chapter status

| Chapter | Status | Commit | Local gate | Remote CI | Pull request |
| --- | --- | --- | --- | --- | --- |
| C1 Expiry guard | done. Red `7b077e9`, green `25f1428`, refactor `be573db`, D16 fixture `2c932a2`; loop merge `544487d` | `./ci.sh @ 544487d`, exit 0 (69 files, 273 tests, build). The first gate failed on `useListingsNear.test.ts` before D16 | not run (policy) | none (integrated locally) |
| C2 Fixed 5 km radius | done. Chapter commits `30953a4`, `9d00642`, `d598d25`; loop merge `40e7161` | `./ci.sh @ 40e7161`, exit 0 (68 files, 270 tests, build) | not run (policy) | none (integrated locally) |
| C3 Current place (buyer) | done. Chapter commits `364e147` to `3bbdedc` (refactor); loop merge `b867f53`. Started early, after C2, beside C1 (not in the rollout's batches). Accepted limits: (1) the unmount test in `useCurrentPlace.test.ts` cannot fail, because React 19 drops the update silently; the cleanup stays. (2) The Nominatim fetch has no timeout (data-design DD26, accepted risk). (3) The derive reads Nominatim in the request path (DD27, per D8) | `./ci.sh @ b867f53`, exit 0 (72 files, 289 tests, build) | not run (policy) | none (integrated locally) |
| C4 Current place (seller) | done. Chapter commits `a32f7fc` to `226bcf1` (superseded-lookup fix); deletions `1735609`; loop merge `735c13e`. Deviations: `20a7b4e` removed one `searchPlace` mock line in the C3 file `BuyerTab.test.tsx` (the grep gate needs it gone; no assertion changed). Data-design fix `226bcf1` drops a superseded lookup. Deferred follow-up: share the derive shape of `useSellerGeolocate` and `useCurrentPlace` (two variants, so inline is allowed). Out of scope, predates C4: `create_listing` has no idempotency key | `./ci.sh @ 735c13e`, exit 0 (71 files, 289 tests, build) | not run (policy) | none (integrated locally) |
| C5 Live schema parity | applied and verified by SQL (see the live check log). The group-by check found 9 rows in `listing`, all `expired`, none active and none with zero eggs. The site check is pending. An empty map is the expected result, so it passes for C5. O3 answered: the user has no Supabase terminal, so the steps are SQL for the SQL editor. The first SQL editor session was on the wrong database (0 public functions). Pre-apply check on the correct database (`postgres`, 11 public functions, 3 public tables): all earlier migrations are present, `listings_near(double precision, double precision, integer)` exists once with no expiry predicate, `mark_listing_sold` and `mark_listing_cancelled` exist, `listing_expires_at_bound` exists, `price_per_egg_cents` exists, `price_cents` is absent, the 24-hour default is set, and cron job `expire-listings-daily` runs at `0 3 * * *`. `listing_egg_count_check` exists, as the partial-reserve migration re-creates it. The live database also has `rls_auto_enable`, which is not in the repo's migrations. The apply and verification are next. The client does not call the two RPCs that the migration drops | - | - | not applicable | none |
| C6 Release | pending | - | `./ci.sh` @ - | not verified | - |
| Final gate | pending | - | `./ci.sh` @ - | not verified | - |

## Live check log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-28 | Read-only `POST /rest/v1/rpc/listings_near` on project `tltvkhfpezryawaxdbwa`, centre 51.0, 10.0, radius 600 km, public publishable key from the deployed bundle | 9 rows returned. All 9 had `status` `expired` and a past `expires_at`. Cause: the hosted function predates migration `20261005100000`. |
| 2026-12-28 | SQL editor, database `postgres`: the user ran migration `20261005100000` as one `begin; ... commit;` block, then the verification queries. Results: `visible_rows` 0, `bad_rows` 0, `has_expiry_predicate` true, `mark_listing_sold` and `mark_listing_cancelled` dropped, `listing_expires_at_bound` dropped | Applied. Group-by check: `listing` holds 9 rows, all `expired`, and none is active or has zero eggs. So the function returns no row, and the expired rows are hidden. Residual: the positive path (an active listing is returned) has never run against the live database. It is exercised when the first new listing is posted. Pending: the site check on https://eierbauer.cc/ |
