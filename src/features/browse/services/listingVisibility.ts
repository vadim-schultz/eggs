import type { ListingNear } from "@/features/listings/types/listing";

/** Return true when ``listing`` is active, has eggs left, and has not expired at ``now``. */
export function isVisibleListing(listing: ListingNear, now: Date): boolean {
  return (
    listing.status === "active" &&
    listing.egg_count > 0 &&
    Date.parse(listing.expires_at) > now.getTime()
  );
}
