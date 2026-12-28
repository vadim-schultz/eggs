---
name: Chapter C11 - Contact text only after a reservation
overview: "The buyer dialog shows the contact text only to a signed-in buyer who holds an active reservation, and offers cancel instead of the carton picker."
id: C11
depends_on: ["C1"]
touches: [src/features/listings/containers/BuyerListingDialog.tsx, src/features/listings/containers/BuyerListingDialog.test.tsx, src/features/listings/containers/ListingDetail.test.tsx, src/features/listings/components/ReserveButton/, src/features/listings/hooks/useActiveReservation.ts, src/features/listings/hooks/useActiveReservation.test.ts, scripts/rls-smoke/contact.check.ts]
execution: chapter-implementer
isProject: false
---

# C11 - Contact text only after a reservation

**Depends on:** C1 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

A buyer sees the contact text only when signed in and holding an active reservation (invariant I3, decision D1). A buyer with a reservation sees a cancel button and no carton picker.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants and Decided. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): the C11 row and the per-chapter gate.
- [../legal-checklist.md](../legal-checklist.md): F11 and "The contact text report".
- The C1 changes to the listing type (no `seller_id`, new `is_own`), `ListingDetail.tsx`, `scripts/rls-smoke/support.ts`, and `scripts/rls-smoke/run.ts`.

## Coordination scope

**Add:**

- `scripts/rls-smoke/contact.check.ts`
- State components in `src/features/listings/components/ReserveButton/`: `SignInToReserve.tsx`, `CancelReservation.tsx`, `ReserveCartonForm.tsx`, `ReservedButton.tsx`

**Edit:**

- `BuyerListingDialog.tsx`, `BuyerListingDialog.test.tsx`, and `ListingDetail.test.tsx` in `src/features/listings/containers/`
- `ReserveButton.tsx` and `ReserveButton.test.tsx` in `src/features/listings/components/ReserveButton/`
- `useActiveReservation.ts` and `useActiveReservation.test.ts` in `src/features/listings/hooks/`

**Do not edit:**

- `src/features/listings/services/listingsApi.ts`. `fetchActiveReservation` needs no change.
- `ContactReveal.tsx`, `SellerListingDialog.tsx`, `ListingDetail.tsx`, and `src/lib/async/useSupabaseQuery.ts`.
- `scripts/rls-smoke/support.ts` and `scripts/rls-smoke/run.ts` (C1).
- `src/i18n/strings.de.ts`. This chapter adds no string.

## Work items

One active reservation exists per listing (index `reservation_listing_id_active_key`), so `maybeSingle` is safe. The policy `reservation_select_participant` also lets a seller read the row of a buyer. It does not let a buyer read the row of another buyer. `ListingDetail` sends the seller to the seller view. Therefore the dialog does not compare `buyer_id`. Confirm that C1 did not widen this policy.

Declare new props and return fields as types in each red commit, so that `npm run typecheck` accepts the tests.

### Step 1 - The hook exposes refetch

- **Red, happy:** `reloads the reservation on refetch`. The second result replaces the first.
- **Red, negative:** `does not fetch on refetch while disabled`. The reservation stays `null`.
- **Green:** `useActiveReservation` returns `refetch` from `useSupabaseQuery` in both branches. It does not return it today.
- **Refactor:** audit the whole hook module. The `enabled` flag appears in two places. Remove one only if the two existing tests stay green.

### Step 2 - The dialog owns the lookup

- **Red, happy:** `shows cancel and no picker for a holder on a listing with eggs left` (dialog test).
- **Red, negative:** `shows no picker and no cancel while the lookup loads` (`ReserveButton` test).
- **Green:** `BuyerListingDialog` calls `useActiveReservation(listing.id, Boolean(session))`. `ReserveButton` receives `reservation` and `reservationLoading` and does no lookup. A reservation selects cancel, also on an active listing. `onChange` calls the reservation `refetch` and then the `onChange` of the parent.
- Show nothing only while the lookup loads and has no reservation. Keep the egg burst state and overlay in `ReserveButton`, outside that gate. Do not unmount `ReserveButton` from the dialog, or the burst gets lost.
- **Change on purpose, `ReserveButton.test.tsx`:**
  - `shows a Cancel action for the buyer's own active reservation` passes the reservation as a prop.
  - `shows a disabled "Reserved" state when the listing status is reserved` passes `reservation={null}`.
  - The `renderButton` helper passes both new props. Remove the `from().select().eq()` mock chain.
