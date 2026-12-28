import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ListingNear } from "@/features/listings/types/listing";

import { fetchListingsNear } from "./browseApi";

const { rpcMock } = vi.hoisted(() => ({ rpcMock: vi.fn() }));

vi.mock("@/lib/supabaseClient", () => ({
  supabase: { rpc: rpcMock },
}));

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const center = { lat: 52.52, lng: 13.405 };

describe("browseApi", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("calls listings_near with the given center and radius", async () => {
    const listings = [listingRow({ id: "listing-1" })];
    rpcMock.mockResolvedValue({ data: listings, error: null });

    const result = await fetchListingsNear(center, 15000);

    expect(rpcMock).toHaveBeenCalledWith("listings_near", {
      p_lat: 52.52,
      p_lng: 13.405,
      p_radius_m: 15000,
    });
    expect(result).toEqual({ listings });
  });

  it("returns error when the RPC fails and drops the payload", async () => {
    rpcMock.mockResolvedValue({
      data: [{ id: "stale-success" }],
      error: { message: "fail" },
    });

    const result = await fetchListingsNear(center, 15000);

    expect(result).toEqual({ error: true });
  });

  it("drops rows the RPC returns after they expired", async () => {
    const valid = listingRow({
      id: "valid",
      expires_at: new Date(Date.now() + HOUR_MS).toISOString(),
    });
    const expired = listingRow({
      id: "expired",
      expires_at: new Date(Date.now() - MINUTE_MS).toISOString(),
    });
    rpcMock.mockResolvedValue({ data: [valid, expired], error: null });

    const result = await fetchListingsNear(center, 5000);

    expect(result).toEqual({ listings: [valid] });
  });
});

function listingRow(overrides: Partial<ListingNear>): ListingNear {
  return {
    id: "listing-1",
    seller_id: "seller-1",
    egg_count: 6,
    unit: "dozen",
    price_per_egg_cents: 50,
    currency: "EUR",
    location_label: "Berlin",
    note: null,
    status: "active",
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + HOUR_MS).toISOString(),
    lat: 52.52,
    lng: 13.405,
    ...overrides,
  };
}
