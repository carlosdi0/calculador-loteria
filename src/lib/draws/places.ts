import type { DrawId } from "@/lib/domain/types";

/**
 * Where the main prizes were sold. The results source does not say, so this is
 * written by hand from the press; a number without places just shows none.
 */
const PLACES: Record<string, Record<string, string>> = {
  "navidad-2026": {
    "65539": "Benavente (Zamora)",
    "63042": "Madrid, Ourense, Xinzo de Limia y más sitios",
    "11076": "Aranda de Duero, Cádiz, Málaga y Plasencia",
    "42599": "Cuenca y Talavera de la Reina",
    "41078": "Benavente, Dénia, Manises, Sagunto, Santa Pola y muchos más sitios",
    "83256": "Murcia, Madrid, A Coruña, Toledo, Elche y más sitios",
    "46081": "Madrid, Jerez de la Frontera, Logroño y más sitios",
    "80438": "Baza (Granada)",
    "94529": "Granollers, La Ràpita y más sitios",
    "91256": "Valladolid y Ourense",
    "09445": "Berriz, Madrid, la provincia de Cádiz y más sitios",
    "54028": "Ripollet y Reus",
    "68127": "Madrid y más sitios",
  },
};

export function getPlaces(draw: DrawId, year: number, number: string): string | null {
  return PLACES[`${draw}-${year}`]?.[number] ?? null;
}
