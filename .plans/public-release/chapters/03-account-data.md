---
name: Chapter C3 - Delete and export my data
overview: "A signed-in user can download their own data and delete their account."
id: C3
depends_on: ["C1"]
touches: ["supabase/migrations/20261229130000_account_data.sql", "supabase/checks/account_data.sql", "scripts/rls-smoke/account.check.ts", "src/features/account/", "src/features/shell/context/appDialog.tsx", "src/features/shell/components/AppShell/", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C3 - Delete and export my data

**Depends on:** C1 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

A signed-in user can download their own data as a JSON file and delete their account. The delete removes the user, listings, contact text, and reservations, and it returns reserved eggs to other sellers.

## Read first

- [../00-architecture.md](../00-architecture.md): Invariants I5, I6, I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): Scheduling matrix and Per-chapter gate.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D2, D3, D4, D5, D9.
- `supabase/migrations/`: all files, including those of earlier chapters. `20261002100000_partial_reserve.sql` holds the current cancel rule.
- `scripts/rls-smoke/support.ts` and `run.ts` from C1. Follow their conventions.

## Coordination scope

**Add:**

- `supabase/migrations/20261229130000_account_data.sql`
- `supabase/checks/account_data.sql`
- `scripts/rls-smoke/account.check.ts`
- `src/features/account/`: `types.ts`, `services/accountApi.ts`, `utils/downloadJson.ts`, `components/AccountEntry.tsx`, `components/ExportDataButton.tsx`, `components/DeleteAccountSection.tsx`, `containers/AccountDialog.tsx`, and their tests

**Edit:**

- `src/features/shell/context/appDialog.tsx`
- `src/features/shell/components/AppShell/AppShellDialogHost.tsx` and `AppShellDialogHost.test.tsx`
- `src/features/shell/components/AppShell/AppShellPanel.tsx`
- `src/i18n/strings.de.ts`

**Do not edit:**

- `scripts/rls-smoke/support.ts`, `scripts/rls-smoke/run.ts`, `.github/workflows/ci.yml` (C1)
- `scripts/rls-smoke.ts` (C1, C4)
- `src/features/listings/` (C1, C4, C11, C6)

## Work items

Write each red test first. Run it and confirm that it fails because the behavior is missing. Database loops use the database gate. UI loops use `npx vitest run src/features/account src/features/shell`.

The fixtures in `account.check.ts` use a seller, the deleting user, and a third user. The deleting user owns one listing with contact text. They also hold one partial and one full reservation on the seller's listings. Create each fixture listing and contact row with `context.admin` and `newListing` from `support.ts` (D9). Make the reservations with `reserve_listing` through the signed-in client, so that the stock changes.

1. **Delete function.**
   - Red, happy: `delete_my_account removes the caller's user, listings, contact and reservations` and `delete_my_account restores the seller's egg count and status`. The admin client finds no rows for the caller. Both seller listings have their old egg counts and status `active`.
   - Red, negative: `delete_my_account rejects an anonymous call and deletes nothing` (error code `42501`, row counts unchanged). `delete_my_account leaves another user's rows unchanged` (require a successful delete first, so that a missing function fails the test. The third user keeps the account, listing, and reservation).
   - Green: add `public.delete_my_account() returns void` in the migration. It takes no parameter. It is `security definer` with a fixed `search_path`, and it raises `42501` when `auth.uid()` is null. First, set every `active` reservation with `buyer_id = auth.uid()` to `cancelled`. Then delete the `auth.users` row with `id = auth.uid()`.
   - Green: run `revoke execute ... from public, anon` and `grant execute ... to authenticated`. Supabase can grant `anon` directly, so a revoke from `PUBLIC` alone is not enough.
   - Why the cancel comes first: `reservation_status_change` fires `after insert or update` only. A cascade delete does not run the cancel branch of `handle_reservation_status_change`. The update runs that existing rule. Do not copy the rule.
   - Cascades: `listing.seller_id` and `reservation.buyer_id` reference `auth.users` with `on delete cascade`. `reservation.listing_id` and `listing_contact.listing_id` cascade from `listing` (`20260928083955_initial_schema.sql`). Confirm that no later migration changes them.
   - Refactor: one function, one transaction. Keep cancel and delete as two plain statements. No helper is expected.

2. **Export function.**
   - Red, happy: `export_my_data returns only the caller's data`. It holds the account, own listings with contact text, and own reservations.
   - Red, negative: `export_my_data rejects an anonymous call` (error code `42501`). The happy fixture also asserts that no ID, email, or contact text of another user appears.
   - Green: add `public.export_my_data() returns jsonb`, with the same parameter, security, guard, and grant rules. The keys are `exported_at`, `account`, `listings`, `reservations`. C6 later adds `reports`, so assert each key and not the exact key set. Otherwise `account.check.ts` fails after C6.
   - `account` holds `id`, `email`, `created_at`, `last_sign_in_at`, and the user metadata from Google. `reservations` holds rows with `buyer_id = auth.uid()` only. Reservations of other buyers on own listings stay out.
   - Build each listing with `to_jsonb`, remove `location`, and add `lat` and `lng`. New columns then appear without an edit.
   - Refactor: compare the two functions. Do not add a shared SQL helper for the two-line guard.

3. **Client service** (`accountApi.ts`, `types.ts`).
   - Red, happy: `deleteMyAccount calls delete_my_account and signs out` and `exportMyData returns the export document`.
   - Red, negative: `deleteMyAccount keeps the session when the database rejects the delete` (no `signOut` call, result `{ ok: false }`). `exportMyData throws when the database rejects the call`.
   - Green: call the two RPCs. Call `supabase.auth.signOut()` only after a successful delete. The installed client removes the local session even when the server no longer knows the user.
   - Refactor: one function per action. Type the export. Return the database document unchanged, so that the `reports` key from C6 reaches the file. Do not use `any`.

