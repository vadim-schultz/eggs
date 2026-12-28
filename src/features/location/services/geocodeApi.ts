import type { GeoPoint } from "@/features/browse/types/geo";
import {
  pickMunicipality,
  type NominatimAddress,
} from "@/features/location/services/municipality";
import type {
  ConfirmedPin,
  PlaceCandidate,
} from "@/features/location/types/place";

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

/** Search OpenStreetMap Nominatim for place candidates matching ``query``. */
export async function searchPlace(query: string): Promise<PlaceCandidate[]> {
  if (!query.trim()) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`;
  const response = await fetch(url);
  if (!response.ok) return [];

  const results = (await response.json()) as NominatimResult[];
  return results.map((result) => ({
    label: result.display_name,
    lat: parseFloat(result.lat),
    lng: parseFloat(result.lon),
  }));
}

interface NominatimReverseResult {
  display_name: string;
}

/** Resolve a human-readable place for ``point``, or null when unavailable. */
export async function reverseGeocode(
  point: ConfirmedPin,
): Promise<PlaceCandidate | null> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${point.lat}&lon=${point.lng}`;
  const response = await fetch(url);
  if (!response.ok) return null;

  const result = (await response.json()) as NominatimReverseResult;
  return { label: result.display_name, lat: point.lat, lng: point.lng };
}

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
