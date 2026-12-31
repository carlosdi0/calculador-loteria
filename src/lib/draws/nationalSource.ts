import { buildNational, parseComprobarLoteria, type NationalPrizes } from "./national";
import { comprobarLoteriaUrl } from "./nationalUrls";
import type { PrizeTable } from "./prizeTables";

const FETCH_TIMEOUT_MS = 10_000;

/** failed -> unreachable, changed its page, or it does not fit the prize table. */
export type NationalSnapshot =
  | { state: "found"; prizes: NationalPrizes }
  | { state: "not_published" }
  | { state: "failed" };

export async function loadNational(date: string, table: PrizeTable): Promise<NationalSnapshot> {
  const url = comprobarLoteriaUrl(date);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (response.status === 404) return { state: "not_published" };
    if (!response.ok) {
      console.error(`[national] ${url}: HTTP ${response.status}`);
      return { state: "failed" };
    }
    const list = parseComprobarLoteria(await response.text(), date);
    const prizes = list && buildNational(list, table);
    if (prizes) return { state: "found", prizes };
    console.error(`[national] ${url}: ${list ? "does not fit the prize table" : "page not understood"}`);
  } catch (error) {
    console.error(`[national] ${url}: unreachable`, error);
  }
  return { state: "failed" };
}
