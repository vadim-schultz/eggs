import { useEffect, useState } from "react";

import type { GeoPoint } from "@/features/browse/types/geo";
import { reverseMunicipality } from "@/features/location/services/geocodeApi";
import type { PlaceLookup } from "@/features/location/types/placeLookup";

const IDLE: PlaceLookup = { status: "idle" };

/**
 * Name the municipality at ``point``.
 *
 * Each new point object runs a lookup, so a re-derive at the same spot
 * looks up again. A result for an earlier point is dropped.
 */
export function useCurrentPlace(point: GeoPoint | null): PlaceLookup {
  const [lookup, setLookup] = useState<PlaceLookup>(IDLE);

  useEffect(() => {
    if (!point) {
      setLookup(IDLE);
      return;
    }
    return resolvePlace(point, setLookup);
  }, [point]);

  return lookup;
}

/** Look up ``point`` and report each state. The returned function cancels the report. */
function resolvePlace(
  point: GeoPoint,
  report: (lookup: PlaceLookup) => void,
): () => void {
  let current = true;
  const settle = (lookup: PlaceLookup) => {
    if (current) report(lookup);
  };

  settle({ status: "loading" });
  reverseMunicipality(point).then(
    (name) => settle(placeFromName(name)),
    () => settle({ status: "failed" }),
  );

  return () => {
    current = false;
  };
}

/** Map a looked-up municipality name to a lookup state. */
function placeFromName(name: string | null): PlaceLookup {
  return name ? { status: "named", name } : { status: "failed" };
}
