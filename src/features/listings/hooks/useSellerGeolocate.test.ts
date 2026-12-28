import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { reverseMunicipality } from "@/features/location/services/geocodeApi";
import { readPosition } from "@/features/location/services/readPosition";

import { useSellerGeolocate } from "./useSellerGeolocate";

vi.mock("@/features/location/services/readPosition", () => ({
  readPosition: vi.fn(),
}));

vi.mock("@/features/location/services/geocodeApi", () => ({
  reverseMunicipality: vi.fn(),
}));

const readPositionMock = vi.mocked(readPosition);
const reverseMock = vi.mocked(reverseMunicipality);

const UELZEN_POINT = { lat: 52.9, lng: 10.56 };
const BISPINGEN_POINT = { lat: 52.8, lng: 10.27 };

function deferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

type FieldChange = Parameters<typeof useSellerGeolocate>[0];

/** Run the derive handler twice in a row; the device reports Uelzen, then Bispingen. */
function deriveTwice(onFieldChange: Mock<FieldChange>) {
  readPositionMock
    .mockImplementationOnce((onSuccess) => onSuccess(UELZEN_POINT))
    .mockImplementationOnce((onSuccess) => onSuccess(BISPINGEN_POINT));
  const { result } = renderHook(() => useSellerGeolocate(onFieldChange));

  act(() => {
    result.current();
    result.current();
  });
}

/** The place-lookup changes only, in order. */
function lookupChanges(onFieldChange: Mock<FieldChange>): unknown[] {
  return onFieldChange.mock.calls
    .filter(([key]) => key === "placeLookup")
    .map(([, value]) => value);
}

/** Run the derive handler and return the field changes it sends, in order. */
async function deriveFieldChanges(
  expectedCalls: number,
): Promise<unknown[][]> {
  const onFieldChange = vi.fn();
  const { result } = renderHook(() => useSellerGeolocate(onFieldChange));

  act(() => {
    result.current();
  });

  await vi.waitFor(() =>
    expect(onFieldChange).toHaveBeenCalledTimes(expectedCalls),
  );
  return onFieldChange.mock.calls;
}

describe("useSellerGeolocate", () => {
  beforeEach(() => {
    readPositionMock.mockReset();
    reverseMock.mockReset();
    readPositionMock.mockImplementation((onSuccess) => onSuccess(UELZEN_POINT));
  });

  it("derives the pin and a named lookup from the device position", async () => {
    reverseMock.mockResolvedValue("Uelzen");

    const calls = await deriveFieldChanges(3);

    expect(calls).toEqual([
      ["placeLookup", { status: "loading" }],
      ["pin", UELZEN_POINT],
      ["placeLookup", { status: "named", name: "Uelzen" }],
    ]);
    expect(reverseMock).toHaveBeenCalledWith(UELZEN_POINT);
  });

  it("marks the lookup failed and keeps the pin when the reverse lookup fails", async () => {
    reverseMock.mockResolvedValue(null);

    const calls = await deriveFieldChanges(3);

    expect(calls).toEqual([
      ["placeLookup", { status: "loading" }],
      ["pin", UELZEN_POINT],
      ["placeLookup", { status: "failed" }],
    ]);
  });

  it("marks the lookup failed when the reverse lookup rejects", async () => {
    reverseMock.mockRejectedValue(new Error("offline"));

    const calls = await deriveFieldChanges(3);

    expect(calls.at(-1)).toEqual(["placeLookup", { status: "failed" }]);
  });

  it("applies the newest derive when an older lookup resolves later", async () => {
    const older = deferred<string | null>();
    const newer = deferred<string | null>();
    reverseMock
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);
    const onFieldChange = vi.fn<FieldChange>();
    deriveTwice(onFieldChange);

    await act(async () => {
      newer.resolve("Bispingen");
    });
    await act(async () => {
      older.resolve("Uelzen");
    });

    expect(lookupChanges(onFieldChange).at(-1)).toEqual({
      status: "named",
      name: "Bispingen",
    });
  });

  it("does not name the place from an older lookup while a newer one is pending", async () => {
    const older = deferred<string | null>();
    const newer = deferred<string | null>();
    reverseMock
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);
    const onFieldChange = vi.fn<FieldChange>();
    deriveTwice(onFieldChange);

    await act(async () => {
      older.resolve("Uelzen");
    });

    expect(lookupChanges(onFieldChange).at(-1)).toEqual({ status: "loading" });
    expect(onFieldChange).not.toHaveBeenCalledWith("placeLookup", {
      status: "named",
      name: "Uelzen",
    });
  });
});
