"use client";

import { useSyncExternalStore } from "react";
import { useDrawResults } from "@/hooks/useDrawResults";
import type { DrawResultsState } from "@/lib/contracts";
import type { DrawId, DrawInfo } from "@/lib/domain/types";
import { getDrawInfo, getSeasonDraws } from "@/lib/draws/season";

const DAY_MS = 86_400_000;
export const DEMO_YEAR = 2025;

// The draw picked in the tabs is kept while moving between screens.
let chosen: DrawId | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function chooseDraw(draw: DrawId): void {
  chosen = draw;
  for (const listener of listeners) listener();
}

function defaultDraw(now: number): DrawId {
  const christmas = Date.parse(getDrawInfo("navidad", new Date(now)).drawDate);
  return now > christmas + 2 * DAY_MS ? "nino" : "navidad";
}

export interface Season {
  draw: DrawId;
  info: DrawInfo;
  /** Both draws of the season, for the tabs. */
  draws: DrawInfo[];
  results: DrawResultsState;
  /** The draw has started and its first results are on their way. */
  waiting: boolean;
}

/** The draw on screen and its results. `demo` serves the bundled Navidad 2025 results. */
export function useSeason(now: number, demo = false): Season {
  const picked = useSyncExternalStore(
    subscribe,
    () => chosen,
    () => null,
  );
  const draw: DrawId = demo ? "navidad" : (picked ?? defaultDraw(now));
  const info = getDrawInfo(draw, new Date(now));
  const results = useDrawResults(draw, { demo });

  return {
    draw,
    info: demo ? { ...info, year: DEMO_YEAR } : info,
    draws: getSeasonDraws(new Date(now)),
    results,
    waiting: results.loading && (demo || now >= Date.parse(info.drawDate)),
  };
}
