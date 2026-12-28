---
name: Chapter C4 - Current place (seller)
overview: "The seller post form uses the device position and town name, the same as the buyer; the place search and manual coordinates are removed."
id: C4
depends_on: ["C3"]
touches: ["src/features/listings/", "src/features/location/services/geocodeApi*", "src/features/location/components/LocationPicker/", "src/features/location/components/PlaceCombobox/", "src/features/location/hooks/useSearchCandidates.ts", "src/features/location/types/place.ts", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C4 - Current place (seller)

**Depends on:** C3 (shared component and strings) · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The seller post form's Ort row uses `CurrentPlace`, as the buyer panel does. A listing stores the device position as its pin and the municipality name as its location label. The form has no place search and no manual coordinates. Submit stays disabled until a name is known. The location code that has no callers left is deleted (D15).

## Read first

- [../00-architecture.md](../00-architecture.md): invariants I3, I5, and I6.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D4, D5, D7, D8, and D15.
- [03-current-place.md](03-current-place.md): the `PlaceLookup` type and `CurrentPlace` props.
- [../01-rollout.md](../01-rollout.md): the per-chapter gate.
- The architecture wins if this chapter and the architecture disagree.

## Coordination scope

**Add:**

- `src/features/listings/hooks/useSellerGeolocate.test.ts`.

**Edit:**

- `src/features/listings/components/PostListing/PostListingForm.tsx` and its test: the Ort row renders `CurrentPlace`. The form state keeps `pin` and gains `placeLookup`.
- `src/features/listings/containers/PostListing.tsx` and its test: the initial state uses `placeLookup: { status: "idle" }`. Submit is disabled unless `pin` and a named lookup both exist.
- `src/features/listings/hooks/useSellerGeolocate.ts`: on derive, set the lookup to `loading`. Set `pin` on success, then set the lookup to `named` or `failed` with `reverseMunicipality`.
- `src/features/listings/utils/postListingMappers.ts` and its test: `toListingInput` takes `locationLabel` from a named lookup. Otherwise the label is `""`.
- `src/features/listings/utils/validateListingInput.ts`: no logic change. The message key stays `post.errors.locationLabel`.
- `src/features/location/services/geocodeApi.ts` and its test: delete `searchPlace` and `reverseGeocode`.
- `src/features/location/types/place.ts`: delete `PlaceCandidate`. Keep `ConfirmedPin`.
- `src/i18n/strings.de.ts`: change `post.errors.locationLabel` to `"Bitte ermittle deinen Ort."`. Delete the keys listed in Work item 7 after a grep confirms no caller.

**Delete:**

- `src/features/location/components/LocationPicker/` (including `CandidateList.tsx` and its tests).
- `src/features/location/components/PlaceCombobox/` (including its tests).
- `src/features/location/hooks/useSearchCandidates.ts`.

**Do not edit:**

- `supabase/`. No schema change.
- The buyer panel and the shared `CurrentPlace` component. C3 owns them. Reuse them as they are.
- The egg-count, price, and contact-note fields. Their behaviour does not change.

## Work items

**Loop 1: the mapper.**

1. **Red, happy.** In `postListingMappers.test.ts`, add `takes the location label from a named place lookup`. Build a form with `placeLookup: { status: "named", name: "Uelzen" }` and assert `toListingInput(form).locationLabel` is `"Uelzen"`. The current code reads `locationQuery`, so the test fails.
2. **Red, negative.** Add `gives an empty location label when no name is known`. Use `idle`, `loading`, and `failed` as three forms, and assert each label is `""`. The current code does not read `placeLookup`, so the test fails.
3. **Green.** Add a helper `labelFromLookup(lookup: PlaceLookup): string`. Use it in `toListingInput`.

**Loop 2: the form row.**

4. **Red, happy.** In `PostListingForm.test.tsx`, render with `placeLookup` named "Uelzen". Assert the text "Uelzen" and the target icon are visible.
5. **Red, negative.** Assert `queryByRole("combobox")` is `null`, and no field labelled with the manual latitude or longitude label is present. The current form renders the combobox, so the test fails.
6. **Green.** Replace `LocationPicker` in `PostListingForm.tsx` with `CurrentPlace`. Pass `lookup={form.placeLookup}` and `onDerive={onRequestGeolocation}`.

**Loop 3: derive the device place.**

7. **Red, happy.** In `useSellerGeolocate.test.ts`, mock `readPosition` to return a point and `reverseMunicipality` to return `"Uelzen"`. Call the handler. Assert the form received `pin` equal to the point and `placeLookup` named "Uelzen".
8. **Red, negative.** Mock `reverseMunicipality` to return `null`. Assert the form received `placeLookup` `{ status: "failed" }`, and `pin` is still set.
9. **Green.** Implement the handler as a sequence: set `loading`, set `pin`, call `reverseMunicipality`, set `named` or `failed`.

**Loop 4: submit gating.**

10. **Red, happy.** In `PostListing.test.tsx`, mock the device position and the reverse lookup to return "Uelzen". Fill price and contact note. Submit. Assert `createListing` was called with `p_location_label: "Uelzen"` and the device coordinates.
11. **Red, negative.** Mock the reverse lookup to return `null`. Assert the submit button is disabled and `createListing` is not called. The current code enables submit when `pin` is set, so the test fails.
12. **Green.** Compute `canSubmit` as `pin !== null && placeLookup.status === "named"`. Use it for the button's `disabled` prop, and in `handleSubmit`.

**Loop 5: remove dead code (D15).**

13. Run `grep -rn "LocationPicker\|PlaceCombobox\|useSearchCandidates\|searchPlace\|reverseGeocode\|PlaceCandidate" src`. Expect matches only in the files this chapter deletes. Delete the components, the hook, `searchPlace`, `reverseGeocode`, and `PlaceCandidate`.
14. Grep each key in this list. Delete a key only when no `.ts` or `.tsx` file uses it: `post.location.label`, `post.location.manualLat.label`, `post.location.manualLng.label`, `post.location.useManualPin`, `post.location.searching`, `post.location.confirm`, `post.location.confirmed`, `post.location.noResults`, `location.noResults`, `location.searchPlaceholder`.
15. Run `./ci.sh`. It must pass with the deleted files and keys gone.

**Refactor, after each loop.** Apply the refactor gate below. Check whether `useSellerGeolocate` and `useCurrentPlace` share the same derive-then-lookup shape. If they do, extract one helper parameterised by the differing detail: the form setter in the seller, the state setter in the buyer.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| Mapper | `takes the location label from a named place lookup` | `gives an empty location label when no name is known` |
| Form | `shows the derived town name and the target icon` | `renders no combobox and no manual coordinate fields` |
| Derive hook | `derives the pin and a named lookup from the device position` | `marks the lookup failed and keeps the pin when the reverse lookup fails` |
| Submit | `posts the device position and town name once derived` | `disables submit when the place name is missing` |
| Dead code | `grep` finds no caller of the deleted modules | the full `./ci.sh` run passes |

## Review gate

- No `LocationPicker`, `PlaceCombobox`, `useSearchCandidates`, `searchPlace`, `reverseGeocode`, or `PlaceCandidate` remains in `src`.
- The submit button cannot be enabled while the lookup is not `named`.
- `postListingMappers.ts` stays a set of small pure functions. The label lookup is one helper, not a branch inside `toListingInput`.
- The form renders no free-text place input and no coordinate input.
- The diff touches only the paths in `touches`, plus the deletions listed above.
- `./ci.sh` passes.

## Out of scope

- The buyer panel: C3.
- Egg, price, and contact-note behaviour: unchanged.
- Listing expiry and the database: C1 and C5.

## Verification

```bash
# Run from the repository root.
npx vitest run src/features/listings src/features/location
grep -rn "LocationPicker\|PlaceCombobox\|useSearchCandidates\|searchPlace\|reverseGeocode\|PlaceCandidate\|manualLat" src || echo "no matches"
./ci.sh
```

Expected: the narrow suites pass, the grep prints `no matches`, and `./ci.sh` exits 0.

## Refactor report

- `postListingMappers.ts` (41 lines): nesting 0. `labelFromLookup` is one two-arm ternary. No change.
- `PostListingForm.tsx` (123 lines, was 125): nesting 1 (JSX). The three error-text conditionals share a shape but sit in different wrappers, so no helper was extracted. Trigger: a fourth error field. No change.
- `useSellerGeolocate.ts` (49 lines): the derive shape (loading, then lookup, then named or failed) matches `useCurrentPlace.resolvePlace`. The two use different cancellation: the seller uses a counter, the buyer uses an effect cleanup. Two variants may stay inline under the rule. The shared helper is deferred as a follow-up, not done here. The superseded-lookup guard added `startDerive` (data-design fix, `226bcf1`), one concern each. Nesting 1.
- `PostListing.tsx` (81 lines): `canSubmit` is a two-operand expression. Nesting 2 at most, and the callback was there before. No change.
- `geocodeApi.ts`: reduced from 74 to 32 lines. Deletions only.
- Gate: `./ci.sh @ 226bcf1`, exit 0 (71 files, 289 tests, build). The merged loop head is `735c13e`, and it passes the same gate (see ledger).

## Git workflow

- Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`. The loop branch must already contain C3. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/seller-current-place`.
- Commit the red tests first, then the green change, and the deletions in a separate commit.
- Run the local gate `./ci.sh` on the chapter branch.
- Do not push, and do not open a pull request.
- The chief of staff merges the chapter branch into the loop branch locally, with `git merge --no-ff`.

Commit message for the green change:

```text
feat(listings): post at the device position and town name

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```
