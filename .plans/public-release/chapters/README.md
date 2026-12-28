# Public release of eierbauer.cc - chapters

Each file is one executable chapter. The scheduling rules are in
[the rollout](../01-rollout.md).

## Chapter list

| ID | Chapter | Depends on | Chapter file |
| --- | --- | --- | --- |
| C1 | Protect public listing data | none | [01-public-listing-data.md](01-public-listing-data.md) |
| C2 | Data retention | C1 | [02-data-retention.md](02-data-retention.md) |
| C3 | Delete and export my data | C1 | [03-account-data.md](03-account-data.md) |
| C4 | Seller declaration | C1 | [04-seller-declaration.md](04-seller-declaration.md) |
| C5 | Legal pages and links | C3, C4, C7, C11 | [05-legal-pages.md](05-legal-pages.md) |
| C6 | Report a listing | C1, C3, C11 | [06-report-listing.md](06-report-listing.md) |
| C7 | Map and place-name provider | C1 | [07-map-and-geocoder.md](07-map-and-geocoder.md) |
| C8 | Compliance documents | C2, C3, C4, C6, C7 | [08-compliance-documents.md](08-compliance-documents.md) |
| C9 | Hosted preparation | C5, C8 | [09-hosted-setup.md](09-hosted-setup.md) |
| C10 | Release | C9 | [10-release.md](10-release.md) |
| C11 | Contact text only after a reservation | C1 | [11-contact-after-reservation.md](11-contact-after-reservation.md) |

## Dependency graph

```text
C1 -> C2
C1 -> C3
C1 -> C4
C1 -> C7
C1 -> C11
C3 -> C6
C11 -> C6
C3 -> C5
C4 -> C5
C11 -> C5
C7 -> C5
C2 -> C8
C4 -> C8
C3 -> C8
C6 -> C8
C7 -> C8
C5 -> C9
C8 -> C9
C9 -> C10
```
