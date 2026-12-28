---
name: Chapter C2 - Data retention
overview: "A daily database job deletes listings, with their reservations and contact text, 30 days after expiry."
id: C2
depends_on: ["C1"]
touches: ["supabase/migrations/20261229110000_retention.sql", "supabase/checks/retention.sql", "scripts/rls-smoke/retention.check.ts"]
execution: chapter-implementer
isProject: false
---

# C2 - Data retention

**Depends on:** C1 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The database deletes each listing that expired more than 30 days ago, with its reservations and contact text. Only the daily job and `service_role` can run the deletion.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I5 and I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Per-chapter gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D3, D5, D9, O4, O7, O12.
- `supabase/migrations/20260929110000_expiry.sql`: the `expire_listings()` function and its `pg_cron` job.
- `scripts/rls-smoke/support.ts` and `scripts/rls-smoke/run.ts`: C1 creates them.

## Coordination scope

**Add:**

- `supabase/migrations/20261229110000_retention.sql`
- `supabase/checks/retention.sql`
- `scripts/rls-smoke/retention.check.ts`

**Edit:**

- None.

**Do not edit:**

- `scripts/rls-smoke.ts` (C1, C4).
- `scripts/rls-smoke/support.ts`, `scripts/rls-smoke/run.ts`, and `.github/workflows/ci.yml` (C1).
- Every existing migration.

## Work items

**Blocked by question O4.** Do not start until O4 (PStTG) has a written answer. The default of 30 days (O7) applies only after that answer. If the answer requires a longer period, use that period in place of 30 days. If it requires records that a deletion destroys, stop and report to the chief of staff.

1. **Deletion.**
   - **Red, happy:** `deletes a listing that expired 31 days ago with its reservations and contact`. Give the listing the status `reserved`, one reservation, and one contact row. Call the function as `service_role`. All three rows are gone. Create the listings with `context.admin` and `newListing` from `support.ts`, that is, with the service role (D9). The C4 declaration rule does not apply there.
   - **Red, negative:** `keeps a listing that expired 29 days ago and an active listing`. Require a successful call first. Then both listings and their child rows remain.
   - **Green:** add `public.purge_expired_listings()`. It is `language sql`, `security definer`, and returns `void`. Set an empty `search_path` and qualify each name. Delete from `public.listing` where `expires_at < now() - interval '30 days'`. Do not filter on `status`, because a reserved listing keeps its status after expiry. The foreign keys of `reservation` and `listing_contact` already have `on delete cascade`.
   - **Refactor:** write the period once, in the function. Keep one seed helper in the check file for both tests.
2. **Permissions.**
   - **Red, happy:** `service_role can run the purge`.
   - **Red, negative:** `anonymous and signed-in callers cannot run the purge`. Assert error code `42501` for both callers. Any other error does not count, because a missing function also returns an error.
   - **Green:** revoke execute from `public`, `anon`, and `authenticated`. Then grant execute to `service_role`. PostgreSQL grants execute on a new function to `PUBLIC`. Supabase also grants it to the API roles by default. A revoke from `anon` and `authenticated` alone leaves the function open.
   - **Refactor:** share one assertion for the two denied callers.
3. **Schedule and catalog check.**
   - **Red, happy:** `supabase/checks/retention.sql` reports `ok = true` in every row after the migration.
   - **Red, negative:** before the migration, the function and job rows report `ok = false`, and the query raises no error.
   - **Green:** schedule `purge-expired-listings-daily` at `30 3 * * *`, after the expiry job. The job runs `select public.purge_expired_listings()`. Use `create or replace function`, so that a second paste of the migration succeeds. Do not create the `pg_cron` extension again, because the expiry migration creates it.
   - **Green:** write the check file as one `select` statement, so that the SQL editor shows one result table. It reads catalog tables only and changes nothing. Use `to_regprocedure`, so that a missing function does not raise an error.
   - **Green:** return one `ok` row for each item: function with `security definer`, period of 30 days, no execute for `anon`, no execute for `authenticated`, execute for `service_role`, active job with the expected schedule and command, cascade on `reservation`, cascade on `listing_contact`.
   - **Refactor:** compare with `expire_listings()`. Keep the two functions and jobs separate, because they have one concern each.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Deletion | `deletes a listing that expired 31 days ago with its reservations and contact` | `keeps a listing that expired 29 days ago and an active listing` |
| Permissions | `service_role can run the purge` | `anonymous and signed-in callers cannot run the purge` |
| Catalog check | Every row reports `ok = true` after the migration | Function and job rows report `ok = false` before the migration |

## Review gate

- The written O4 answer exists, and the period in the migration agrees with it.
- The migration revokes execute from `public`, `anon`, and `authenticated`.
- The check file contains no statement that writes or calls the purge function.
- The migration adds no analytics, tracker, or remote font (I7).
- The red commit shows failures because the function is missing.

## Out of scope

- Public read rules and position rounding: C1.
- Account deletion and data export: C3.
- The retention text in the privacy notice: C5. The record of processing: C8.
- Applying the migration to the hosted project: C10. The first job run there deletes old rows for good (O12).
- Execute grants on older functions, such as `expire_listings()`.

## Verification

```bash
# Run from the repository root. Docker must run.
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
docker exec -i supabase_db_eggs psql -U postgres -d postgres < supabase/checks/retention.sql
./ci.sh
```

Expected: the start and reset exit 0. Both smoke commands report no failed check and exit 0. The catalog query shows `ok = true` in every row. `./ci.sh` exits 0.

## Refactor report

_To be written by the implementer._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c2-retention`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
