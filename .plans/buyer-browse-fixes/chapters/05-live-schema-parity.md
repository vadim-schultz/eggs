---
name: Chapter C5 - Live schema parity
overview: "Apply the pending migration to the hosted Supabase project so the live listings_near hides expired listings."
id: C5
depends_on: []
touches: []
execution: chief-of-staff
isProject: false
---

# C5 - Live schema parity

**Depends on:** none · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The hosted Supabase project applies migration `20261005100000_listing_visibility.sql`. The hosted `listings_near` returns only active listings with eggs and a future `expires_at`. The live site at https://eierbauer.cc/ stops showing expired listings.

## Read first

- [../00-architecture.md](../00-architecture.md): D1, the confirmed cause.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): O3, the blocked step.
- `docs/operations/deploy.md`, section "Subsequent deploys": `supabase db push` is the only path that schema takes to production.

## Coordination scope

**Add:**

- None.

**Edit:**

- None in the repository. The chief of staff records each result in the run ledger.

**Do not edit:**

- Any file under `supabase/migrations/`. This chapter applies existing migrations and writes none.

## Work items

The chief of staff runs every step. The assistant has no Supabase CLI login, so the user runs the push.

1. **Baseline, done.** On 2026-12-28 a read-only call returned 9 rows, all expired (see the run ledger). Repeat it only when a fresh baseline is needed.
2. **Ask the user to run the push.** The user runs these commands from the repository root, on a machine with the CLI and a login:

   ```bash
   supabase link --project-ref tltvkhfpezryawaxdbwa
   supabase migration list
   supabase db push
   ```

   `db push` applies every pending migration in order. Ask the user to send the `migration list` output first. Stop if it shows a migration nobody expected. Wait for the user's answer before the push.
3. **Verify the hosted function.** After the push, run the read-only call. Use the publishable key from the deployed site:

   ```bash
   curl -s -X POST "https://tltvkhfpezryawaxdbwa.supabase.co/rest/v1/rpc/listings_near" \
     -H "apikey: $SUPABASE_PUBLISHABLE_KEY" \
     -H "Authorization: Bearer $SUPABASE_PUBLISHABLE_KEY" \
     -H "Content-Type: application/json" \
     -d '{"p_lat":51.0,"p_lng":10.0,"p_radius_m":600000}'
   ```

4. **Verify on the live site.** Ask the user to load https://eierbauer.cc/ and confirm that the map shows no expired listing.
5. **Record each result** in the run ledger, including the migration list and the two checks.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Migration list | `20261005100000` shows as applied on the remote after `db push` | `20261005100000` still pending: stop, and report to the user |
| RPC check | Every returned row has `status` `active` and a future `expires_at` | A returned row is expired or not active: the push did not apply; stop |
| Live site | No expired listing on the map | An expired listing still shows: record it and stop before the release |

## Review gate

- The user confirmed the push before step 2 ran.
- No migration file was created or edited.
- Each check's output is in the run ledger.

## Out of scope

- Writing new migrations, or changing the cron job.
- The frontend guard (C1) and the radius, place, and seller changes (C2, C3, C4).

## Verification

```bash
# The read-only RPC check in step 3. Run from any shell that has the publishable key.
```

Expected: no returned row has a non-active status or a past `expires_at`.

## Refactor report

_Not applicable. This chapter changes no code._

## Git workflow

- The chief of staff runs this chapter from the repository root. It creates no branch and no commit.
- The only production write is the user's `supabase db push`. No git push happens in this chapter.
- Record each result in the run ledger row `C5 Live schema parity`.
