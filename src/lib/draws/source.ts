import type { DrawId } from "@/lib/domain/types";

import { normalizeTicketNumber } from "./numbers";

/** This source only covers the two big draws. */
type SeasonDrawId = Exclude<DrawId, "nacional">;

/** A full billete is 10 décimos and amounts are euros: euros/billete * 10 = cents/décimo. */
const CENTS_PER_DECIMO_PER_BILLETE_EURO = 10;
const FETCH_TIMEOUT_MS = 8000;
const SOURCE_BASE_URL = "https://api-loteria.pabloclementeperez.com/output/";

export interface SourceStatus {
  year: number;
  /** 0 not started, 1 in progress, 2 finished, 3 official list available, 4 verified. */
  status: number;
}

export interface SourceNumbers {
  /** Only present once the source publishes the new season. */
  year: number | null;
  prizesPerDecimoCents: Record<string, number>;
}

export interface SourceNumbersResponse {
  numbers: SourceNumbers;
  /** ISO timestamp from the Last-Modified header, null when unknown. */
  updatedAt: string | null;
}

/** Every method resolves to null on any failure; none of them throws. */
export interface ResultsSource {
  fetchStatus(draw: SeasonDrawId): Promise<SourceStatus | null>;
  fetchNumbers(draw: SeasonDrawId): Promise<SourceNumbersResponse | null>;
}

function toInteger(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseStatusFile(json: unknown): SourceStatus | null {
  if (!isRecord(json)) return null;
  const year = toInteger(json.year);
  const status = toInteger(json.status);
  if (year === null || status === null) return null;
  return { year, status };
}

export function parseNumbersFile(json: unknown): SourceNumbers | null {
  if (!isRecord(json)) return null;
  const prizesPerDecimoCents: Record<string, number> = {};
  for (const [key, value] of Object.entries(json)) {
    if (!/^\d{1,5}$/.test(key)) continue;
    const euros = toInteger(value);
    const number = normalizeTicketNumber(key);
    if (euros === null || euros <= 0 || number === null) continue;
    const cents = euros * CENTS_PER_DECIMO_PER_BILLETE_EURO;
    if (!Number.isSafeInteger(cents)) continue;
    prizesPerDecimoCents[number] = cents;
  }
  return { year: toInteger(json.year), prizesPerDecimoCents };
}

const FILE_PREFIX: Record<SeasonDrawId, string> = {
  navidad: "LoteriaNavidad",
  nino: "LoteriaElNino",
};

async function fetchJson(
  fileName: string,
  baseUrl: string,
): Promise<{ json: unknown; lastModified: string | null } | null> {
  try {
    const response = await fetch(new URL(fileName, baseUrl), {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    return {
      json: await response.json(),
      lastModified: response.headers.get("last-modified"),
    };
  } catch {
    return null;
  }
}

function toIso(httpDate: string | null): string | null {
  if (!httpDate) return null;
  const time = Date.parse(httpDate);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

export function createHttpSource(baseUrl: string = SOURCE_BASE_URL): ResultsSource {
  return {
    async fetchStatus(draw) {
      const file = await fetchJson(`${FILE_PREFIX[draw]}CurrentStatus.json`, baseUrl);
      return file ? parseStatusFile(file.json) : null;
    },
    async fetchNumbers(draw) {
      const file = await fetchJson(`${FILE_PREFIX[draw]}.json`, baseUrl);
      if (!file) return null;
      const numbers = parseNumbersFile(file.json);
      return numbers ? { numbers, updatedAt: toIso(file.lastModified) } : null;
    },
  };
}
