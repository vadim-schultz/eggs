import { useRef } from "react";

import type { PostListingFormState } from "@/features/listings/utils/postListingMappers";
import { reverseMunicipality } from "@/features/location/services/geocodeApi";
import { readPosition } from "@/features/location/services/readPosition";
import type { ConfirmedPin } from "@/features/location/types/place";

type FieldChange = <K extends keyof PostListingFormState>(
  key: K,
  value: PostListingFormState[K],
) => void;

/**
 * Set the pin, then its place: loading first, then named or failed.
 *
 * A result that ``isLatest`` rejects belongs to a superseded derive and is dropped.
 */
async function applyPosition(
  point: ConfirmedPin,
  onFieldChange: FieldChange,
  isLatest: () => boolean,
) {
  onFieldChange("placeLookup", { status: "loading" });
  onFieldChange("pin", point);
  const name = await reverseMunicipality(point).catch(() => null);
  if (!isLatest()) return;
  onFieldChange(
    "placeLookup",
    name ? { status: "named", name } : { status: "failed" },
  );
}

/** Record a new derive. The returned check says whether it is still the latest. */
function startDerive(latest: { current: number }): () => boolean {
  const derive = latest.current + 1;
  latest.current = derive;
  return () => derive === latest.current;
}

/** Returns a handler that sets the post form's place from the browser position. */
export function useSellerGeolocate(onFieldChange: FieldChange) {
  const latestDerive = useRef(0);
  return () =>
    readPosition(
      (point) =>
        void applyPosition(point, onFieldChange, startDerive(latestDerive)),
      () => {},
    );
}
