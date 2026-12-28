import type { PostListingFormState } from "@/features/listings/utils/postListingMappers";
import { reverseMunicipality } from "@/features/location/services/geocodeApi";
import { readPosition } from "@/features/location/services/readPosition";
import type { ConfirmedPin } from "@/features/location/types/place";

type FieldChange = <K extends keyof PostListingFormState>(
  key: K,
  value: PostListingFormState[K],
) => void;

/** Set the pin, then its place: loading first, then named or failed. */
async function applyPosition(point: ConfirmedPin, onFieldChange: FieldChange) {
  onFieldChange("placeLookup", { status: "loading" });
  onFieldChange("pin", point);
  const name = await reverseMunicipality(point).catch(() => null);
  onFieldChange(
    "placeLookup",
    name ? { status: "named", name } : { status: "failed" },
  );
}

/** Returns a handler that sets the post form's place from the browser position. */
export function useSellerGeolocate(onFieldChange: FieldChange) {
  return () =>
    readPosition(
      (point) => void applyPosition(point, onFieldChange),
      () => {},
    );
}
