---
name: Chapter C9 - Hosted preparation
overview: "The owner prepares the hosted services with steps that are safe for the deployed client and database, and the chief records each result."
id: C9
depends_on: ["C5", "C8"]
touches: ["docs/legal/processors.md", "docs/legal/processing-record.md"]
execution: chief-of-staff
isProject: false
---

# C9 - Hosted preparation

**Depends on:** C5, C8 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The hosted services are ready for the release, and the run ledger holds ten recorded results. No step here needs the new client or the new database.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I3 and I5, and Open. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Final gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): O4, O7, O11, O12, O14.
- [../legal-checklist.md](../legal-checklist.md): F9, F10, and "The contact text report".

## Coordination scope

**Add:**

- None.

**Edit:**

- `docs/legal/processors.md` and `docs/legal/processing-record.md`: region and agreement status only.
- The chief of staff records results in `.plans/public-release/run-ledger.md`.

**Do not edit:**

- Every other file in `docs/legal/`, and `docs/operations/deploy.md` (C8).
- `supabase/config.toml`, `supabase/migrations/`, and `supabase/checks/`.

## Work items

The owner runs each step in a web dashboard or in the hosted SQL editor. The hosted project has no terminal access. The chief asks for each result and writes one ledger line, `- C9 <label>: <date> <result>`. Record counts and settings only. Do not copy user data into the ledger. This chapter changes no code, so it has no red test and no refactor candidate.

0. **`interim-sql`** (question O14). Do this first. If the owner already ran it, record the date and run only the check query. Otherwise the owner pastes the SQL from "Interim SQL for O14" in `../gaps-and-decisions.md`.

   ```sql
   select has_function_privilege('anon', 'public.apply_listing_reserve_inventory(uuid, int)', 'execute') as anon_apply,
          has_function_privilege('anon', 'public.lock_listing_for_reserve(uuid, int)', 'execute') as anon_lock,
          has_function_privilege('authenticated', 'public.expire_listings()', 'execute') as user_expire;
   ```

   - Pass: all three values are false, and a signed-in user can still reserve on the live site.
   - Fail: the owner declines (record the decision), or a value is true or reserving fails (stop and report).

1. **`region`.** Read the region in the Supabase project settings.
   - Pass: the region is in an EU member state. London (`eu-west-2`) and Zurich (`eu-central-2`) are not.
   - Fail: the owner decides to move or to stay. A move stops the release and needs its own plan. A decision to stay needs lawyer approval of the transfer text in the privacy notice.
2. **`dpa-supabase`** and **`dpa-cloudflare`** (two lines). Accept the data processing agreement of each provider, or confirm that the account terms already include it.
   - Pass: the ledger names the agreement and the acceptance date.
   - Record: write the region and each agreement status into `docs/legal/processors.md` and `docs/legal/processing-record.md`. Change no other content.
   - Fail: stop. Do not start C10 without both agreements.
3. **`email-provider`.** First, count the sign-in identities.
   ```sql
   select provider, count(*) as identities from auth.identities group by provider order by provider;
   ```
   - Pass: no `email` row. Turn off the Email provider under Authentication, Providers, if it is on. Confirm that Google sign-in still works.
   - Fail: an `email` row exists. Those users can lose access, so the owner decides before any change.
4. **`contact-policy`.** Run both queries.
   ```sql
   select policyname, cmd, roles, qual from pg_policies where schemaname = 'public' and tablename = 'listing_contact';
   select relrowsecurity from pg_class where oid = 'public.listing_contact'::regclass;
   ```
   - Pass: `relrowsecurity` is true. Exactly one row has `cmd` `SELECT`, and no row has `cmd` `ALL`. Its `qual` allows only two cases for the same listing. The first is `seller_id = auth.uid()`. The second is a reservation with `buyer_id = auth.uid()` and status `active`. `INSERT` and `UPDATE` rows are expected.
   - Fail: any other `SELECT` or `ALL` policy is a leak, and so is disabled row security. Stop the release and tell the user at once. The chief drafts the repair SQL from `20260928083955_initial_schema.sql`. The owner runs it only after approval, then repeats both queries.
5. **`legacy-notes`.** Count the old public notes.
   ```sql
   select count(*) as legacy_notes from public.listing where note is not null;
   ```
   - Pass: the count is 0.
   - Fail: the count is above 0. The owner reads the notes in the dashboard and checks them for contact or personal data. Record the count and the decision.
6. **`expired-rows`** (question O12). Count the expired rows. The finding on 2026-12-28 was 9.
   ```sql
   select count(*) as expired_rows from public.listing where expires_at <= now();
   ```
   - Pass: the owner records "keep until C2 runs" (the default) or "delete".
   - Delete only if the rows are test data, or if the O4 answer permits it. The delete also removes their reservations and contact text, and it cannot be undone. The owner runs `delete from public.listing where expires_at <= now();`, then repeats the count and expects 0.
   - Fail: no decision, or O4 is open for real data. Keep the rows and record that.
7. **`trademark`.** Search "Eierbauer" and similar spellings in the DPMA register and in EUIPO eSearch plus.
   - Pass: no live mark for eggs or for marketplace services. Record both search dates.
   - Fail: a possible conflict exists. Stop, and ask the lawyer before C10.
8. **`insurer`.** Ask the liability insurer whether the policy covers this free public service.
   - Pass: the insurer confirms cover in writing.
   - Fail: no cover or no answer. The owner records the decision to get cover, to wait, or to accept the risk.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Processors | Region in the EU, and both agreements recorded | Missing agreement: C9 stays open |
| Sign-in | Google sign-in works with the Email provider off | Email identities exist: the owner decides first |
| Contact policy | One correct `SELECT` policy and row security on | Any leak: stop the release |
| Data review | Note count and expired count recorded with decisions | No decision: keep the data and record it |
| Legal checks | Trademark and insurer results recorded | Conflict: stop. No cover: record the decision |

## Review gate

- The ledger holds all ten `C9` lines, each with a date and a result.
- The region and agreement status in both documents agree with the ledger.
- The `contact-policy` line holds the policy names, their `cmd` values, and `relrowsecurity`.
- No ledger line contains contact text, note text, email addresses, or insurance numbers.
- No stop condition is open. If one is open, C9 is `blocked` and C10 does not start.

## Out of scope

- Migration SQL, the Google consent screen, the anonymous read repeat, and browser storage checks (C10).
- Compliance documents (C8) and legal page text (C5).
- The retention job (C2).

## Verification

```bash
# Run from the repository root.
grep -c '^- C9 ' .plans/public-release/run-ledger.md
git status --porcelain
```

Expected: `grep` prints `10`. `git status` lists no changed file other than the run ledger and the two documents before the commit.

## Refactor report

_No refactor needed. This chapter changes no code._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`.
- Create no chapter branch. The chief of staff commits only the run ledger and the two documents, on the loop branch.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
