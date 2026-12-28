import { describe, expect, it } from "vitest";

import { pickMunicipality } from "./municipality";

describe("pickMunicipality", () => {
  it("picks the city, then town, then village, then municipality", () => {
    expect(
      pickMunicipality({
        city: "Lüneburg",
        road: "Am Markt",
        house_number: "3",
        postcode: "21335",
      }),
    ).toBe("Lüneburg");
    expect(pickMunicipality({ town: "Uelzen" })).toBe("Uelzen");
    expect(pickMunicipality({ village: "Bispingen" })).toBe("Bispingen");
    expect(pickMunicipality({ municipality: "Gemeinde X" })).toBe("Gemeinde X");
  });

  it("returns null when no municipality-level field exists", () => {
    expect(
      pickMunicipality({
        road: "Am Markt",
        house_number: "3",
        postcode: "21335",
        suburb: "Nord",
      }),
    ).toBeNull();
  });
});
