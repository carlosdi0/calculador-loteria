import type { DrawInfo } from "@/lib/domain/types";

import { isSpecialDraw } from "./calendar";

const DAY_MS = 86_400_000;

/** A draw with numbers stays on screen this long after it is held. */
const RECENT_MS = 2 * DAY_MS;

/** Navidad and El Niño are bought weeks ahead: they show up early. */
const BIG_DRAW_LEAD_MS = 30 * DAY_MS;

type Counts = ReadonlyMap<string, number>;

const timeOf = (draw: DrawInfo) => Date.parse(draw.drawDate);

/** The draw to open with: the one the person most likely wants to look at. `draws` go oldest first. */
export function pickDefaultDraw(draws: DrawInfo[], counts: Counts, now: number): DrawInfo {
  const past = draws.filter((draw) => timeOf(draw) <= now);
  const upcoming = draws.filter((draw) => timeOf(draw) > now);

  const justHeld = past.findLast((draw) => counts.has(draw.date) && now - timeOf(draw) < RECENT_MS);
  const nextOwn = upcoming.find((draw) => counts.has(draw.date));
  const big = upcoming.find((draw) => draw.draw !== "nacional" && timeOf(draw) - now < BIG_DRAW_LEAD_MS);
  return justHeld ?? nextOwn ?? big ?? upcoming[0] ?? draws[draws.length - 1];
}

/**
 * Up to three draws for the tabs: the last one held (with numbers, if any has),
 * the next one, and the next special, or simply the one after.
 */
export function pickTabs(draws: DrawInfo[], counts: Counts, now: number): DrawInfo[] {
  const past = draws.filter((draw) => timeOf(draw) <= now);
  const [next, ...later] = draws.filter((draw) => timeOf(draw) > now);
  const last = past.findLast((draw) => counts.has(draw.date)) ?? past.at(-1);
  const third =
    later.find((draw) => counts.has(draw.date)) ??
    later.find((draw) => isSpecialDraw(draw) && timeOf(draw) - now < BIG_DRAW_LEAD_MS) ??
    later[0];
  return [last, next, third].filter((draw) => draw !== undefined);
}
