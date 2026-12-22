import type { DrawId } from "@/lib/domain/types";

/**
 * Where the main prizes were sold. The results source does not say, so this is
 * written by hand from the press; a number without places just shows none.
 */
const PLACES: Record<string, Record<string, string>> = {
  "navidad-2026": {
    "46081": "Madrid, Jerez de la Frontera, Logroño y más sitios",
    "94529": "Granollers, La Ràpita y más sitios",
  },
};

export function getPlaces(draw: DrawId, year: number, number: string): string | null {
  return PLACES[`${draw}-${year}`]?.[number] ?? null;
}
