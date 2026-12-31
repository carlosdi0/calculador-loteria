import { createHash } from "node:crypto";
import { cacheLife } from "next/cache";

import type {
  DrawId,
  DrawInfo,
  DrawPhase,
  DrawResults,
  DrawStatus,
} from "@/lib/domain/types";

import { getDemoResults } from "./demo";
import { getMainPrizes } from "./mainPrizes";
import { loadNational, type NationalSnapshot } from "./nationalSource";
import { getDrawInfo } from "./season";
import {
  createHttpSource,
  type ResultsSource,
  type SourceNumbers,
  type SourceStatus,
} from "./source";

type SeasonDrawId = Exclude<DrawId, "nacional">;

const NO_PRIZES = { prizesPerDecimoCents: {}, endings: [], mainPrizes: [] };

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
  draw: SeasonDrawId,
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
  draw: SeasonDrawId,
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
    return { ...base, sourceOk: false, ...NO_PRIZES };
  }

  const trusted =
    status.year === info.year &&
    status.status >= STATUS_IN_PROGRESS &&
    numbers !== null &&
    numbers.year === info.year &&
    !isStale(snapshot.updatedAt, info.drawDate);
  if (!trusted) {
    return { ...base, version: `${status.status}-none`, ...NO_PRIZES };
  }

  return {
    ...base,
    phase: status.status >= STATUS_FINISHED ? "finished" : "in_progress",
    version: `${status.status}-${snapshot.prizesHash}`,
    updatedAt: snapshot.updatedAt,
    official: status.status === STATUS_VERIFIED,
    prizesPerDecimoCents: numbers.prizesPerDecimoCents,
    endings: [],
    mainPrizes: getMainPrizes(draw, numbers.prizesPerDecimoCents),
  };
}

const FRESH_SECONDS = 60;
const FAILURE_RETRY_SECONDS = 10;

async function getCachedSnapshot(
  draw: SeasonDrawId,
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

const NATIONAL_RETRY_SECONDS = 300;
const NATIONAL_FINAL_SECONDS = 7 * 86_400;

/** Two small sites run by other people: ask rarely, and hardly ever once a draw is settled. */
async function getCachedNational(date: string): Promise<NationalSnapshot> {
  "use cache";
  const snapshot = await loadNational(date);
  const seconds = snapshot.state === "found" ? NATIONAL_FINAL_SECONDS : NATIONAL_RETRY_SECONDS;
  cacheLife({ stale: 0, revalidate: seconds, expire: seconds * 4 });
  return snapshot;
}

/** Pure: `snapshot` is null when it is too early to ask. */
export function buildNationalResults(
  info: DrawInfo,
  snapshot: NationalSnapshot | null,
  now: Date,
): DrawResults {
  const base: DrawStatus = {
    ...info,
    phase: phaseByClock(info.drawDate, now),
    version: "0-none",
    updatedAt: null,
    official: false,
    sourceOk: snapshot?.state !== "failed",
    demo: false,
  };
  if (snapshot?.state !== "found") return { ...base, ...NO_PRIZES };

  const { decimoCents, prizesPerDecimoCents, endings, mainPrizes } = snapshot.prizes;
  // A wrong price in our calendar would make every prize wrong too.
  if (decimoCents !== info.decimoCents) return { ...base, sourceOk: false, ...NO_PRIZES };

  return {
    ...base,
    phase: "finished",
    version: `n-${hashPrizes(prizesPerDecimoCents)}-${endings.map(({ digits }) => digits).join("")}`,
    prizesPerDecimoCents,
    endings,
    mainPrizes,
  };
}

export async function getDrawResults(
  info: DrawInfo,
  options: { demo?: boolean } = {},
): Promise<DrawResults> {
  const { draw } = info;
  if (options.demo === true) return getDemoResults(draw);
  if (draw === "nacional") {
    const hasStarted = Date.now() >= Date.parse(info.drawDate);
    return buildNationalResults(info, hasStarted ? await getCachedNational(info.date) : null, new Date());
  }
  const snapshot = await getCachedSnapshot(draw);
  // `now` is read outside the cache so the phase never freezes with it.
  return buildDrawResults(draw, snapshot, new Date());
}

export function toDrawStatus(results: DrawResults): DrawStatus {
  return {
    draw: results.draw,
    year: results.year,
    date: results.date,
    drawDate: results.drawDate,
    label: results.label,
    decimoCents: results.decimoCents,
    phase: results.phase,
    version: results.version,
    updatedAt: results.updatedAt,
    official: results.official,
    sourceOk: results.sourceOk,
    demo: results.demo,
  };
}
