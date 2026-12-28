---
name: Chapter C5 - Legal pages and links
overview: "The site shows an imprint, a privacy notice and terms of use in German, and links to them from every screen."
id: C5
depends_on: ["C3", "C4", "C7", "C11"]
touches: ["src/features/legal/", "src/app/App.tsx", "src/app/App.test.tsx", "src/features/shell/components/AppShell/", "src/features/auth/components/", "src/features/listings/components/ReserveButton/", "src/features/listings/components/PostListing/", "wrangler.jsonc", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C5 - Legal pages and links

**Depends on:** C3, C4, C7, C11 · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

`/impressum`, `/datenschutz` and `/nutzungsbedingungen` show the delivered German texts, also on a direct visit. A visitor reaches the imprint in one or two clicks from every screen, signed in or not.

## Read first

- [../00-architecture.md](../00-architecture.md): invariants I4, I6 and I7. If this chapter and the architecture disagree, the architecture wins.
- [../01-rollout.md](../01-rollout.md): the C5 row and the per-chapter gate.
- [../legal-checklist.md](../legal-checklist.md): findings F2 and F8, and the rows "Imprint", "Privacy notice", "Terms of use" and "Digital Services Act".
- [../gaps-and-decisions.md](../gaps-and-decisions.md): O1, O2, O3 and O6.

## Coordination scope

**Add:**

- `src/features/legal/content/`: `types.ts`, `operator.ts`, `impressum.ts`, `datenschutz.ts`, `nutzungsbedingungen.ts`, `pages.ts`, `findPlaceholders.ts`, `content.test.ts`
- `src/features/legal/components/`: `LegalPage.tsx`, `LegalLinks.tsx`, `PrivacyLink.tsx` and their tests
- `src/features/legal/wrangler.test.ts`
- `src/features/shell/components/AppShell/AppShellPanel.test.tsx`

**Edit:**

- `src/app/App.tsx`, `src/app/App.test.tsx`
- `src/features/shell/components/AppShell/`: `AppShellPanel.tsx`, `AppShellDialogHost.tsx`, `AppShellDialogHost.test.tsx`
- `src/features/auth/components/`: `AuthButton.tsx`, `AuthButton.test.tsx`
- `src/features/listings/components/ReserveButton/`: the signed-out state from C11 and its test
- `src/features/listings/components/PostListing/`: `PostListingForm.tsx` and its test
- `wrangler.jsonc`, `src/i18n/strings.de.ts`

**Do not edit:**

- `docs/legal/`, including `docs/legal/texts/`. The owner supplies the texts. C8 owns the folder.
- `src/features/shell/components/AppDialog/`, `src/features/shell/containers/` and `src/features/listings/containers/`.

## Work items

**BLOCKED.** Do not start until both conditions are true:

1. Decisions O1 (operator and address), O2 (money) and O3 (author of the texts) have written answers.
2. The owner and the lawyer delivered `impressum.md`, `datenschutz.md` and `nutzungsbedingungen.md` in `docs/legal/texts/`, and the files are committed on the loop branch.

The implementer only reads these files. The implementer never writes, completes, shortens or corrects legal text. If a text is missing or fails a check, stop and report it to the chief of staff.

The imprint shows the contact email. The text states that this address accepts reports from visitors without login (used by C6).

### 1. Content as data

- **Red, happy** (`content.test.ts`): `legal content · holds every line of the delivered text`. Compare each module with its `.md?raw` source, after you remove Markdown markers.
- **Red, happy:** `legal content · every page names the operator and the contact email`.
- **Red, negative:** `legal content · adds no line that the delivered text lacks`.
- **Red, negative:** `legal content · rejects TODO, [..] and {{..}} placeholders`. The samples fail the check, and the three pages pass it.
- **Green:** one module per page with `title` and `sections` (heading, paragraphs, optional list items). `operator.ts` holds the name and email, copied from the imprint text. `findPlaceholders` returns each match. Use no new npm dependency.
- **Refactor:** one shared content type. One normalize helper in the test.

### 2. Routes and one page component

- **Red, happy** (`App.test.tsx`): `App · renders the German legal text at %s` for the three paths. Assert the level-1 heading, one paragraph, the three legal links and a link to `/`. Assert that no "Menü öffnen" button exists.
- **Red, negative:** `App · redirects an unknown path to the map instead of a blank page`.
- **Green:** `LegalPage` renders one content object. `pages.ts` lists path and content, and `App.tsx` maps that list to routes. Add a `*` route that redirects to `/`. The legal routes do not mount `AppShell`, so they load no map tiles.
- **Refactor:** audit all of `App`. Keep one component and three data objects, not three page components.

### 3. Deep links on Cloudflare

- **Red, happy** (`wrangler.test.ts`): `wrangler config · serves index.html for unknown paths`. Read `wrangler.jsonc?raw`, remove the comment lines and parse the JSON.
- **Red, negative:** `wrangler config · adds no Worker script`. This guard passes before the change.
- **Green:** set `assets.not_found_handling` to `"single-page-application"`. Cloudflare then answers an unmatched path with `/index.html` and status `200` ([SPA routing](https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/), read 2026-12-28). The live site is not verified. C10 step 14 checks it.
- **Refactor:** none expected. It is one configuration key.

### 4. Links in the panel and in dialogs

The panel is open on load (`Popover.Root defaultOpen`). A click outside closes it, and the menu button opens it again. A modal dialog covers the panel and the menu button. So dialogs need their own links.

- **Red, happy** (`AppShellPanel.test.tsx`): `AppShellPanel · links to all three legal pages when signed %s` (in and out).
- **Red, happy** (`AppShellDialogHost.test.tsx`): `AppShellDialogHost · shows the legal links in an open dialog`.
- **Red, negative:** `AppShellDialogHost · shows no legal links while no dialog is open`. This guard passes before the change.
- **Green:** `LegalLinks` uses plain anchors, so it needs no router. Put it in a `Popover.Footer`, outside the scroll area. The dialog host renders it only while a dialog is open. Add the labels to `strings.de.ts`.
- **Refactor:** audit `AppShellPanel` and `AppShellDialogHost`. `openDialog` only dispatches. Keep colours out of shell sources (`shellSource.test.ts`).

Clicks to the imprint: one from an open panel or a dialog, two from the map with a closed panel, one from another legal page.

### 5. Privacy link next to sign-in and publish

- **Red, happy:** `AuthButton · shows the privacy link next to sign-in`, `ReserveButton · shows the privacy link next to sign-in`, `PostListingForm · shows a privacy link that opens in a new tab next to publish`.
- **Red, negative:** `AuthButton · shows no sign-in privacy link when signed in` and `ReserveButton · shows no sign-in privacy link when signed in`. These guards pass before the change.
- **Red, negative:** `PostListingForm · a click on the privacy link does not submit the form`.
- **Green:** one `PrivacyLink` with a plain anchor to `/datenschutz`. Next to publish it opens a new tab, so the form keeps its input. A plain anchor keeps the tests outside this chapter green without a router.
- **Refactor:** audit all of `AuthButton`, `PostListingForm` and the signed-out reserve state. `PostListingForm` is over the size limit. Extract one component per field.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Content fidelity | `holds every line of the delivered text` | `adds no line that the delivered text lacks` |
| Placeholders and identity | `every page names the operator and the contact email` | `rejects TODO, [..] and {{..}} placeholders` |
| Routes | `renders the German legal text at %s` | `redirects an unknown path to the map instead of a blank page` |
| Deep links | `serves index.html for unknown paths` | `adds no Worker script` |
| Panel and dialog links | `links to all three legal pages when signed %s`, `shows the legal links in an open dialog` | `shows no legal links while no dialog is open` |
| Privacy links | `shows the privacy link next to sign-in`, `shows a privacy link that opens in a new tab next to publish` | `shows no sign-in privacy link when signed in`, `a click on the privacy link does not submit the form` |

## Review gate

Compare the delivered privacy text with this list. The reviewer confirms each of the 14 items:

- **Art. 13:** operator, purposes, legal bases, recipients, transfers outside the EU, retention, rights, complaint authority.
- **Topics:** Google sign-in, Supabase, Cloudflare logs, device position, map and place-name servers (the C7 provider), contact text.

Also check these points:

- The privacy text matches the behavior from C3 (delete and export), C4 (declaration time), C7 (map and place-name provider) and C11 (contact rule). It states how long reports are kept (O13) and that a report keeps a copy of the listing and its contact text (C6).
- The terms state that the operator is not the seller. They cover seller duties, minimum age (O6), content rules, removal, liability and contact points.
- The imprint has a name, a postal address and an email. It names the email as the report address for visitors without login.
- `rg -n "signInWithGoogle\(" src` shows no sign-in control without a privacy link.
- On a phone-size window, the panel footer is visible and each legal page scrolls.
- No new dependency, analytics, tracker or remote font (I7). `package.json` is unchanged.

## Out of scope

- Writing or changing legal text. The owner and the lawyer own it.
- The report button and report storage: C6.
- Records, processor list and moderation steps: C8.
- Consent screen URLs and browser storage check: C9 and C10.

## Verification

```bash
# Run from the repository root.
ls docs/legal/texts/impressum.md docs/legal/texts/datenschutz.md docs/legal/texts/nutzungsbedingungen.md
npx vitest run src/features/legal src/app src/features/shell src/features/auth src/features/listings
./ci.sh
git diff --name-only feat/plans-public-release...HEAD
```

Expected: `ls` lists three files. Vitest reports no failed test. `./ci.sh` exits 0. The diff lists only paths in `touches`.

## Refactor report

_Pending. The implementer records what the refactor pass changed, or "no refactor needed" with the reason._

## Git workflow

- Check out the loop branch with `git checkout feat/plans-public-release`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/public-release-c5-legal-pages`.
- Commit the red tests first, then the green change.
- Run the local gate `./ci.sh` on the chapter branch. It passes when it exits 0. The chief-of-staff git model defines it.
- Do not push, and do not open a pull request. Remote CI runs once, on the release pull request.
- The chief merges the chapter branch into the loop branch locally, with `git merge --no-ff`.
