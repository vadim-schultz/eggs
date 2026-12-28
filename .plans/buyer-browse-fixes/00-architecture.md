# Buyer and seller live location, expiry, and fixed radius - architecture

This work package changes three things on https://eierbauer.cc/: expired listings must disappear, the buyer search radius is fixed at 5 km, and both the buyer panel and the seller post form use the device position with a town-level name only.

## Purpose

On the live site, expired listings still appear on the map. Clicking one opens "Angebot nicht gefunden." (`listing.notFound`). The buyer panel also offers a radius slider (Umkreis, 5 to 15 km) and a place search (Ort). The seller post form has the same place search.

The owner wants:

1. Expired listings disappear. A listing lasts 24 hours from posting. Its unsold eggs stop counting everywhere, and no count is restored.
2. The search radius is fixed at 5 km. The slider is removed.
3. Buyers and sellers use only their live device position. The Ort row shows a target icon, then the municipality, town, village, or city name. There is no typed place and no manual coordinate entry.

Out of scope:

- The database schema. No new migration in `supabase/migrations/`.
- The reservation and partial-reserve code, the Farmer tab, and map styling.

## Invariants

| ID | Invariant | Enforced by |
| --- | --- | --- |
| I1 | An expired, sold-out, or non-active listing never appears on the buyer map or opens in the detail dialog. | The database predicate in `listings_near` (migration `20261005100000_listing_visibility.sql`, applied by C5); the client guard `isVisibleListing` (C1 tests); the live check (C5). |
| I2 | The buyer search radius is 5000 m and has no UI control. | `BUYER_RADIUS_M` in `src/lib/geo/constants.ts`; the C2 negative test. |
| I3 | Buyers and sellers get their place only from the device position. No text input, no place search, and no manual coordinates appear on the buyer panel or the seller form. | The C3 and C4 negative tests. |
| I4 | The place name is municipality-level only, on both sides. It never shows a street, house number, postcode, or suburb. | `pickMunicipality` tests (C3). |
| I5 | The seller form cannot submit until a position is derived and its name is known. | The C4 negative test on the submit button. |
| I6 | The repository has no schema change, no new npm dependency, and German copy goes only through `src/i18n/strings.de.ts`. | The diff check in each chapter's review gate; `./ci.sh`. |

## Decided

The full decision table is in [gaps-and-decisions.md](gaps-and-decisions.md). These hold for the whole work package:

- **The expired-ads cause is confirmed.** A read-only call to the live `listings_near` on 2026-12-28 returned 9 rows across Germany. All nine had `status` `expired` and a past `expires_at`. The live function has no visibility predicate, so the hosted database has not applied migration `20261005100000`. The repository code is correct. The fix is the database push in C5.
- **The client also guards expiry (C1).** The browser drops expired and sold-out rows. This protects the map if the database drifts again.
- **The radius is a constant.** `BUYER_RADIUS_M = 5000` replaces the slider. This supersedes the 5/10/15 km choice in `.plans/panel-ux/` and the Umkreis slider in `.plans/minimal-panel/`.
- **One component serves both sides.** `CurrentPlace` (C3) renders the target icon and the name for the buyer panel. C4 reuses it in the seller form. Both read the same `PlaceLookup` state.
- **The place name is municipality-level.** A reverse lookup takes the first present value of `city`, `town`, `village`, or `municipality` from Nominatim's `address` object. The listing stores that name as its location label.

## Open

| ID | Question | Default if unanswered |
| --- | --- | --- |
| O1 | Fixed daily expiry time (for example 03:00) instead of 24 hours after posting? See gaps D12. | 24 hours after posting, the existing database default. |
| O2 | Release tag. | `v0.2.0` (see gaps D11). |
