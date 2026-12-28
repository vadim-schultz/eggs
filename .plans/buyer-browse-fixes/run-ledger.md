# Buyer and seller live location, expiry, and fixed radius - run ledger

Loop started on 2026-12-28. Loop branch `feat/plans-buyer-browse-fixes` cut from `main` at `28657dc`. Batch 1 (C1, C2) is in progress. The read-only live check (D1) is recorded below.

Open-question defaults in effect: O1 is 24 hours after posting (D12). O2 is `v0.2.0` (D11). O3 is open and blocks C5.

## Chapter status

| Chapter | Status | Commit | Local gate | Remote CI | Pull request |
| --- | --- | --- | --- | --- | --- |
| C1 Expiry guard | done. Red `7b077e9`, green `25f1428`, refactor `be573db`, D16 fixture `2c932a2`; loop merge `544487d` | `./ci.sh @ 544487d`, exit 0 (69 files, 273 tests, build). The first gate failed on `useListingsNear.test.ts` before D16 | not run (policy) | none (integrated locally) |
| C2 Fixed 5 km radius | done. Chapter commits `30953a4`, `9d00642`, `d598d25`; loop merge `40e7161` | `./ci.sh @ 40e7161`, exit 0 (68 files, 270 tests, build) | not run (policy) | none (integrated locally) |
| C3 Current place (buyer) | in progress, refactor pending. Chapter tip `456c59e`; the review asked for the `PlaceName` arms to be dispatched per variant in `CurrentPlace.tsx`. Started early, after C2, beside C1 (not in the rollout's batches). Accepted limits: (1) the unmount test in `useCurrentPlace.test.ts` cannot fail, because React 19 drops the update silently; the cleanup stays. (2) The Nominatim fetch has no timeout (data-design DD26, accepted risk). (3) The derive reads Nominatim in the request path (DD27, per D8) | pending | not run (policy) | none (integrated locally) |
| C4 Current place (seller) | pending (after C3) | - | - | not run (policy) | none (integrated locally) |
| C5 Live schema parity | blocked (O3: the user runs `supabase db push`) | - | - | not applicable | none |
| C6 Release | pending | - | `./ci.sh` @ - | not verified | - |
| Final gate | pending | - | `./ci.sh` @ - | not verified | - |

## Live check log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-28 | Read-only `POST /rest/v1/rpc/listings_near` on project `tltvkhfpezryawaxdbwa`, centre 51.0, 10.0, radius 600 km, public publishable key from the deployed bundle | 9 rows returned. All 9 had `status` `expired` and a past `expires_at`. Cause: the hosted function predates migration `20261005100000`. |
