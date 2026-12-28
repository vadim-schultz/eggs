/** Fields of a Nominatim ``address`` object that this app reads. */
export interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  road?: string;
  house_number?: string;
  postcode?: string;
  suburb?: string;
}

/** Municipality-level keys, most specific first. Street-level keys never appear here. */
const MUNICIPALITY_KEYS = [
  "city",
  "town",
  "village",
  "municipality",
] as const satisfies readonly (keyof NominatimAddress)[];

/** Return the first municipality-level name in ``address``, or null when none exists. */
export function pickMunicipality(address: NominatimAddress): string | null {
  const names = MUNICIPALITY_KEYS.map((key) => address[key]);
  return names.find((name): name is string => Boolean(name)) ?? null;
}
