import type { GeoPoint } from "@/features/browse/types/geo";
import {
  pickMunicipality,
  type NominatimAddress,
} from "@/features/location/services/municipality";

interface NominatimMunicipalityResult {
  address?: NominatimAddress;
}

/** Build the reverse URL that returns the structured ``address`` for ``point``. */
function municipalityUrl(point: GeoPoint): string {
  const query = new URLSearchParams({
    format: "jsonv2",
    addressdetails: "1",
    "accept-language": "de",
    lat: String(point.lat),
    lon: String(point.lng),
  });
  return `https://nominatim.openstreetmap.org/reverse?${query.toString()}`;
}

/** Resolve the municipality-level name for ``point``, or null when none is known. */
export async function reverseMunicipality(
  point: GeoPoint,
): Promise<string | null> {
  const response = await fetch(municipalityUrl(point));
  if (!response.ok) return null;

  const result = (await response.json()) as NominatimMunicipalityResult;
  return pickMunicipality(result.address ?? {});
}
