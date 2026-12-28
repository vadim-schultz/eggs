import { describe, expect, it } from "vitest";

import { toCreateListingArgs, toListingInput } from "./postListingMappers";

describe("postListingMappers", () => {
  it("always maps post form unit to each for create listing", () => {
    const input = toListingInput({
      eggCount: 24,
      unit: "dozen",
      priceEuros: "3.50",
      locationQuery: "Berlin",
      placeLookup: { status: "idle" },
      pin: null,
      contactNote: "Hi",
    });

    expect(input.unit).toBe("each");
    expect(input.eggCount).toBe(24);
  });

  it("keeps each when the form already uses each", () => {
    const input = toListingInput({
      eggCount: 10,
      unit: "each",
      priceEuros: "1",
      locationQuery: "Hamburg",
      placeLookup: { status: "idle" },
      pin: null,
      contactNote: "Note",
    });

    expect(input.unit).toBe("each");
  });

  it("converts euros per egg to cents and emits the RPC arg", () => {
    const input = toListingInput({
      eggCount: 10,
      unit: "each",
      priceEuros: "0.35",
      locationQuery: "Hamburg",
      placeLookup: { status: "idle" },
      pin: null,
      contactNote: "Note",
    });

    expect(input.pricePerEggCents).toBe(35);
    const args = toCreateListingArgs(input, {
      lat: 1,
      lng: 2,
    } as Parameters<typeof toCreateListingArgs>[1]);
    expect(args.p_price_per_egg_cents).toBe(35);
  });

  it("takes the location label from a named place lookup", () => {
    const input = toListingInput({
      eggCount: 10,
      unit: "each",
      priceEuros: "1",
      locationQuery: "",
      placeLookup: { status: "named", name: "Uelzen" },
      pin: null,
      contactNote: "Note",
    });

    expect(input.locationLabel).toBe("Uelzen");
  });

  it("gives an empty location label when no name is known", () => {
    const base = {
      eggCount: 10,
      unit: "each" as const,
      priceEuros: "1",
      locationQuery: "Uelzen",
      pin: null,
      contactNote: "Note",
    };
    const lookups = [
      { status: "idle" as const },
      { status: "loading" as const },
      { status: "failed" as const },
    ];

    const labels = lookups.map(
      (placeLookup) => toListingInput({ ...base, placeLookup }).locationLabel,
    );

    expect(labels).toEqual(["", "", ""]);
  });
});
