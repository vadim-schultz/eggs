# Buyer and seller live location, expiry, and fixed radius - rollout

Six chapters in four batches. C1 and C2 run in parallel. C3 waits for C2 because both change `BuyerTab` and `BuyerSearchRows`. C4 waits for C3 because it reuses `CurrentPlace`. C5 is the live database step, which the user must run (O3). C6 is the release.

**Architecture:** [00-architecture.md](00-architecture.md) · **Decisions:** [gaps-and-decisions.md](gaps-and-decisions.md) · **Chapters:** [chapters/](chapters/) · **Ledger:** [run-ledger.md](run-ledger.md)

**Release branch:** `main` · **Loop branch:** `feat/plans-buyer-browse-fixes` · **Host:** GitHub (`gh`) · **Local gate:** `./ci.sh` (D9)

---

## Scheduling matrix

| ID | Chapter | Depends on | Batch | Touches | Execution owner | Gate | Status |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| C1 | [Expiry guard](chapters/01-expiry-guard.md) | none | 1 | `src/features/browse/services/`, `src/features/browse/hooks/useListingsNear.test.ts` (D16) | chapter-implementer | `./ci.sh` | in progress |
| C2 | [Fixed 5 km radius](chapters/02-fixed-radius.md) | none | 1 | `src/features/browse/components/BuyerTab/`, `src/features/browse/containers/BuyerTab*`, `src/lib/geo/constants.ts`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` | pending |
| C3 | [Current place (buyer)](chapters/03-current-place.md) | C2 | 2 | `src/features/location/`, `src/features/browse/components/BuyerTab/BuyerSearchRows.tsx`, `src/features/browse/containers/BuyerTab*`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` | pending |
| C4 | [Current place (seller)](chapters/04-seller-current-place.md) | C3 | 3 | `src/features/listings/` (post form, container, hook, mappers, validation), `src/features/location/services/geocodeApi*`, `src/features/location/components/LocationPicker/`, `src/features/location/components/PlaceCombobox/`, `src/features/location/hooks/useSearchCandidates.ts`, `src/features/location/types/place.ts`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` | pending |
| C5 | [Live schema parity](chapters/05-live-schema-parity.md) | none | 0 | none in the repository; the hosted Supabase project | chief-of-staff, with the user running `db push` | read-only RPC check before and after | blocked (O3) |
| C6 | [Release](chapters/06-release.md) | C1, C2, C3, C4, C5 | final | none | chief-of-staff | final gate | pending |

Each batch holds chapters whose `Touches` paths do not overlap.

## Parallel batches

- Batch 0 (chief of staff): C5. Its read-only check already ran (D1). The push waits for the user (O3).
- Batch 1: C1 and C2. C1 touches only `src/features/browse/services/`. C2 touches `BuyerTab/`, `containers/BuyerTab*`, `lib/geo/constants.ts`, and `strings.de.ts`. The sets are disjoint.
- Batch 2: C3. It shares `BuyerSearchRows.tsx`, `BuyerTab.tsx`, `BuyerTab.test.tsx`, and `strings.de.ts` with C2.
- Batch 3: C4. It reuses `CurrentPlace` and the strings from C3, and it edits `geocodeApi.ts` after C3 adds to it.

## Integration order

1. C1 - Expiry guard
2. C2 - Fixed 5 km radius
3. C3 - Current place (buyer)
4. C4 - Current place (seller)
5. C5 - Live schema parity (after the user runs the push)
6. C6 - Release

## Critical path

C2 -> C3 -> C4 -> C6

C1 and C5 are off the critical path. C5 must finish before C6 starts.

## Per-chapter gate

A chapter passes the gate when all of the following are true:

1. Red tests are committed, and they fail for the right reason. A missing module or missing behaviour counts. A typo or a setup error does not.
2. The chapter's verification commands pass on the chapter branch.
3. The local gate `./ci.sh` passes on the chapter branch, with the loop branch merged in.
4. The refactor report is filled in. It covers the containing method, component, or module, and records the arm count for any decision with more than two arms.
5. The chief of staff merges the chapter branch into the loop branch with `git merge --no-ff`, and `./ci.sh` passes on the loop branch.

Chapters do not push and get no remote CI. Remote CI runs once, on the release pull request.

## Final gate

Before the release pull request opens, all of these must be true on the loop branch head:

- C1 to C4 show `done` in the run ledger, with their local gate recorded.
- `./ci.sh` exits 0 on the loop branch head.
- C5 shows `done`: the read-only RPC check returns no expired or non-active rows, and the user confirmed the push.
- O2 is answered, or its default is recorded in the run ledger.

The release chapter, C6, runs this gate once. The chief of staff executes it, and no implementer does. It pushes the loop branch, opens one pull request from `feat/plans-buyer-browse-fixes` into `main`, watches the remote checks, merges, and tags the release.

## Before the loop starts

The plan documents must be on `main` before the loop starts. This folder goes to `main` through the docs pull request from `docs/plans-buyer-browse-fixes`, approved by the user. The loop branch is cut from `main` after that merge.
