"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useDrawResults } from "@/hooks/useDrawResults";
import type { DrawResultsState } from "@/lib/contracts";
import type { DrawInfo, Ticket } from "@/lib/domain/types";
import { pickDefaultDraw, pickTabs } from "@/lib/draws/pick";
import { drawParam, getDrawInfo, getDraws } from "@/lib/draws/season";

export const DEMO_YEAR = 2025;
export const DEMO_DATE = `${DEMO_YEAR}-12-22`;

// The day of the draw that was picked. It is kept while moving between screens.
let chosen: string | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function chooseDraw(date: string): void {
  chosen = date;
  for (const listener of listeners) listener();
}

export interface Season {
  info: DrawInfo;
  /** Every draw that can be picked, oldest first. */
  draws: DrawInfo[];
  /** The few that are always at hand. */
  tabs: DrawInfo[];
  /** Numbers written down for the draw on screen. */
  visible: Ticket[];
  /** How many numbers there are for each day. */
  counts: ReadonlyMap<string, number>;
  results: DrawResultsState;
  /** The draw has started and its first results are on their way. */
  waiting: boolean;
}

/** The draw on screen, its numbers and its results. `demo` serves the bundled Navidad 2025 results. */
export function useSeason(now: number, tickets: Ticket[], demo = false): Season {
  const picked = useSyncExternalStore(
    subscribe,
    () => chosen,
    () => null,
  );
  const draws = useMemo(() => getDraws(new Date(now)), [now]);
  const counts = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const { date } of tickets) byDate.set(date, (byDate.get(date) ?? 0) + 1);
    return byDate;
  }, [tickets]);

  const tabs = useMemo(() => pickTabs(draws, counts, now), [draws, counts, now]);
  const current = draws.find(({ date }) => date === picked) ?? pickDefaultDraw(draws, counts, now);
  const info = demo ? { ...getDrawInfo("navidad", new Date(now)), year: DEMO_YEAR, date: DEMO_DATE } : current;
  const visible = useMemo(() => tickets.filter(({ date }) => date === info.date), [tickets, info.date]);
  const results = useDrawResults(drawParam(info), { demo });

  return {
    info,
    draws,
    tabs,
    visible,
    counts,
    results,
    waiting: results.loading && (demo || now >= Date.parse(info.drawDate)),
  };
}
