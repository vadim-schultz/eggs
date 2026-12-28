import { afterEach, describe, expect, it, vi } from "vitest";

import { reverseGeocode, reverseMunicipality, searchPlace } from "./geocodeApi";

describe("geocodeApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps a Nominatim result to {label, lat, lng}", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [
        { display_name: "Berlin, Germany", lat: "52.52", lon: "13.405" },
      ],
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchPlace("Berlin");

    expect(results).toEqual([
      { label: "Berlin, Germany", lat: 52.52, lng: 13.405 },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("nominatim.openstreetmap.org/search"),
    );
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("q=Berlin"));
  });

  it("returns an empty array on no results", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [],
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchPlace("a place that does not exist anywhere");

    expect(results).toEqual([]);
  });

  it("reverse geocodes a point to a labelled candidate", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ display_name: "Berlin, Germany" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await reverseGeocode({ lat: 52.52, lng: 13.405 });

    expect(result).toEqual({
      label: "Berlin, Germany",
      lat: 52.52,
      lng: 13.405,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("nominatim.openstreetmap.org/reverse"),
    );
  });

  it("returns null when reverse geocoding fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    expect(await reverseGeocode({ lat: 1, lng: 2 })).toBeNull();
  });

  it("resolves a point to its municipality name with the expected query", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        address: { town: "Uelzen", road: "Hauptstr." },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const name = await reverseMunicipality({ lat: 52.9, lng: 10.56 });

    expect(name).toBe("Uelzen");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("nominatim.openstreetmap.org/reverse"),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("format=jsonv2"),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("addressdetails=1"),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("accept-language=de"),
    );
  });

  it("returns null when the municipality response is not ok", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));

    expect(await reverseMunicipality({ lat: 52.9, lng: 10.56 })).toBeNull();
  });
});
