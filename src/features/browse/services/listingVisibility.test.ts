import { describe, expect, it } from "vitest";

import type { ListingNear } from "@/features/listings/types/listing";

import { isVisibleListing } from "./listingVisibility";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const now = new Date("2026-12-28T12:00:00Z");

const activeListing: ListingNear = {
  id: "listing-1",
  seller_id: "seller-1",
  egg_count: 6,
  unit: "dozen",
  price_per_egg_cents: 50,
  currency: "EUR",
  location_label: "Berlin",
  note: null,
  status: "active",
  created_at: "2026-12-28T11:00:00Z",
  expires_at: new Date(now.getTime() + HOUR_MS).toISOString(),
  lat: 52.52,
  lng: 13.405,
};

function withOverrides(overrides: Partial<ListingNear>): ListingNear {
  return { ...activeListing, ...overrides };
}

describe("isVisibleListing", () => {
  it("accepts an active listing with eggs that expires later", () => {
    expect(isVisibleListing(activeListing, now)).toBe(true);
  });

  it("rejects expired, sold-out, and non-active listings", () => {
    const expired = withOverrides({
      expires_at: new Date(now.getTime() - MINUTE_MS).toISOString(),
    });
    const soldOut = withOverrides({ egg_count: 0 });
    const reserved = withOverrides({ status: "reserved" });

    expect(isVisibleListing(expired, now)).toBe(false);
    expect(isVisibleListing(soldOut, now)).toBe(false);
    expect(isVisibleListing(reserved, now)).toBe(false);
  });
});
