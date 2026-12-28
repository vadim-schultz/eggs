import { afterEach, describe, expect, it, vi } from "vitest";

import { reverseMunicipality } from "./geocodeApi";

describe("geocodeApi", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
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
