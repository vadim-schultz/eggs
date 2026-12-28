# Buyer and seller live location, expiry, and fixed radius - run ledger

Nothing has run. The read-only live check (D1) is recorded below.

## Chapter status

| Chapter | Status | Commit | Local gate | Remote CI | Pull request |
| --- | --- | --- | --- | --- | --- |
| C1 Expiry guard | pending | - | - | not run (policy) | none (integrated locally) |
| C2 Fixed 5 km radius | pending | - | - | not run (policy) | none (integrated locally) |
| C3 Current place (buyer) | pending | - | - | not run (policy) | none (integrated locally) |
| C4 Current place (seller) | pending | - | - | not run (policy) | none (integrated locally) |
| C5 Live schema parity | blocked (O3: the user runs `supabase db push`) | - | - | not applicable | none |
| C6 Release | pending | - | `./ci.sh` @ - | not verified | - |
| Final gate | pending | - | `./ci.sh` @ - | not verified | - |

## Live check log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-28 | Read-only `POST /rest/v1/rpc/listings_near` on project `tltvkhfpezryawaxdbwa`, centre 51.0, 10.0, radius 600 km, public publishable key from the deployed bundle | 9 rows returned. All 9 had `status` `expired` and a past `expires_at`. Cause: the hosted function predates migration `20261005100000`. |
