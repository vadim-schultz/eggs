---
name: Chapter C6 - Report a listing
overview: "A signed-in user can report a listing with a reason, and only the operator can read the reports."
id: C6
depends_on: ["C1", "C3", "C11"]
touches: ["supabase/migrations/20261229140000_listing_reports.sql", "supabase/checks/listing_reports.sql", "scripts/rls-smoke/report.check.ts", "src/features/reports/", "src/features/listings/containers/BuyerListingDialog.tsx", "src/features/listings/containers/BuyerListingDialog.test.tsx", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C6 - Report a listing

**Depends on:** C1, C3, C11 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

A signed-in user can report a listing from the buyer dialog (Digital Services
Act, Art. 16). The operator reads each report in the SQL editor. No app user can
read reports. A user's own reports are in the data export, and each report is deleted after 12 months (O13).

## Read first

- [../00-architecture.md](../00-architecture.md): invariants I1, I5, I6, I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): the per-chapter gate and the C6 row.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D3, D4, D5, D9, O13.
- `scripts/rls-smoke/run.ts` and `support.ts` from C1. Follow their check shape.
- `supabase/migrations/20261229130000_account_data.sql`: the current `export_my_data` from C3.

## Coordination scope

**Add:**

- `supabase/migrations/20261229140000_listing_reports.sql`
- `supabase/checks/listing_reports.sql`
- `scripts/rls-smoke/report.check.ts`
- `src/features/reports/services/reportsApi.ts` and `reportsApi.test.ts`
- `src/features/reports/components/ReportListing/`: `ReportListing.tsx`, `ReportForm.tsx`, `ReportListing.test.tsx`, `index.ts`

**Edit:**

- `src/features/listings/containers/BuyerListingDialog.tsx` and its test
- `src/i18n/strings.de.ts`

**Do not edit:**

- `scripts/rls-smoke.ts`, `scripts/rls-smoke/run.ts`, `support.ts` (C1)
- `ListingDetail.test.tsx`, `ReserveButton/`, `useActiveReservation.ts` (C11)
- `src/features/account/` and the account data migration (C3)

## Work items

1. **Report table.**
   - Red: add `report.check.ts` with the database checks in the table below. Create every listing with `context.admin` (D9). Run the database gate. The checks fail because the table does not exist.
   - Red rule: each denial asserts its error code (`42501`, `23505`, or `23514`). A missing table must not pass a denial check.
   - Green: create `public.listing_report` with these columns.
     - `id uuid` primary key, default `gen_random_uuid()`.
     - `listing_id uuid not null`, with no foreign key.
     - `reporter_id uuid default auth.uid()`, nullable, references `auth.users` `on delete set null`.
     - `reason text not null`, at most 1000 characters, with at least one non-space character.
     - `created_at timestamptz not null default now()`.
     - `listing_snapshot jsonb`, nullable, the copy of the reported content.
     - Unique on `(listing_id, reporter_id)`.
   - Green: enable RLS. Revoke all rights from `anon` and `authenticated`. Grant `insert (listing_id, reason)` to `authenticated`. Grant `select` and `insert` to `service_role`, so that the check file can seed old rows.
   - Green: add one insert policy for `authenticated`. It requires `reporter_id = auth.uid()` and `public.listing_exists_for_report(listing_id)`. Add no select, update, or delete policy.
   - Green: the helper is `security definer`, `stable`, and sets `search_path = public`. It only tests existence. Revoke execute from `public` and `anon`, and grant it to `authenticated`.
   - Why: after C1, a non-owner cannot read `listing`. A subquery in the policy would reject every report.
   - Green: add a `before insert` trigger that sets `listing_snapshot` and overwrites any sent value. Its function is `security definer` with an empty `search_path`. It copies `seller_id`, `location_label`, `note`, `unit`, `egg_count`, `price_per_egg_cents`, `created_at`, `expires_at`, and the `contact_note` of the listing. Revoke execute on it from `public`, `anon`, and `authenticated`.
   - Refactor: audit the whole migration and check file. Name the length limit once in each layer.
2. **Deletion behavior.** Reports are a record and never block a deletion.
   - Red: add the two "report survives" checks. They fail until step 1 is complete. Write them with step 1.
   - Green: the missing foreign key keeps the report after a retention or seller deletion. The snapshot keeps the content, so the check also asserts the copied contact text. `set null` keeps it after the reporter deletes the account, without the user ID.
   - Refactor: share the fixture setup inside `report.check.ts`.
3. **Operator check file.**
   - Red: not applicable. The file holds read-only queries.
   - Green: write `listing_reports.sql` with catalog queries for the table, RLS, policy, grants, constraints, helper, snapshot trigger, purge function, its cron job, and the `reports` key in `export_my_data`. Join them into one `check_name, ok` query.
   - Green: add the review query. Show newest reports first, with the reporter email from `auth.users`. Include `listing_snapshot`. Left join `listing` for the current status. A null listing means deleted. The SQL editor shows only the last result, so tell the reader to run the review query on its own.
   - Refactor: add one comment per query with the expected result.