- **Change on purpose, `BuyerListingDialog.test.tsx`:** remove the `ReserveButton` mock. Mock `useSession`, `signInWithGoogle`, and all four `listingsApi` functions that the dialog tree calls.
- **Refactor:** `ReserveButton` has more than two render states. Give each state its own component: nothing, sign in, cancel, carton picker, reserved. `ReserveButton` only selects the state with guard clauses. Each mutating component owns its `useAsyncAction`. Move `useCartonSelection` into `ReserveCartonForm`.

### Step 3 - The dialog gates the contact text

- **Red, happy:** `shows the contact text to a holder and removes it after cancel`. The contact mock always returns a row. The reservation mock returns a row, then `null`.
- **Red, negative:** `shows no contact text and sends no contact request` for two cases: signed out, and signed in without a reservation. The contact mock returns a row, so the dialog cannot rely on the database.
- **Green:** render `ContactReveal` only when a reservation exists.
- **Change on purpose, `BuyerListingDialog.test.tsx`:**
  - `shows no contact hint before reserving` waits for a contact request. The negative test replaces it.
  - `shows the contact note after a reserve without a status change` expects a request before the reserve. Rewrite it: the reservation mock returns `null`, then a row. The note appears after the reserve, with one contact request.
- **Change on purpose, `ListingDetail.test.tsx`:** mock `useActiveReservation`. `non-owner gets the buyer dialog with ReserveButton and contact reveal` then sets a reservation. Add `non-owner without a reservation gets no contact reveal`. The seller tests do not change.
- **Refactor:** remove the `changes` counter, its `key`, and its comment. `ContactReveal` now mounts when the reservation appears and unmounts when it goes. Audit the whole dialog.

### Step 4 - Database regression guard

- **Happy:** a buyer with an active reservation reads one contact row.
- **Negative:** after `cancel_reservation`, the same buyer reads zero rows.
- The policy already does this. This guard passes on its first run, so it has no red phase.
- Use the helpers from `support.ts`. Insert the listing and its contact row with the service role. Do not call `create_listing`, because C4 works on that path in the same batch. Reserve and cancel through the RPCs with the buyer client.
- **Refactor:** keep one helper for the contact row count of a client.

Fetch behavior to keep in mind: `fetchListing` returns only active listings that have eggs. After a full reserve, the parent refetch shows "not found". This chapter does not change that, and no test may expect contact text in the dialog for that case. The reservation list on the map page still shows the contact text to that buyer.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Hook | `reloads the reservation on refetch` | `does not fetch on refetch while disabled` |
| Lookup and button | `shows cancel and no picker for a holder on a listing with eggs left` | `shows no picker and no cancel while the lookup loads` |
| Contact gate | `shows the contact text to a holder and removes it after cancel` | `shows no contact text and sends no contact request` |
| Database | Active buyer reads the contact row | Cancelled buyer reads no contact row |

## Review gate

- `git diff --name-only feat/plans-public-release...HEAD` lists only paths in `touches`.
- No path through the buyer dialog renders `ContactReveal` without a reservation.
- The egg burst test passes, and the burst state survives the change from picker to cancel.
- The seller view is unchanged.
- No new string, analytics, tracker, or remote font (I6, I7).

## Out of scope

- The report button in the buyer dialog (C6).
- Legal links near the reserve button (C5).
- More than one active reservation per listing (question O10).
- The hosted contact policy check (C9).

## Verification

```bash
# Run from the repository root.
npx vitest run src/features/listings
./ci.sh
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
```

Expected: every command exits 0. Both smoke scripts report no `not ok` line, and the runner includes `contact.check.ts`.

## Refactor report

_Pending. The implementer records what the refactor pass changed, or "no refactor needed" with the reason._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c11-contact-gate`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
