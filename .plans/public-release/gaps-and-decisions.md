# Public release of eierbauer.cc - gaps and decisions

## Decided

| ID | Decision | Reason | Chapters affected |
| --- | --- | --- | --- |
| D1 | Contact text is visible only when a user is signed in and holds an active reservation | Owner request, 2026-12-28 | C11 |
| D2 | A listing has at most one active reservation. The index `reservation_listing_id_active_key` stays | It is in `20260928083955_initial_schema.sql`, and no later migration drops it | C3, C11 |
| D3 | Hosted database changes are SQL for the SQL editor. Each migration chapter adds a check file in `supabase/checks/` | The owner has no terminal on the hosted project, and it has no migration history | C1, C2, C3, C4, C6, C10 |
| D4 | C1 creates `scripts/rls-smoke/run.ts`, which runs every `*.check.ts` file. CI calls it | `scripts/rls-smoke.ts` already has about 700 lines, and parallel chapters must not share a file | C1, C2, C3, C4, C6, C11 |
| D5 | Local gate `./ci.sh`. Database gate: `npx --yes supabase start`, `npx --yes supabase db reset`, `npx tsx scripts/rls-smoke.ts`, and after C1 also `npx tsx scripts/rls-smoke/run.ts` | `./ci.sh` does not run database checks | all code chapters |
| D6 | Release tag `v0.3.0` | `v0.2.0` exists | C10 |
| D7 | The release applies the migration SQL right after the frontend deploy, in one quiet window | The old frontend and the new database do not match, and the reverse is also true | C10 |
| D8 | `reserve_listing` and `cancel_reservation` run as `security definer` with their own caller checks. Direct writes to `reservation` are closed | Internal functions are callable with the default grant, and direct writes can raise stock | C1 |
| D9 | Database checks create listings with the service role. The seller declaration rule applies to app users only | Parallel chapters must not break each other's checks | C1, C2, C3, C4, C6, C11 |

## Open

| ID | Question | Owner | Blocks | Default if unanswered |
| --- | --- | --- | --- | --- |
| O1 | Who operates the site, and which address goes in the imprint? | owner, lawyer | C5 | The owner as a private person. The lawyer confirms the address |
| O2 | Ads, donations, or fees? | owner | C5 | None |
| O3 | Who writes the legal texts? | owner | C5, C10 | Generator draft, then lawyer review |
| O4 | Does the PStTG apply? | owner, tax adviser | C2, C10 | No default for the release. C2 uses 30 days only after the answer |
| O5 | How exact is the public position? | owner | C1 | 2 decimals, about 1 km |
| O6 | Minimum age? | owner, lawyer | C5 | 18 |
| O7 | How long are expired listings kept? | owner | C2 | 30 days, or longer if O4 requires it |
| O8 | Which map and place-name provider, and which budget? | owner | C7 | An EU provider with a free tier and a processor agreement |
| O9 | Does the seller declaration link to egg law guidance? | owner, lawyer | none | No link. The text names the local Veterinäramt |
| O10 | A partial reserve blocks every other buyer, because of D2, while the listing still shows eggs. Change it? | owner | none | Leave it. Out of scope for this package |
| O11 | Did the owner see contact text on an own listing, after a reservation, or signed out? | owner | none | C9 checks the hosted policy. C11 runs as written |
| O12 | Delete the 9 expired rows now visible in the hosted database? | owner | none | Keep them until C2 runs |
| O13 | How long are listing reports kept? | owner, lawyer | none | 12 months |
| O14 | Run the interim SQL now? It revokes signed-out access to the stock functions | owner | none | Yes. See below |
| O15 | May a report keep a copy of the seller ID and contact text for 12 months, even after the seller deletes the account? | owner, lawyer | C6 | Yes, and the privacy notice says so |
| O16 | How often does the operator review reports? | owner | none | Once each day |
| O17 | After a full reserve, the buyer dialog shows "not found", so the holder cannot report from the app. Change it? | owner | none | Accept it. The imprint email covers it |

## Interim SQL for O14

Paste into the Supabase SQL editor. Reserving still works, because signed-in
users keep their own grant. It is not tested.

```sql
revoke execute on function public.apply_listing_reserve_inventory(uuid, int) from public, anon;
revoke execute on function public.lock_listing_for_reserve(uuid, int) from public, anon;
revoke execute on function public.expire_listings() from public, anon, authenticated;
```