4. **Report service.**
   - Red: `submits only the listing id and reason` and `maps an insert error to failed`. Also `maps a unique violation to duplicate`.
   - Green: `submitReport` inserts without `.select()`, because no select right exists. It returns `"sent" | "duplicate" | "failed"`.
   - Refactor: map the error code in one named function.
5. **Report action.**
   - Red: the component tests in the table below.
   - Green: `ReportListing` returns nothing without a session. A button opens an inline form in the dialog. Do not nest a second dialog.
   - Green: trim the reason. Reject an empty reason before the request. Set `maxLength` to 1000. Use `useAsyncAction` for busy and error state.
   - Green: "sent" and "duplicate" replace the form with their message. "failed" keeps the form and the typed reason.
   - Green: add the `report.*` German strings: button, label, submit, cancel, sent, duplicate, empty reason, and error.
   - Refactor: keep `ReportListing` (visibility and state) apart from `ReportForm` (input). Map outcomes to string keys with one record, not a branch chain.
6. **Buyer dialog.**
   - Red: the two dialog tests in the table below. Keep the tests that C11 wrote.
   - Green: render `<ReportListing key={listing.id} listingId={listing.id} />` below the contact area. It does not depend on the C11 reservation lookup.
   - Refactor: audit the whole `BuyerListingDialog`. Change no C11 behavior. The negative dialog test is a guard that passes before the change.
7. **Data export.**
   - Red, happy: `export_my_data holds the caller's own reports`.
   - Red, negative: `export_my_data holds no other user's report and no listing snapshot`. Require the `reports` key, so that the test fails before the change.
   - Green: `create or replace function public.export_my_data()` in this migration. Copy the C3 body, signature, `security definer`, `search_path`, guard, and grants. Add the key `reports` with `id`, `listing_id`, `reason`, and `created_at` for `reporter_id = auth.uid()`, or an empty array. Leave out `listing_snapshot`, which holds another user's data.
   - Refactor: keep the other keys unchanged.
8. **Report retention.**
   - Red, happy: `purge deletes a report that is 13 months old`.
   - Red, negative: `purge keeps a report that is 11 months old` (require a successful call first) and `anonymous and signed-in callers cannot run the report purge` (error code `42501`).
   - Green: add `public.purge_old_listing_reports() returns void`, `security definer`, with an empty `search_path`. It deletes rows with `created_at < now() - interval '12 months'`. Revoke execute from `public`, `anon`, and `authenticated`, then grant it to `service_role`. Schedule `purge-listing-reports-daily` at `45 3 * * *`. The job is separate from the C2 job, and `pg_cron` already exists.
   - Refactor: write the period once, in the function.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Database insert | `signed-in user reports a listing and the row is stored` | `report with a blank or too long reason is rejected` |
| Database duplicate | `second user can report the same listing` | `second report by the same user is rejected` |
| Database access | `service role reads the report` | `anonymous report is rejected` and `signed-in user cannot read reports` |
| Database target | `signed-in non-owner passes the listing existence check` | `report for an unknown listing is rejected` |
| Database deletion | `report survives deletion of its listing` | `deleted reporter leaves the report without a user id` |
| Service | `submits only the listing id and reason` | `maps a unique violation to duplicate` and `maps an insert error to failed` |
| Component | `sends the reason and shows the confirmation` | `rejects an empty reason without a request`, `shows an error and keeps the reason when the insert fails` |
| Component state | `tells the user that the listing is already reported` | `shows no report action to a signed-out visitor` |
| Dialog | `offers the report action to a signed-in buyer` | `offers no report action to a signed-out visitor` |
| Export | `export_my_data holds the caller's own reports` | `export_my_data holds no other user's report and no listing snapshot` |
| Retention | `purge deletes a report that is 13 months old` | `purge keeps a report that is 11 months old` |

## Review gate

- No select policy and no select grant exists for `anon` or `authenticated`.
- No foreign key from `listing_report` to `listing` exists.
- The migration applies on a fresh `db reset` and reads no other table in the policy text.
- Each query in `listing_reports.sql` is read-only and runs in the local SQL editor.
- All new UI text is in `strings.de.ts`. No new tracker or remote asset exists.
- The check file creates listings with the service role (D9).
- Each new function revokes the default execute grant (I8).
- The export holds no `listing_snapshot`.

## Out of scope

- The contact email for reports without sign-in, in the imprint (C5).
- Moderation rules, decision notices, and report retention wording (C5, C8).

- An admin screen, email alerts, and rate limits.
- The hosted apply (C10).

## Verification

```bash
# Run from the repository root.
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
docker exec -i supabase_db_eggs psql -U postgres -d postgres < supabase/checks/listing_reports.sql
./ci.sh
```

Expected: the stack starts, and the reset applies all migrations. Both smoke
commands report no failure and exit 0. `./ci.sh` exits 0.

## Refactor report

_Not run yet. The implementer records the changes, or "no refactor needed" with the reason._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c6-report-listing`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
