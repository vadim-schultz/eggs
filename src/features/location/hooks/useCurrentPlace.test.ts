import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { reverseMunicipality } from "@/features/location/services/geocodeApi";

import { useCurrentPlace } from "./useCurrentPlace";

vi.mock("@/features/location/services/geocodeApi", () => ({
  reverseMunicipality: vi.fn(),
}));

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

describe("useCurrentPlace", () => {
  beforeEach(() => {
    reverseMock.mockReset();
  });

  it("names the place for a point", async () => {
    reverseMock.mockResolvedValue("Uelzen");

    const { result } = renderHook(() => useCurrentPlace(UELZEN_POINT));

    await waitFor(() =>
      expect(result.current).toEqual({ status: "named", name: "Uelzen" }),
    );
    expect(reverseMock).toHaveBeenCalledWith(UELZEN_POINT);
  });

  it("is idle and runs no lookup without a point", () => {
    const { result } = renderHook(() => useCurrentPlace(null));

    expect(result.current).toEqual({ status: "idle" });
    expect(reverseMock).not.toHaveBeenCalled();
  });

  it("fails when the lookup returns no name", async () => {
    reverseMock.mockResolvedValue(null);

    const { result } = renderHook(() => useCurrentPlace(UELZEN_POINT));

    await waitFor(() => expect(result.current).toEqual({ status: "failed" }));
  });

  it("fails when the lookup rejects", async () => {
    reverseMock.mockRejectedValue(new Error("offline"));

    const { result } = renderHook(() => useCurrentPlace(UELZEN_POINT));

    await waitFor(() => expect(result.current).toEqual({ status: "failed" }));
  });

  it("runs the lookup again for a new point object at the same spot", async () => {
    reverseMock.mockResolvedValue("Uelzen");

    const { rerender } = renderHook(({ point }) => useCurrentPlace(point), {
      initialProps: { point: { lat: 52.9, lng: 10.56 } },
    });
    await waitFor(() => expect(reverseMock).toHaveBeenCalledTimes(1));

    rerender({ point: { lat: 52.9, lng: 10.56 } });

    await waitFor(() => expect(reverseMock).toHaveBeenCalledTimes(2));
  });

  it("keeps the lookup when a re-render passes the same point object", async () => {
    reverseMock.mockResolvedValue("Uelzen");

    const { rerender } = renderHook(({ point }) => useCurrentPlace(point), {
      initialProps: { point: UELZEN_POINT },
    });
    await waitFor(() => expect(reverseMock).toHaveBeenCalledTimes(1));

    rerender({ point: UELZEN_POINT });

    expect(reverseMock).toHaveBeenCalledTimes(1);
  });

  it("ignores a stale lookup after the point changes", async () => {
    const first = deferred<string | null>();
    const second = deferred<string | null>();
    reverseMock
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const { result, rerender } = renderHook(
      ({ point }) => useCurrentPlace(point),
      { initialProps: { point: UELZEN_POINT } },
    );
    rerender({ point: BISPINGEN_POINT });

    await act(async () => {
      second.resolve("Bispingen");
    });
    await act(async () => {
      first.resolve("Uelzen");
    });

    expect(result.current).toEqual({ status: "named", name: "Bispingen" });
  });

  it("drops a pending lookup after unmount", async () => {
    const pending = deferred<string | null>();
    reverseMock.mockReturnValueOnce(pending.promise);

    const { unmount } = renderHook(() => useCurrentPlace(UELZEN_POINT));
    unmount();

    await act(async () => {
      pending.resolve("Uelzen");
    });

    expect(reverseMock).toHaveBeenCalledTimes(1);
  });
});
