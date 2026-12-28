# Buyer and seller live location, expiry, and fixed radius - chapters

Read the chapter list top to bottom for the IDs. The run order comes from the dependency graph and the batches in [../01-rollout.md](../01-rollout.md), not from the list.

## Chapter list

| ID | Chapter | Depends on | Chapter file |
| --- | --- | --- | --- |
| C1 | Expiry guard | none | [01-expiry-guard.md](01-expiry-guard.md) |
| C2 | Fixed 5 km radius | none | [02-fixed-radius.md](02-fixed-radius.md) |
| C3 | Current place (buyer) | C2 (order, shared files) | [03-current-place.md](03-current-place.md) |
| C4 | Current place (seller) | C3 (shared component) | [04-seller-current-place.md](04-seller-current-place.md) |
| C5 | Live schema parity | none | [05-live-schema-parity.md](05-live-schema-parity.md) |
| C6 | Release | C1, C2, C3, C4, C5 | [06-release.md](06-release.md) |

## Dependency graph

```text
C2 -> C3 -> C4 -> C6
C1 -> C6
C5 -> C6
```