4. **Delete confirmation** (`DeleteAccountSection.tsx`).
   - Red, happy: `deletes the account after confirmation and closes the dialog`.
   - Red, negative: `does not delete before the confirmation` and `keeps the user signed in and shows an error when the delete fails`.
   - Green: the button `Konto löschen` shows a warning with `Endgültig löschen` and `Abbrechen`. Use `useAsyncAction`. Disable the buttons while it is busy.
   - Refactor: if the component holds both views and the action, extract `DeleteConfirmation`.

5. **Export download** (`ExportDataButton.tsx`, `downloadJson.ts`).
   - Red, happy: `downloads the export as a JSON file` (file `eierbauer-daten.json`). Stub `URL.createObjectURL`, because jsdom does not have it.
   - Red, negative: `shows an error and downloads nothing when the export fails`.
   - Green: build a `Blob`, click a temporary link, and revoke the object URL. Use `useAsyncAction`.
   - Refactor: keep the browser download in `downloadJson.ts` and the request in the service.

6. **Entry point and dialog.**
   - Red, happy: `opens the account dialog for a signed-in user` and `shows the account dialog for an account dialog`.
   - Red, negative: `shows no account entry to a signed-out visitor` and `shows no account dialog for other dialogs`.
   - Green: add the kind `account` and `openAccountDialog` to `appDialog.tsx`. Add the case to `openDialog` in the host. Add `openAccountDialog` to the context mock in the host test. Render `AccountEntry` below `RoleTabs` in `AppShellPanel`. Add all German text under `account.*` keys in `strings.de.ts`.
   - Refactor: audit all of `AppDialogProvider`. It gains a sixth function in one value object. Extract the openers to a private hook. Keep the `openDialog` switch as dispatch only.

7. **Catalog check** (`supabase/checks/account_data.sql`). No TDD. Write read-only queries for the SQL editor, each with a comment that states the expected result. Tell the reader to run one query at a time.
   - Both functions exist, are `security definer`, have zero arguments, and have a fixed `search_path`.
   - `anon` cannot execute them, and `authenticated` can.
   - The function owner has `DELETE` on `auth.users`.
   - Every foreign key from `public` to `auth.users` has the delete rule `cascade` or `set null`. No other rule may block the delete.

### Confirm the delete privilege

A `security definer` function runs with the rights of its owner. The owner here is `postgres`. This plan expects that `postgres` may delete from `auth.users` on Supabase. That is not yet verified.

1. Locally, run the privilege query in Verification. It must return `t`. The happy smoke case must also pass.
2. On the hosted project, the owner runs the privilege query from the check file after the apply.
3. If either check fails, stop and report it to the chief of staff. Do not add a service key or an edge function.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| `account.check.ts` delete | `delete_my_account removes the caller's user, listings, contact and reservations` | `delete_my_account rejects an anonymous call and deletes nothing` |
| `account.check.ts` isolation | `delete_my_account restores the seller's egg count and status` | `delete_my_account leaves another user's rows unchanged` |
| `account.check.ts` export | `export_my_data returns only the caller's data` | `export_my_data rejects an anonymous call` |
| `accountApi.test.ts` delete | `deleteMyAccount calls delete_my_account and signs out` | `deleteMyAccount keeps the session when the database rejects the delete` |
| `accountApi.test.ts` export | `exportMyData returns the export document` | `exportMyData throws when the database rejects the call` |
| `DeleteAccountSection.test.tsx` | `deletes the account after confirmation and closes the dialog` | `does not delete before the confirmation`, `keeps the user signed in and shows an error when the delete fails` |
| `ExportDataButton.test.tsx` | `downloads the export as a JSON file` | `shows an error and downloads nothing when the export fails` |
| `AccountEntry.test.tsx` | `opens the account dialog for a signed-in user` | `shows no account entry to a signed-out visitor` |
| `AppShellDialogHost.test.tsx` | `shows the account dialog for an account dialog` | `shows no account dialog for other dialogs` |

## Review gate

- Both functions have no parameter, and each query filters on `auth.uid()`.
- `anon` has no execute right on either function.
- `delete_my_account` cancels reservations before it deletes the user.
- No new analytics, tracker, or remote font (I7). No German text outside `strings.de.ts` (I6).
- The changed files match `touches`.

## Out of scope

- Legal text about deletion and export, and its links. C5 owns them.
- Retention of expired rows. C2 owns it.
- Report rows and their delete rule. C6 owns them, and it uses `on delete set null`. C6 also replaces `export_my_data` to add them.
- Request handling steps for data rights. C8 owns them.
- Applying the migration to the hosted project. C10 owns it.

## Verification

```bash
# Run from the repository root.
npx --yes supabase start
npx --yes supabase db reset
npx tsx scripts/rls-smoke.ts
npx tsx scripts/rls-smoke/run.ts
docker exec supabase_db_eggs psql -U postgres -d postgres -c "select has_table_privilege('postgres', 'auth.users', 'DELETE')"
docker exec -i supabase_db_eggs psql -U postgres -d postgres < supabase/checks/account_data.sql
./ci.sh
```

Expected: the stack starts and the reset applies every migration. Both smoke commands report no failure. The privilege query returns `t`. Each check query returns the result in its comment. `./ci.sh` exits 0.

## Refactor report

_To be filled in by the implementer, with the result of each refactor step._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c3-account-data`.
- Commit the red tests first, then the green change.
- Run the local gate on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
