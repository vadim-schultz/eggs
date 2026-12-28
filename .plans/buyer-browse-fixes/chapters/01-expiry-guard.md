---
name: Chapter C1 - Expiry guard
overview: "Buyer listing lookups drop expired, sold-out, and non-active rows before they reach the map."
id: C1
depends_on: []
touches: ["src/features/browse/services/", "src/features/browse/hooks/useListingsNear.test.ts"]
execution: chapter-implementer
isProject: false
---

# C1 - Expiry guard

**Depends on:** none · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

After this chapter, `fetchListingsNear` returns only rows that are active, have at least one egg, and have an `expires_at` in the future. This holds even when the hosted RPC still returns stale rows.

## Read first

- [../00-architecture.md](../00-architecture.md): invariant I1 and decision D2 in [../gaps-and-decisions.md](../gaps-and-decisions.md).
- [../01-rollout.md](../01-rollout.md): the per-chapter gate.
- The architecture wins if this chapter and the architecture disagree.

## Coordination scope

**Add:**

- `src/features/browse/services/listingVisibility.ts`: the pure predicate `isVisibleListing(listing: ListingNear, now: Date): boolean`.
- `src/features/browse/services/listingVisibility.test.ts`.

**Edit:**

- `src/features/browse/services/browseApi.ts`: filter the RPC rows with `isVisibleListing`.
- `src/features/browse/services/browseApi.test.ts`: add the integration negative test.
- `src/features/browse/hooks/useListingsNear.test.ts`: change the happy-path fixture to a visible `ListingNear` row. The assertion does not change (D16).

**Do not edit:**

- `supabase/`. The database predicate is C5's concern, and this chapter adds no migration.
- `src/features/listings/services/listingsApi.ts`. `fetchListing` already filters expired rows.
- Anything under `src/features/browse/containers/` or `src/features/browse/components/`. Those belong to C2 and C3.

## Work items

1. **Red, happy path.** In `listingVisibility.test.ts`, add `accepts an active listing with eggs that expires later`. Pass a row with `status: "active"`, `egg_count: 6`, and `expires_at` one hour after the fixed `now`. Assert `isVisibleListing(row, now)` is `true`. The module does not exist yet, so the test fails with a missing-module error.
2. **Red, negative path.** In the same file, add `rejects expired, sold-out, and non-active listings`. Use three rows: `expires_at` one minute before `now`; `egg_count: 0`; `status: "reserved"`. Assert each returns `false`. The module is missing, so the test fails.
3. **Red, integration negative.** In `browseApi.test.ts`, add `drops rows the RPC returns after they expired`. Mock `supabase.rpc` to return one valid row and one expired row. Assert the result is exactly the valid row. This test fails because `browseApi` does not filter yet.
4. Run `npx vitest run src/features/browse/services`. Confirm all three tests fail for the right reason: a missing module in steps 1 and 2, and a wrong result in step 3.
5. **Green.** Implement `isVisibleListing` as a single boolean expression over `status`, `egg_count`, and `Date.parse(expires_at)`. Then change `fetchListingsNear` to `data.filter((row) => isVisibleListing(row, new Date()))` before the cast. Keep the function body to one `if` guard at most. Re-run the narrow suite until it passes.
6. **Refactor.** See the refactor gate below.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Predicate | `accepts an active listing with eggs that expires later` | `rejects expired, sold-out, and non-active listings` |
| Service | `keeps listings that pass the predicate` (already covered by the existing browseApi happy-path test) | `drops rows the RPC returns after they expired` |

## Review gate

- `listingVisibility.ts` stays under about 20 lines and has a single concern: deciding visibility.
- `browseApi.ts` has one level of nesting and no new branches beyond the filter.
- No `if` chain in `isVisibleListing`. The predicate is one expression.
- The diff touches only the four paths in `touches`.
- `./ci.sh` passes.

## Out of scope

- Database predicate and the hosted deploy: C5.
- Removing the expired-listing error message in `ListingDetail`: it stays as the fallback for a stale link.
- Egg totals (D13): none of this chapter's code changes a count.

## Verification

```bash
# Run from the repository root.
npx vitest run src/features/browse/services
./ci.sh
```

Expected: the browse service tests pass, and `./ci.sh` exits 0.

## Refactor report

- `listingVisibility.ts` (10 lines), `isVisibleListing`: one boolean expression, nesting depth 0, no `if` arms, no boolean parameters. No refactor needed.
- `browseApi.ts`, `fetchListingsNear` (about 19 lines with its signature): nesting depth 1 (the pre-existing error guard). Smell: `new Date()` evaluated per row inside the filter. Applied Extract Variable, so the clock is read once per fetch (`be573db`). The cast from the untyped Supabase client is pre-existing and was left as it is.
- Gate: `./ci.sh @ 544487d`, exit 0.

## Git workflow

- Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/buyer-expiry-guard`.
- Commit the red tests first, then the green change.
- Run the local gate `./ci.sh` on the chapter branch.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief of staff merges the chapter branch into the loop branch locally, with `git merge --no-ff`.

Commit message for the green change:

```text
fix(browse): drop expired and sold-out listings on the client

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```
