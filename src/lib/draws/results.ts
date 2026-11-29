import { createHash } from "node:crypto";
import { cacheLife } from "next/cache";

import type {
  DrawId,
  DrawPhase,
  DrawResults,
  DrawStatus,
} from "@/lib/domain/types";

import { getDemoResults } from "./demo";
import { getDrawInfo } from "./season";
import {
  createHttpSource,
  type ResultsSource,
  type SourceNumbers,
  type SourceStatus,
} from "./source";

const STATUS_IN_PROGRESS = 1;
const STATUS_FINISHED = 2;
const STATUS_VERIFIED = 4;

/** What one fetch of the source yields. Plain JSON so it can live in the cache. */
export interface SourceSnapshot {
  status: SourceStatus | null;
  numbers: SourceNumbers | null;
  updatedAt: string | null;
  /** Hash of the prize list, computed once per fetch instead of per request. */
  prizesHash: string;
}

function hashPrizes(prizes: Record<string, number>): string {
  const hash = createHash("sha1");
  for (const [number, cents] of Object.entries(prizes)) {
    hash.update(`${number}:${cents};`);
  }
  return hash.digest("hex").slice(0, 12);
}

export async function loadSnapshot(
  source: ResultsSource,
  draw: DrawId,
): Promise<SourceSnapshot> {
  const status = await source.fetchStatus(draw);
  const needsNumbers = status !== null && status.status >= STATUS_IN_PROGRESS;
  const numbersResponse = needsNumbers ? await source.fetchNumbers(draw) : null;
  return {
    status,
    numbers: numbersResponse?.numbers ?? null,
    updatedAt: numbersResponse?.updatedAt ?? null,
    prizesHash: numbersResponse
      ? hashPrizes(numbersResponse.numbers.prizesPerDecimoCents)
      : "none",
  };
}

/** The source says the draw has started but its prize list could not be read. */
function isMissingNumbers(snapshot: SourceSnapshot): boolean {
  return (
    snapshot.status !== null &&
    snapshot.status.status >= STATUS_IN_PROGRESS &&
    snapshot.numbers === null
  );
}

function phaseByClock(drawDate: string, now: Date): DrawPhase {
  return now.getTime() >= Date.parse(drawDate) ? "awaiting_data" : "upcoming";
}

/** Hours before the draw start after which a numbers file can belong to this season. */
const STALE_MARGIN_MS = 9 * 60 * 60 * 1000;

function isStale(updatedAt: string | null, drawDate: string): boolean {
  if (!updatedAt) return false;
  return Date.parse(updatedAt) < Date.parse(drawDate) - STALE_MARGIN_MS;
}

/** Pure: decides what to serve from a snapshot and the current time. */
export function buildDrawResults(
  draw: DrawId,
  snapshot: SourceSnapshot,
  now: Date,
): DrawResults {
  const info = getDrawInfo(draw, now);
  const base: DrawStatus = {
    ...info,
    phase: phaseByClock(info.drawDate, now),
    version: "0-none",
    updatedAt: null,
    official: false,
    sourceOk: true,
    demo: false,
  };

  const { status, numbers } = snapshot;
  if (!status || isMissingNumbers(snapshot)) {
    return { ...base, sourceOk: false, prizesPerDecimoCents: {} };
  }

  const trusted =
    status.year === info.year &&
    status.status >= STATUS_IN_PROGRESS &&
    numbers !== null &&
    numbers.year === info.year &&
    !isStale(snapshot.updatedAt, info.drawDate);
  if (!trusted) {
    return { ...base, version: `${status.status}-none`, prizesPerDecimoCents: {} };
  }

  return {
    ...base,
    phase: status.status >= STATUS_FINISHED ? "finished" : "in_progress",
    version: `${status.status}-${snapshot.prizesHash}`,
    updatedAt: snapshot.updatedAt,
    official: status.status === STATUS_VERIFIED,
    prizesPerDecimoCents: numbers.prizesPerDecimoCents,
  };
}

const FRESH_SECONDS = 60;
const FAILURE_RETRY_SECONDS = 10;

async function getCachedSnapshot(
  draw: DrawId,
): Promise<SourceSnapshot> {
  "use cache";
  const snapshot = await loadSnapshot(createHttpSource(), draw);
  const failed = snapshot.status === null || isMissingNumbers(snapshot);
  // A failure must not stick: let it go stale quickly so the next request retries.
  cacheLife({
    stale: 0,
    revalidate: failed ? FAILURE_RETRY_SECONDS : FRESH_SECONDS,
    expire: 300,
  });
  return snapshot;
}

export async function getDrawResults(
  draw: DrawId,
  options: { demo?: boolean } = {},
): Promise<DrawResults> {
  if (options.demo === true) return getDemoResults(draw);
  const snapshot = await getCachedSnapshot(draw);
  // `now` is read outside the cache so the phase never freezes with it.
  return buildDrawResults(draw, snapshot, new Date());
}

export function toDrawStatus(results: DrawResults): DrawStatus {
  return {
    draw: results.draw,
    year: results.year,
    drawDate: results.drawDate,
    label: results.label,
    phase: results.phase,
    version: results.version,
    updatedAt: results.updatedAt,
    official: results.official,
    sourceOk: results.sourceOk,
    demo: results.demo,
  };
}
