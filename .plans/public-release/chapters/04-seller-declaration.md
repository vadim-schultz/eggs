---
name: Chapter C4 - Seller declaration
overview: "A seller confirms a German declaration before publishing, and the database stores the server time of that declaration on each listing that a seller creates."
id: C4
depends_on: ["C1"]
touches: ["supabase/migrations/20261229120000_seller_declaration.sql", "supabase/checks/seller_declaration.sql", "supabase/seed.sql", "scripts/rls-smoke.ts", "scripts/rls-smoke/declaration.check.ts", "src/features/listings/containers/PostListing.tsx", "src/features/listings/containers/PostListing.test.tsx", "src/features/listings/components/PostListing/", "src/features/listings/utils/postListingMappers.ts", "src/features/listings/utils/postListingMappers.test.ts", "src/features/listings/utils/validateListingInput.ts", "src/features/listings/utils/validateListingInput.test.ts", "src/features/listings/types/listingInput.ts", "src/features/listings/services/listingsApi.ts", "src/features/listings/services/listingsApi.test.ts", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C4 - Seller declaration

**Depends on:** C1 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

A seller can publish only after ticking a German declaration. Each listing that a seller creates stores the server time of the declaration, and old listings keep working without one.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I5, I6, and I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Per-chapter gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D3, D5, D7, D9, O9.
- `supabase/migrations/20261004100000_price_per_egg.sql`: the current `create_listing`. Also read the C1 migration, and keep any later change to that function.
- `scripts/rls-smoke/support.ts` and `scripts/rls-smoke/run.ts`: C1 creates them.

## Coordination scope

**Add:**

- `supabase/migrations/20261229120000_seller_declaration.sql`
- `supabase/checks/seller_declaration.sql`
- `scripts/rls-smoke/declaration.check.ts`
- `src/features/listings/components/PostListing/DeclarationField.tsx`

**Edit:**

- `supabase/seed.sql` and `scripts/rls-smoke.ts`
- `src/features/listings/containers/PostListing.tsx` and its test
- `src/features/listings/components/PostListing/`
- `src/features/listings/utils/postListingMappers.ts` and its test
- `src/features/listings/utils/validateListingInput.ts` and its test
- `src/features/listings/types/listingInput.ts`
- `src/features/listings/services/listingsApi.ts` and its test
- `src/i18n/strings.de.ts`

**Do not edit:**


- `scripts/rls-smoke/support.ts`, `scripts/rls-smoke/run.ts`, and `.github/workflows/ci.yml` (C1).
- The check files of other chapters, and every existing migration.

## Work items

**Design constraint.** Do not add a `check` constraint, not even with `NOT VALID`. PostgreSQL skips only the scan of old rows. It still checks [each later insert and update](https://www.postgresql.org/docs/current/sql-altertable.html). Reserve, cancel, and expire update old rows, so they would fail. One old row would also fail the whole `expire_listings()` statement. Use triggers that apply to client roles only. `service_role` and `postgres` are operator paths, and the check files of other chapters seed rows through them. The rule reaches `create_listing` only because that function stays `security invoker`. Inside a `security definer` function, `current_user` is the owner, and the trigger does not run. C1 makes `reserve_listing` and `cancel_reservation` definer functions, and neither writes `seller_declared_at`.

1. **Database rule.**
   - **Red, happy:** `direct insert with a declaration stores the server time`. Send `2000-01-01` as the value. The stored time is within one minute of now.
   - **Red, negative:** `direct insert without a declaration is rejected`. A signed-in seller gets error code `23514`, and no row exists.
   - **Green:** add `seller_declared_at timestamptz`, nullable, with `add column if not exists`. Add a `before insert` trigger with `when (current_user in ('anon', 'authenticated'))`. It raises `check_violation` for a null value. Otherwise it sets the value to `now()`. The C1 position trigger stays as it is. Revoke execute on each new trigger function from `public`, `anon`, and `authenticated` (I8).
2. **Old rows and tampering.**
   - **Red, happy:** `reserve, cancel and expire still work on a listing without a declaration`. As `service_role`, insert a listing without the column. This makes an old row. Assert that the stored value stays null. This is a guard that passes once item 1 is green.
   - **Red, negative:** `signed-in seller cannot change the declaration time`. The update fails with error code `23514`, and the stored time stays.
   - **Green:** add a `before update of seller_declared_at` trigger. Its `when` clause matches the same client roles and a changed value. It raises `check_violation`. No existing update path writes this column.
   - **Refactor:** give both trigger functions an empty `search_path` and names that state their rule.
3. **`create_listing`.**
   - **Red, happy:** `create_listing with a declaration stores the server time`.
   - **Red, negative:** `create_listing without a declaration is rejected`. Send `p_seller_declared: false` and expect error code `23514`. Another code does not count, because the old function also returns an error for this call. No listing row and no contact row exist after the call.
   - **Green:** drop the old 8-argument function with `drop function if exists`. Create it again with `p_seller_declared boolean` as the last argument, without a default. Insert `case when p_seller_declared then now() end`, so that the trigger is the only rule.
   - **Green:** keep `security invoker` and the `search_path`. Revoke execute on the new signature from `public` and `anon`, then grant it to `authenticated` (I8). End with `notify pgrst, 'reload schema';`. Use `create or replace`, so that a second paste succeeds.
4. **Direct insert paths.**
   - **Red:** after item 1, `scripts/rls-smoke.ts` fails on its signed-in inserts.
   - **Green:** in `rls-smoke.ts`, pass `seller_declared_at` as a `newListing` override on every anon and signed-in insert, so that each rejection check still fails for its own reason. Do not edit `support.ts`. Set it in both listing inserts of `supabase/seed.sql`, so that the sample data matches real rows. Pass `p_seller_declared: true` in each `create_listing` call of the smoke test.
   - **Refactor:** the two smoke test calls share all but one value. Build their arguments in one helper.
   - Run `scripts/rls-smoke/run.ts`. If a check of another chapter inserts with a signed-in client and no declaration, stop and report to the chief of staff.
5. **Validation and mapping.**
   - **Red, happy:** `maps the ticked declaration to the create_listing argument`.
   - **Red, negative:** `rejects an input without the declaration`. The result holds `post.errors.declaration`.
   - **Green:** add `declared: boolean` to `PostListingFormState` and `ListingInput`. Add the error key and the `declaration` error field. Map `declared` to `p_seller_declared`. Update the existing test fixtures.
   - **Green:** add `p_seller_declared: boolean` to `CreateListingArgs` in `listingsApi.ts`, and type the result of `toCreateListingArgs` as `CreateListingArgs`. Add the field to the payload in `listingsApi.test.ts`, or `npm run typecheck` fails.
   - **Refactor:** `validateListingInput` then has five rules. Put one rule per field in a typed table, and loop over it. Keep the RPC arguments grouped in the one `CreateListingArgs` object.
6. **Form.**
   - **Red, happy:** `publishes with the ticked declaration`. The request carries `p_seller_declared: true`.
   - **Red, negative:** `shows the declaration error and sends no request without the tick`.
   - **Green:** add `DeclarationField` with the Chakra UI v3 `Checkbox` inside `Field.Root`. Place it before the submit button. It starts unticked. The button keeps its current disabled rule, so that the error can show. Tick the box in the existing publish tests.
   - **Green:** add the strings below. Add no link to guidance (O9).

     | Key | German text (draft) |
     | --- | --- |
     | `post.declaration.label` | Ich bestätige: Meine Geflügelhaltung ist beim zuständigen Veterinäramt angemeldet. Ich halte die Vorschriften für den Verkauf von Eiern ein. Die angebotenen Eier gebe ich nur innerhalb der zulässigen Verkaufsfrist ab. |
     | `post.errors.declaration` | Bitte bestätige die Erklärung, um das Angebot zu veröffentlichen. |

   - **Refactor:** `PostListingForm.tsx` exceeds 100 lines. Extract the price field and the contact field into their own components. Audit `handleSubmit` in the container.
7. **Catalog check.**
   - **Red, happy:** `supabase/checks/seller_declaration.sql` reports `ok = true` in every row after the migration.
   - **Red, negative:** before the migration it reports `ok = false` and raises no error.
   - **Green:** write one read-only `select` for the SQL editor. Check the column, both enabled triggers, the new signature, the missing old signature, execute for `authenticated`, and no execute for `anon`. Read catalog tables only. Use `to_regprocedure` and `coalesce`.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Database rule | `direct insert with a declaration stores the server time` | `direct insert without a declaration is rejected` |
| Old rows | `reserve, cancel and expire still work on a listing without a declaration` | `signed-in seller cannot change the declaration time` |
| `create_listing` | `create_listing with a declaration stores the server time` | `create_listing without a declaration is rejected` |
| Validation and mapping | `maps the ticked declaration to the create_listing argument` | `rejects an input without the declaration` |
| Post form | `publishes with the ticked declaration` | `shows the declaration error and sends no request without the tick` |
| Catalog check | Every row reports `ok = true` after the migration | Rows report `ok = false` before the migration |

## Review gate

- The migration adds no `check` constraint and updates no old row.
- Both triggers apply to `anon` and `authenticated` only.
- Only one `create_listing` function exists, and `authenticated` can execute it.
- The check file contains no statement that writes.
- The German text matches the table above. A lawyer reviews it before the release (C10).
- The change adds no analytics, tracker, or remote font (I7).
- The red commit shows failures because the behavior is missing.

## Out of scope

- Public read rules, position rounding, and the listing table policy: C1.
- Terms, seller duties, minimum age, and the privacy link next to publish: C5.
- The record of processing for the declaration time: C8.
- Applying the migration to the hosted project: C10. Posting fails between the frontend deploy and this SQL (D7).

## Verification

```bash
# Run from the repository root. Docker must run.
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
docker exec -i supabase_db_eggs psql -U postgres -d postgres < supabase/checks/seller_declaration.sql
./ci.sh
```

Expected: the start and reset exit 0. Both smoke commands report no failed check and exit 0. The catalog query shows `ok = true` in every row. `./ci.sh` exits 0.

## Refactor report

_To be written by the implementer._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c4-seller-declaration`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
