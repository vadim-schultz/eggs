# Public release of eierbauer.cc - rollout

C1 runs first. Four independent chapters follow it. The other chapters run in
dependency order, and the release runs last.

**Architecture:** [00-architecture.md](00-architecture.md) · **Decisions:** [gaps-and-decisions.md](gaps-and-decisions.md) · **Chapters:** [chapters/](chapters/README.md) · **Ledger:** [run-ledger.md](run-ledger.md)

**Release branch:** `main` · **Loop branch:** `feat/plans-public-release` · **Host:** GitHub (`gh`) · **Local gate:** `./ci.sh`

## Scheduling matrix

| ID | Chapter | Depends on | Batch | Touches | Execution owner | Gate | Status |
| --- | --- | --- | ---: | --- | --- | --- | --- |
| C1 | [Protect public listing data](chapters/01-public-listing-data.md) | none | 1 | `supabase/migrations/20261229100000_public_listing_privacy.sql`, `supabase/checks/public_listing_privacy.sql`, `scripts/rls-smoke.ts`, `scripts/rls-smoke/support.ts`, `scripts/rls-smoke/run.ts`, `scripts/rls-smoke/public-read.check.ts`, `scripts/rls-smoke/write-paths.check.ts`, `.github/workflows/ci.yml`, `src/features/listings/`, `src/features/browse/` | chapter-implementer | `./ci.sh` and database gate | pending |
| C2 | [Data retention](chapters/02-data-retention.md) | C1 | 2 | `supabase/migrations/20261229110000_retention.sql`, `supabase/checks/retention.sql`, `scripts/rls-smoke/retention.check.ts` | chapter-implementer | `./ci.sh` and database gate | pending |
| C4 | [Seller declaration](chapters/04-seller-declaration.md) | C1 | 2 | `supabase/migrations/20261229120000_seller_declaration.sql`, `supabase/checks/seller_declaration.sql`, `supabase/seed.sql`, `scripts/rls-smoke.ts`, `scripts/rls-smoke/declaration.check.ts`, `src/features/listings/containers/PostListing.tsx`, `src/features/listings/containers/PostListing.test.tsx`, `src/features/listings/components/PostListing/`, `src/features/listings/utils/postListingMappers.ts`, `src/features/listings/utils/postListingMappers.test.ts`, `src/features/listings/utils/validateListingInput.ts`, `src/features/listings/utils/validateListingInput.test.ts`, `src/features/listings/types/listingInput.ts`, `src/features/listings/services/listingsApi.ts`, `src/features/listings/services/listingsApi.test.ts`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` and database gate | pending |
| C7 | [Map and place-name provider](chapters/07-map-and-geocoder.md) | C1 | 2 | `src/features/browse/components/MapView/MapView.tsx`, `src/features/browse/components/MapView/MapView.test.tsx`, `src/features/location/services/`, `src/lib/env.ts`, `src/lib/env.test.ts`, `.env.example`, `.env.test` | chapter-implementer | `./ci.sh` | pending |
| C11 | [Contact text only after a reservation](chapters/11-contact-after-reservation.md) | C1 | 2 | `src/features/listings/containers/BuyerListingDialog.tsx`, `src/features/listings/containers/BuyerListingDialog.test.tsx`, `src/features/listings/containers/ListingDetail.test.tsx`, `src/features/listings/components/ReserveButton/`, `src/features/listings/hooks/useActiveReservation.ts`, `src/features/listings/hooks/useActiveReservation.test.ts`, `scripts/rls-smoke/contact.check.ts` | chapter-implementer | `./ci.sh` and database gate | pending |
| C3 | [Delete and export my data](chapters/03-account-data.md) | C1 | 3 | `supabase/migrations/20261229130000_account_data.sql`, `supabase/checks/account_data.sql`, `scripts/rls-smoke/account.check.ts`, `src/features/account/`, `src/features/shell/context/appDialog.tsx`, `src/features/shell/components/AppShell/`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` and database gate | pending |
| C6 | [Report a listing](chapters/06-report-listing.md) | C1, C3, C11 | 4 | `supabase/migrations/20261229140000_listing_reports.sql`, `supabase/checks/listing_reports.sql`, `scripts/rls-smoke/report.check.ts`, `src/features/reports/`, `src/features/listings/containers/BuyerListingDialog.tsx`, `src/features/listings/containers/BuyerListingDialog.test.tsx`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` and database gate | pending |
| C5 | [Legal pages and links](chapters/05-legal-pages.md) | C3, C4, C7, C11 | 5 | `src/features/legal/`, `src/app/App.tsx`, `src/app/App.test.tsx`, `src/features/shell/components/AppShell/`, `src/features/auth/components/`, `src/features/listings/components/ReserveButton/`, `src/features/listings/components/PostListing/`, `wrangler.jsonc`, `src/i18n/strings.de.ts` | chapter-implementer | `./ci.sh` | pending |
| C8 | [Compliance documents](chapters/08-compliance-documents.md) | C2, C3, C4, C6, C7 | 6 | `docs/legal/`, `docs/operations/deploy.md`, `.plans/README.md` | chapter-implementer | `./ci.sh` | pending |
| C9 | [Hosted preparation](chapters/09-hosted-setup.md) | C5, C8 | 7 | `docs/legal/processors.md`, `docs/legal/processing-record.md` | chief-of-staff with the owner | recorded checks | pending |
| C10 | [Release](chapters/10-release.md) | C9 | 8 | none | chief-of-staff with the owner | final gate | pending |

Each batch holds chapters whose `Touches` paths do not overlap. Batch 2 was
checked path by path. C2 touches only new files. C4 touches the post form. C7
touches the map and location services. C11 touches the buyer dialog and the
reserve button.

## Parallel batches

- Batch 1: C1. It changes the listing types that later chapters read.
- Batch 2: C2, C4, C7, C11. Their paths do not overlap.
- Batch 3: C3. It shares `strings.de.ts` with C4.
- Batch 4: C6. It shares `BuyerListingDialog.tsx` with C11 and `strings.de.ts`
  with C3.
- Batch 5: C5. It shares the shell, reserve button, post form, and strings.
- Batch 6: C8. It describes the finished behavior.
- Batch 7: C9. Batch 8: C10.

C9 and C10 are run by the chief of staff with the owner. They create no chapter
branch.

## Integration order

1. C1 - Protect public listing data
2. C2 - Data retention
3. C11 - Contact text only after a reservation
4. C4 - Seller declaration
5. C7 - Map and place-name provider
6. C3 - Delete and export my data
7. C6 - Report a listing
8. C5 - Legal pages and links
9. C8 - Compliance documents
10. C9 - Hosted preparation
11. C10 - Release

## Critical path

C1 -> C11 -> C6 -> C8 -> C9 -> C10

C2 waits for question O4. C5 waits for O1, O3, and the legal texts. C7 waits for
O8. A blocked chapter stops only its dependents.

## Per-chapter gate

A chapter passes the gate when all of the following are true:

1. Red tests are committed, and they fail for the right reason. A missing
   module or missing behavior counts. A typo or a setup error does not.
2. The verification commands of the chapter pass on the chapter branch. Database
   chapters also pass the database gate in decision D5.
3. `./ci.sh` passes on the chapter branch, with the loop branch merged in.
4. The refactor report is filled in.
5. The chief of staff merges the chapter branch into the loop branch with
   `--no-ff`, and `./ci.sh` passes on the loop branch.

Chapters do not push and get no remote CI. The release chapter, C10, runs remote
CI once, on the pull request into `main`.

## Final gate

The loop branch is ready for the release pull request when all of these hold:

- Every chapter from C1 to C9 and C11 is `done` in the run ledger.
- `./ci.sh` and the database gate pass on the loop branch head.
- A lawyer approved the legal texts.
- Question O4 has a written answer.
- The Cloudflare build variables of C7 are set.

The release chapter, C10, runs this gate once. The chief of staff executes it
and no implementer does. It runs the local gate on the loop branch head, opens
one pull request from the loop branch into `main`, watches the remote checks,
applies the database changes, and tags the release only after the live checks
pass.
