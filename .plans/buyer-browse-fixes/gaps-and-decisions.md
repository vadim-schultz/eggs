# Buyer and seller live location, expiry, and fixed radius - gaps and decisions

## Decided

| ID | Decision | Reason | Chapters affected |
| --- | --- | --- | --- |
| D1 | The expired-ads cause is the hosted database, not the repository. The live `listings_near` returns expired rows. Apply migration `20261005100000` with `supabase db push`. | Read-only check on 2026-12-28: 9 of 9 rows returned were `status` `expired` with a past `expires_at`. The repository already filters them. | C5 |
| D2 | `browseApi` drops rows that are not active, have zero eggs, or have passed `expires_at`, through a pure predicate `isVisibleListing(row, now)`. | A second line of defence. It protects the map from RPC drift, which has already happened once. | C1 |
| D3 | Radius is `BUYER_RADIUS_M = 5000` in `src/lib/geo/constants.ts`. The slider, its `home.radius.label` string, and the `radiusM` state in `BuyerTab` are removed. | The owner asked for a fixed 5 km with no selector. This supersedes the 5/10/15 km choice in panel-ux and the slider in minimal-panel. | C2 |
| D4 | Buyers and sellers get their place only from the device position. The buyer panel and the seller form drop the place search, the `PlaceCombobox`, `LocationPicker`, `useSearchCandidates`, and any manual coordinate entry. | The owner confirmed that the seller interface mirrors the buyer's: live location only, with a town name, and no direct entry. | C3, C4 |
| D5 | The name shown, and stored as the listing's location label, is the first present value of `city`, `town`, `village`, `municipality` from Nominatim's `address`. The request uses `format=jsonv2&addressdetails=1&accept-language=de`. No road, house number, postcode, or suburb is ever shown or stored. | The owner asked for a municipality, village, town, or city name only. | C3, C4 |
| D6 | The target icon stays beside the name after a successful derive. Clicking it derives again. | The device position can change. | C3, C4 |
| D7 | If the reverse lookup fails after a position is known, the row shows `Ort nicht ermittelbar.` (`location.unavailable`). If the browser denies location, nothing extra is shown, as today. On the seller side the submit button stays disabled until the name is known. | A denial has no name to show. A failed lookup needs visible feedback. A listing without a place name is not postable. | C3, C4 |
| D8 | Each derive sends the device coordinates to `nominatim.openstreetmap.org`. The seller form already does this. No proxy is added. One request runs per user action, which fits the Nominatim usage policy. | Keeps the stack free of a server. The coordinates are the user's own, and the request carries no account data. | C3, C4 |
| D9 | The local gate is `./ci.sh`. The git model writes `./ci.sh all`, but the script takes no arguments and runs lint, format check, typecheck, tests, and build. | Matches the README's documented gate. | C1, C2, C3, C4, C6 |
| D10 | Chapter branches are `feat/buyer-expiry-guard`, `feat/buyer-fixed-radius`, `feat/buyer-current-place`, and `feat/seller-current-place`. The loop branch is `feat/plans-buyer-browse-fixes`. | The git model names chapter and loop branches from the chapter doc. | C1 to C4 |
| D11 | The next version tag is `v0.2.0` unless O2 says otherwise. | The UI and the listing rules change, so this is a minor bump from `0.1.0` in `package.json`. | C6 |
| D12 | A listing lasts 24 hours from posting. This is the existing `expires_at` default (`now() + 24 hours`). Expiry removes the whole listing. The daily `expire_listings` cron stays as status cleanup. | The owner asked for a listing to expire once a day, with no egg tracking. The 24-hour rule already exists. | C1, C5 |
| D13 | When a listing expires, its unsold eggs stop counting in every total. No egg count is restored. | The owner confirmed this default: "nobody actually knows, why should we try to reign in the chaos." | C1, C5 |
| D14 | Reservation and partial-reserve code is out of scope. The owner's remark about counting eggs was read as the expiry rule (D12, D13), not a rewrite of reservations. | Keeps the change small. | all |
| D15 | Deleted in C4 once they have no callers: `LocationPicker/`, `PlaceCombobox/`, `useSearchCandidates.ts`, `searchPlace`, `reverseGeocode`, the `PlaceCandidate` type, and the unused location strings. `ConfirmedPin` stays, because the device position still uses it. | Dead code after the change. | C4 |
| D16 | `src/features/browse/hooks/useListingsNear.test.ts` joins C1's edit list. Its happy-path fixture `[{ id: "listing-1" }]` is not a visible listing, so the C1 guard drops it and the test fails. The fixture becomes a visible `ListingNear` row. The assertion (`toEqual(listings)`) is unchanged. No other chapter touches the hook. | The hook test checks that the RPC result passes through. The guard now changes that result, so the fixture must be a visible row for the test to keep checking pass-through. Found at the C1 gate, not in the plan. | C1 |

## Open

| ID | Question | Owner | Blocks | Default if unanswered |
| --- | --- | --- | --- | --- |
| O1 | Should listings expire at a fixed daily time (for example 03:00) instead of 24 hours after posting? | User | none | 24 hours after posting (D12). |
| O2 | The release tag. | User | C6 | `v0.2.0` (D11). |
| O3 | Run `supabase db push` for the hosted project, or give the assistant a Supabase CLI login with access to the project. The CLI is not installed here, and no login exists. | User | C5, and the final gate | Not run. Expired listings stay visible on the live site until this happens. |
