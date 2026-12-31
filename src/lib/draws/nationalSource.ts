import { mergeNational, parseComprobarLoteria, parsePlayLoterias, type NationalPrizes } from "./national";
import { comprobarLoteriaUrl, playLoteriasUrl } from "./nationalUrls";

const FETCH_TIMEOUT_MS = 10_000;

/**
 * found         -> both sites have the draw and agree.
 * not_published -> at least one does not have it yet.
 * failed        -> unreachable, changed its page, or they contradict each other.
 */
export type NationalSnapshot =
  | { state: "found"; prizes: NationalPrizes }
  | { state: "not_published" }
  | { state: "failed" };

type Page = { state: "ok"; html: string } | { state: "missing" } | { state: "failed" };

async function fetchPage(url: string): Promise<Page> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (response.status === 404) return { state: "missing" };
    if (!response.ok) {
      console.error(`[national] ${url}: HTTP ${response.status}`, { server: response.headers.get("server") });
      return { state: "failed" };
    }
    return { state: "ok", html: await response.text() };
  } catch (error) {
    console.error(`[national] ${url}: unreachable`, error);
    return { state: "failed" };
  }
}

export async function loadNational(date: string): Promise<NationalSnapshot> {
  const [full, check] = await Promise.all([
    fetchPage(playLoteriasUrl(date)),
    fetchPage(comprobarLoteriaUrl(date)),
  ]);
  if (full.state === "missing" || check.state === "missing") return { state: "not_published" };
  if (full.state === "failed" || check.state === "failed") return { state: "failed" };

  const fullList = parsePlayLoterias(full.html, date);
  const checkList = parseComprobarLoteria(check.html, date);
  const prizes = fullList && checkList && mergeNational(fullList, checkList);
  if (!prizes) {
    console.error(`[national] ${date}: unusable results`, { full: fullList !== null, check: checkList !== null });
    return { state: "failed" };
  }
  return { state: "found", prizes };
}
