---
name: Chapter C2 - Fixed 5 km radius
overview: "The buyer search radius is a 5 km constant; the Umkreis slider and its label are removed."
id: C2
depends_on: []
touches: ["src/features/browse/components/BuyerTab/", "src/features/browse/containers/BuyerTab*", "src/lib/geo/constants.ts", "src/i18n/strings.de.ts"]
execution: chapter-implementer
isProject: false
---

# C2 - Fixed 5 km radius

**Depends on:** none · **Architecture:** [../00-architecture.md](../00-architecture.md) · **Rollout:** [../01-rollout.md](../01-rollout.md)

## Goal

After this chapter, the buyer map always searches within `BUYER_RADIUS_M` (5000 m). No control on the buyer panel changes the radius, and the text "Umkreis" does not appear.

## Read first

- [../00-architecture.md](../00-architecture.md): invariant I2 and the radius decision.
- [../gaps-and-decisions.md](../gaps-and-decisions.md): D3.
- [../01-rollout.md](../01-rollout.md): the per-chapter gate.
- The architecture wins if this chapter and the architecture disagree.

## Coordination scope

**Add:**

- None.

**Edit:**

- `src/lib/geo/constants.ts`: add `export const BUYER_RADIUS_M = 5000;`.
- `src/features/browse/components/BuyerTab/index.ts`: remove the `RadiusSlider` export.
- `src/features/browse/components/BuyerTab/BuyerSearchRows.tsx`: remove the radius row and its props (`radiusM`, `onRadiusChange`). Keep the location props, which C3 replaces.
- `src/features/browse/containers/BuyerTab.tsx`: replace `DEFAULT_RADIUS_M` and the `radiusM` state with `BUYER_RADIUS_M`. Pass `BUYER_RADIUS_M` to `useListingsNear` and to `usePublishBackgroundMap`.
- `src/features/browse/containers/BuyerTab.test.tsx`: add the new tests.
- `src/i18n/strings.de.ts`: remove `"home.radius.label"`.

**Delete:**

- `src/features/browse/components/BuyerTab/RadiusSlider.tsx`.

**Do not edit:**

- `src/components/ui/SliderWithValue.tsx`. `EggAmountControl` still uses it.
- `src/features/shell/context/backgroundMap.tsx`. Its default `radiusM: 5000` already matches.
- `src/features/location/`. Owned by C3.
- `src/features/browse/services/` and `listingVisibility.ts`. Owned by C1.

## Work items

1. **Red, happy path.** In `BuyerTab.test.tsx`, mock `useListingsNear` and add `searches within the fixed 5 km radius`. Import `BUYER_RADIUS_M` from `@/lib/geo/constants`, which does not exist yet. Assert the mock was called with `(expect.anything(), BUYER_RADIUS_M)`. The import fails, so the test fails.
2. **Red, negative path.** In the same file, add `renders no radius control or Umkreis label`. Render `BuyerTab` and assert `queryByRole("slider")` is `null` and `queryByText("Umkreis")` is `null`. Today the slider renders, so the test fails.
3. Run `npx vitest run src/features/browse/containers/BuyerTab.test.tsx`. Confirm both tests fail for the right reason: a missing export and a present slider.
4. **Green.** Add `BUYER_RADIUS_M` to `constants.ts`. Delete `RadiusSlider.tsx` and its export. Remove the row from `BuyerSearchRows` and its two props. In `BuyerTab`, delete `DEFAULT_RADIUS_M`, the `radiusM` state, and the `setRadiusM` prop. Remove `home.radius.label` from `strings.de.ts`. Re-run the narrow suite until it passes.
5. **Refactor.** See the refactor gate below.

## Tests or document checks

| Check | Happy path | Negative path |
| --- | --- | --- |
| BuyerTab radius | `searches within the fixed 5 km radius` | `renders no radius control or Umkreis label` |
| Strings | `./ci.sh` (typecheck) passes with the key removed | `grep -rn "home.radius" src` returns no match |

## Review gate

- `BUYER_RADIUS_M` is the only radius value in the buyer path. No `5000` literal remains in `BuyerTab.tsx`.
- `BuyerSearchRows` takes no radius props after the change.
- `RadiusSlider.tsx` is deleted, not left as an unused file.
- The diff touches only the paths in `touches`.
- `./ci.sh` passes.

## Out of scope

- Location props and the place search: C3.
- Map styling and the radius circle appearance: unchanged.
- `SliderWithValue`: kept for the seller form.

## Verification

```bash
# Run from the repository root.
npx vitest run src/features/browse/containers/BuyerTab.test.tsx
grep -rn "RadiusSlider\|home.radius\|DEFAULT_RADIUS_M" src || echo "no matches"
./ci.sh
```

Expected: the BuyerTab tests pass. The grep prints `no matches`. `./ci.sh` exits 0.

## Refactor report

- `BuyerSearchRows.tsx` (33 lines): Lazy Element, a fragment around one row left over from the two-row layout. Removed in `d598d25`.
- `BuyerTab.tsx` (85 lines; component body 69 lines): no radius-only state remains. The remaining `useState` calls (`manualCenter`, `locationQuery`, `selectedId`) belong to the location row that C3 replaces, or to selection. Observed Long Function in the component body, not split here. C3 edits this file next, so revisit it there.
- `constants.ts` (19 lines): no smell.
- Gate: `./ci.sh @ 40e7161`, exit 0 (68 files, 270 tests, build).

## Git workflow

- Check out the loop branch with `git checkout feat/plans-buyer-browse-fixes`. Pull it only when it tracks an upstream.
- Create the chapter branch with `git checkout -b feat/buyer-fixed-radius`.
- Commit the red tests first, then the green change.
- Run the local gate `./ci.sh` on the chapter branch.
- Do not push, and do not open a pull request.
- The chief of staff merges the chapter branch into the loop branch locally, with `git merge --no-ff`.

Commit message for the green change:

```text
feat(browse): fix the buyer search radius at 5 km

Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>
```
