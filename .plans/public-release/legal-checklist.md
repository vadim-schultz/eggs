# Public release of eierbauer.cc - legal checklist and findings

This file records what the code showed on 2026-12-28 and what German law
requires. It is not legal advice.

## Findings

I read the code and migrations. I also sent signed-out, count-only requests to
the live database. I read no row content.

| ID | Finding | Evidence | Chapter |
| --- | --- | --- | --- |
| F1 | Anyone with the public key can read every listing: exact position, seller ID, and expired rows | `20260928083955_initial_schema.sql:83`, `listingsApi.ts` `select("*")`, `listings_near` returns `seller_id`, `lat`, `lng`. Live: 10 rows visible signed out, 9 expired | C1 |
| F2 | No imprint, privacy notice, terms, or links | Text search, `AppShellPanel.tsx` has no footer | C5 |
| F3 | No account deletion and no data export | No such code. Cascades from `auth.users` exist | C3 |
| F4 | No report function and no moderation process | `.plans/mvp/00-architecture.md` | C6, C8 |
| F5 | Expired listings and reservations stay forever | `expire_listings()` only changes `status` | C2 |
| F6 | The browser calls public OpenStreetMap servers for tiles and place names | `MapView.tsx`, `geocodeApi.ts` | C7 |
| F7 | A seller makes no declaration about egg rules | Post form, `create_listing` | C4 |
| F8 | A direct link such as `/impressum` probably returns 404 | `wrangler.jsonc` has no `not_found_handling`. Not verified | C5 |
| F9 | Email sign-up is on in the local configuration. The hosted setting is unknown | `supabase/config.toml` | C9 |
| F10 | The Supabase region is not recorded | No file names it | C9 |
| F11 | The dialog does not itself check for a reservation before it shows contact text | `BuyerListingDialog.tsx` renders `ContactReveal` always | C11 |
| F12 | Signed-out callers can probably change any listing's stock. Signed-in users can also change reservations directly. Read from the migrations, not tested live | No migration revokes a function grant. `apply_listing_reserve_inventory` runs as `security definer` with no caller check. `reservation` has direct insert and update policies | C1 |

Good points that stay: fonts are self-hosted, the search found no analytics or
trackers, and the stored place name is only the town.

### The contact text report

The owner saw contact text before reserving. The repository policy blocks
signed-out reads, and the live check returned zero contact rows. The cause is
one of these:

1. The hosted policy differs from the repository. Chapter C9 checks it.
2. The owner looked at an own listing. The seller view shows the text by design.
3. The owner already held a reservation. After a partial reserve, the dialog
   shows the carton picker and no cancel button, together with the text.

C11 fixes cause 3 and makes the dialog enforce the rule.

## Legal requirements

**Basis:** `S` = secondary sources found on 2026-12-28. `K` = general knowledge,
not checked.

| Area | Requirement | Basis | Chapter |
| --- | --- | --- | --- |
| Imprint (§ 5 DDG) | Name, a postal address that accepts legal mail, and email. The duty depends on whether the service is "geschäftsmäßig". Publish it anyway | S | C5 |
| Privacy notice (Art. 13 GDPR) | Operator, purposes, legal bases, recipients, transfers outside the EU, retention, rights, complaint authority. Cover Google sign-in, Supabase, Cloudflare logs, device position, map and place-name servers, and contact text | K | C5 |
| Records (Art. 28, 30, 32, 33 GDPR) | Record of processing, security measures, processor agreements, breach process with a 72-hour limit | K | C8, C9 |
| User rights (Art. 15-21 GDPR) | Access, deletion, export. Answer within one month | K | C3, C8 |
| Browser storage (§ 25 TDDDG) | Storage that the login needs is exempt. No consent banner, if nothing else is stored | K | C10 |
| Terms of use | Operator is not the seller. Seller duties, minimum age, content rules, removal, liability. Terms cannot exclude liability for injury or gross negligence (§ 309 Nr. 7 BGB) | K | C5 |
| Digital Services Act | Contact points (Art. 11, 12), moderation rules (Art. 14), report function (Art. 16), reason for removal (Art. 17), serious crime notice (Art. 18). Art. 19 exempts small firms from some duties. Ask whether it covers the operator | K | C5, C6, C8 |
| Platform tax reporting (PStTG) | Not settled. If it applies, the operator registers with the BZSt, collects seller tax data, and reports. Sellers under 30 sales and under €2,000 per year are exempt from reporting | S | O4 |
| Egg and animal health law | Seller duties. Hobby keepers register with the Veterinäramt. Some offices allow unstamped, ungraded eggs sold at home. Market sales need a producer code. No sale from day 21 after laying | S, local | C4, C5 |
| Map and place names | Nominatim allows 1 request per second for the whole app. OSMF can block heavy tile use | S | C7 |
| Google sign-in | Publish the consent screen. Expect to need a privacy policy URL and a verified domain | K | C10 |
| Other checks | Trademark search for "Eierbauer" (DPMA, EUIPO). The accessibility law (BFSG) probably does not apply. A data protection officer is probably not required (§ 38 BDSG). Ask the liability insurer. Do not link the closed EU dispute platform | K | C9 |

Review this list again if the service gets ads, donations, or commission.

## Sources

- [e-recht24: Impressumspflicht](https://e-recht24.de/artikel/datenschutz/209.html)
- [IHK München: Impressum](https://www.ihk-muenchen.de/ratgeber/recht/internetrecht/impressum/)
- [RP Baden-Württemberg: Vermarktung von Eiern](https://rp.baden-wuerttemberg.de/fileadmin/RP-Internet/Themenportal/Landwirtschaft_und_Fischerei/Agrarmarkt/Eiermarkt/Merkblatt_Vermarktung_von_Eiern_durch_Erzeugerbetriebe.pdf)
- [Bielefeld: Hühnerhaltung](https://www.bielefeld.de/sites/default/files/datei/2021/Merkblatt-Huhnerhaltung.pdf)
- [Lübeck: Hobbyhaltung Geflügel](https://luebeck.de/files/rathaus/verwaltung/unv/Veterin%C3%A4rwesen/2024-05-30-MB-05-351-HL_Hobbyhaltung%20Gefl%C3%BCgel.pdf)
- [PStTG text](https://www.gesetze-im-internet.de/psttg/BJNR273010022.html)
- [Finanzamt NRW: PStTG](https://finanzamt.nrw.de/steuerinfos/unternehmen/plattformen-steuertransparenzgesetz)
- [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/)
- [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
