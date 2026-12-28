---
name: Chapter C3 - Current place (buyer)
overview: "The buyer's Ort row shows a target icon, then the device's municipality name; no place search."
id: C3
depends_on: ["C2"]
touches: ["src/features/location/", "src/features/browse/components/BuyerTab/BuyerSearchRows.tsx", "src/features/browse/containers/BuyerTab*", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C3 - Current place (buyer)

**Depends on:** C2 (shared files) · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

The buyer panel's Ort row shows the target icon. Clicking it derives the device position. The row then shows the municipality, village, town, or city name. If the name lookup fails, the row shows `Ort nicht ermittelbar.`. The buyer panel has no text input and no place search. The seller form is unchanged in this chapter (C4).

## Read first

- [../00-architecture.md](../00-architecture.md): invariants I3 and I4.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D4 to D8.
- [../01-rollout.md](../01-rollout.md): the per-chapter gate.
- The architecture wins if this chapter and the architecture disagree.

## Coordination scope

**Add:**

- `src/features/location/types/placeLookup.ts`: the union `PlaceLookup` = `{ status: "idle" } | { status: "loading" } | { status: "named"; name: string } | { status: "failed" }`.
- `src/features/location/services/municipality.ts`: the `NominatimAddress` interface and `pickMunicipality(address: NominatimAddress): string | null`.
- `src/features/location/hooks/useCurrentPlace.ts`: `useCurrentPlace(point: GeoPoint | null): PlaceLookup`.
- `src/features/location/components/CurrentPlace/CurrentPlace.tsx` and `index.ts`: props `lookup: PlaceLookup` and `onDerive: () => void`.
- Tests next to each new file.

**Edit:**

- `src/features/location/services/geocodeApi.ts`: add `reverseMunicipality(point: GeoPoint): Promise<string | null>`. Leave `reverseGeocode` and `searchPlace` unchanged. C4 removes them.
- `src/features/browse/components/BuyerTab/BuyerSearchRows.tsx`: replace `LocationPicker` with `CurrentPlace`. Props become `lookup` and `onDerive`.
- `src/features/browse/containers/BuyerTab.tsx`: remove `locationQuery`, `manualCenter`, and the `ConfirmedPin` import. Use `const lookup = useCurrentPlace(geoGranted ? geoCenter : null)`.
- `src/features/browse/containers/BuyerTab.test.tsx`: add the new tests.
- `src/i18n/strings.de.ts`: add `"location.unavailable": "Ort nicht ermittelbar."`.

**Do not edit:**

- `LocationPicker/`, `PlaceCombobox/`, `useSearchCandidates.ts`, the seller form, and `useSellerGeolocate.ts`. C4 owns them.
- `BUYER_RADIUS_M` and the expiry guard. C1 and C2 own them.

## Work items

Each loop is one slice with a happy-path test and a negative-path test. Run the narrow suite after every step.

**Loop 1: municipality name from an address.**

1. **Red, happy.** In `municipality.test.ts`, add `picks the city, then town, then village, then municipality`. Assert `pickMunicipality({ city: "Lüneburg", road: "Am Markt", house_number: "3", postcode: "21335" })` is `"Lüneburg"`. Also assert `{ town: "Uelzen" }` gives `"Uelzen"`, `{ village: "Bispingen" }` gives `"Bispingen"`, and `{ municipality: "Gemeinde X" }` gives `"Gemeinde X"`. The module is missing, so the test fails.
2. **Red, negative.** Add `returns null when no municipality-level field exists`. Assert `pickMunicipality({ road: "Am Markt", house_number: "3", postcode: "21335", suburb: "Nord" })` is `null`. The module is missing, so the test fails.
3. **Green.** Implement `pickMunicipality` as a lookup over one ordered constant, `["city", "town", "village", "municipality"]`. Return the first present value, or `null`. Do not write an `if` chain.

**Loop 2: reverse lookup.**

4. **Red, happy.** In `geocodeApi.test.ts`, mock `fetch` to return `{ address: { town: "Uelzen", road: "Hauptstr." } }`. Assert `reverseMunicipality({ lat: 52.9, lng: 10.56 })` resolves to `"Uelzen"`. Assert the URL contains `format=jsonv2`, `addressdetails=1`, and `accept-language=de`. The function is missing, so the test fails.
5. **Red, negative.** Mock `fetch` to return `ok: false`. Assert the result is `null`. The function is missing, so the test fails.
6. **Green.** Implement `reverseMunicipality`. Call `fetch` once, and pass the parsed `address` to `pickMunicipality`.

**Loop 3: the `CurrentPlace` row.**

7. **Red, happy.** In `CurrentPlace.test.tsx`, render with `lookup={{ status: "named", name: "Uelzen" }}`. Assert the text "Uelzen" is visible. Click the button labelled `location.geolocate`, and assert `onDerive` was called once. The component is missing, so the test fails.
8. **Red, negative.** Render with `lookup={{ status: "failed" }}`. Assert the text "Ort nicht ermittelbar." is visible, `queryByRole("textbox")` is `null`, and no street text is shown. The component is missing, so the test fails.
9. **Green.** Render an icon button, then the name for `named`, the failure text for `failed`, and nothing for `idle` or `loading`.

**Loop 4: wire the buyer panel.**

10. **Red, happy.** In `BuyerTab.test.tsx`, mock `reverseMunicipality` to resolve `"Uelzen"`. Click the target icon. Assert the panel shows "Uelzen".
11. **Red, negative.** In the same file, assert `queryByRole("combobox")` is `null` and `queryByPlaceholderText("location.searchPlaceholder")` is `null`. The combobox still renders today, so the test fails.
12. **Green.** Replace `LocationPicker` in `BuyerSearchRows` with `CurrentPlace`. In `BuyerTab`, remove the manual-pin and query state, and call `useCurrentPlace`.

**Refactor, after each loop.** Apply the refactor gate below.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| `pickMunicipality` | `picks the city, then town, then village, then municipality` | `returns null when no municipality-level field exists` |
| `reverseMunicipality` | `resolves to the municipality name with the expected query` | `returns null when the response is not ok` |
| `CurrentPlace` | `shows the name and calls onDerive from the icon` | `shows the failure text and no text input` |
| `BuyerTab` | `shows the municipality name after a derive` | `renders no combobox and no place search` |

## Review gate

- `pickMunicipality` is a lookup over one ordered list, not an `if` chain.
- No street, house number, postcode, or suburb appears in any buyer-panel string or DOM node.
- `useCurrentPlace` depends on the point object, not on `lat` and `lng`. A re-derive at the same spot must run the lookup again. It also cancels a stale lookup on change or unmount.
- `BuyerTab.tsx` has no `ConfirmedPin` or place-search state left.
- `LocationPicker`, `PlaceCombobox`, `useSearchCandidates`, and `useSellerGeolocate` are unchanged.
- The diff touches only the paths in `touches`.
- `./ci.sh` passes.

## Out of scope

- The seller form and its place-search removal: C4.
- Deleting `searchPlace`, `reverseGeocode`, and the unused components: C4 (D15).
- Permission-denied feedback: nothing extra is shown (D7).

## Verification

```bash
# Run from the repository root.
npx vitest run src/features/location src/features/browse
grep -rn "searchPlaceholder\|locationQuery\|manualCenter" src/features/browse || echo "no matches"
./ci.sh
```

Expected: the narrow suites pass, the grep prints `no matches`, and `./ci.sh` exits 0.

## Refactor report

- `municipality.ts` (25 lines): nesting 0. `pickMunicipality` stays a lookup over the ordered `MUNICIPALITY_KEYS`. Split a nested chained call into a names step and a `find` step (`2ddf167`).
- `geocodeApi.ts` (74 lines, module): `reverseMunicipality` at nesting 1. Extracted `municipalityUrl` for the 8-line URL build (`e99a5b9`).
- `CurrentPlace.tsx` (54 lines): the three-arm `PlaceName` became one named view per status and a status-keyed record `PLACE_VIEWS`, which dispatches with no `if`, `else`, or `switch` (`3bbdedc`). One two-arm narrowing ternary remains in `renderNamed`. TypeScript needs it, because a union value cannot be passed to a record of narrowed views.
- `useCurrentPlace.ts` (53 lines): nesting 1. Two arms: the null guard and the name ternary, plus the settle guard. `resolvePlace` body is about 13 lines, above the 5-line aim. No change.
- `BuyerSearchRows.tsx` (20 lines, was 33): no change.
- `BuyerTab.tsx` (64 lines, was 86): nesting 1. No change.
- Accepted limit: the unmount test in `useCurrentPlace.test.ts` cannot fail, because React 19 drops the update silently. The cleanup stays.
- Gate: `./ci.sh @ b867f53`, exit 0 (72 files, 289 tests, build).

## Git workflow

- Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`. The loop branch must already contain C2. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/buyer-current-place`.
- Commit the red tests first, then the green change.
- Run the local gate `./ci.sh` on the chapter branch.
- Do not push, and do not open a pull request.
- The chief of staff merges the chapter branch into the loop branch locally, with `git merge --no-ff`.

Commit message for the green change:

```text
feat(browse): show the device municipality in the buyer panel

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```
