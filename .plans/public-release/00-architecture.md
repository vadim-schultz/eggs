# Public release of eierbauer.cc - architecture

This work package makes https://eierbauer.cc ready as a free service for the
public in Germany.

## Purpose

The site is already online. It has no imprint, privacy notice, or terms. It also
exposes more data than the map needs. This work package closes both gaps.

The legal requirements and the findings are in
[legal-checklist.md](legal-checklist.md). This work package is not legal advice.
A lawyer must review the result before the release.

Out of scope:

- Payments, ads, donations, and commission.
- In-app messaging and photos.
- The limit of one active reservation per listing. See
  [gaps-and-decisions.md](gaps-and-decisions.md), question O10.

## Invariants

| ID | Invariant |
| --- | --- |
| I1 | A signed-out caller cannot read the `listing` table. Public functions return no seller ID, no note, and no expired row. Enforced by `scripts/rls-smoke/public-read.check.ts` (C1). |
| I2 | A stored listing position has at most 2 decimals. Enforced by a database trigger and the C1 smoke check. |
| I3 | A buyer sees contact text only when signed in and holding an active reservation. Enforced by the database policy and by the dialog (C11). |
| I4 | Legal pages contain no placeholder. Enforced by the C5 content test. |
| I5 | The hosted database changes only through SQL in the SQL editor. Each migration chapter delivers the apply SQL (the migration file) and a check file in `supabase/checks/`. |
| I6 | German UI text lives in `src/i18n/strings.de.ts`. Legal page text lives in `src/features/legal/content/`. |
| I7 | No new analytics, trackers, or remote fonts. Checked in each review gate. |
| I8 | Stock and reservations change only through the database functions. No caller can run an internal function, and each new function revokes the default execute grant. Enforced by `scripts/rls-smoke/write-paths.check.ts` (C1) and each review gate. |

## Decided

The full table is in [gaps-and-decisions.md](gaps-and-decisions.md).

- **Contact rule (owner, 2026-12-28).** Contact text is visible only after
  sign-in and a reservation.
- **One active reservation per listing.** The unique index
  `reservation_listing_id_active_key` stays.
- **Data minimization.** The exact position is never stored after C1. The
  seller writes a pickup address in the contact field.
- **Database checks.** C1 adds a runner, `scripts/rls-smoke/run.ts`, that runs
  every `*.check.ts` file in its folder. Later chapters add files and do not
  edit a shared list.
- **Order at release.** The merge to `main` deploys the frontend. The migration
  SQL runs immediately after the deploy. See [the release
  chapter](chapters/10-release.md).

## Open

Every open question, with its default, is in
[gaps-and-decisions.md](gaps-and-decisions.md). O4 (platform tax reporting)
blocks the release.
