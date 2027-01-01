import type { DrawInfo, MainPrize } from "@/lib/domain/types";

import { madridInstant } from "./madrid";
import {
  SATURDAY_TABLE,
  SPECIAL_130_TABLE,
  SPECIAL_150_TABLE,
  THURSDAY_TABLE,
  type PrizeTable,
} from "./prizeTables";

/**
 * Lotería Nacional draws other than Navidad and El Niño. SELAE publishes them
 * one quarter at a time, and specials move or replace the Saturday draw, so
 * they cannot be worked out: extend this file when a new quarter comes out.
 */
export const FIRST_DAY = "2026-10-01";
/** Which draw of its year is the one of FIRST_DAY. Change both together. */
export const FIRST_SEQUENCE = 79;
export const CALENDAR_END = "2027-03-31";

interface Programme {
  time: string;
  decimoCents: number;
  main: { tierId: string; cents: number }[];
  /** Absent until SELAE publishes it: without it the prizes cannot be worked out. */
  table?: PrizeTable;
}

const euros = (amount: number) => amount * 100;

const withTable = (time: string, table: PrizeTable): Programme => ({
  time,
  decimoCents: table.decimoCents,
  main: table.main,
  table,
});
const withoutTable = (time: string, decimoCents: number, firstCents: number): Programme => ({
  time,
  decimoCents,
  main: [{ tierId: "primero", cents: firstCents }],
});

const THURSDAY = withTable("21:00", THURSDAY_TABLE);
const SATURDAY = withTable("13:00", SATURDAY_TABLE);

/** Ordinary Saturdays that have no draw. */
const NO_DRAW = new Set([
  "2026-10-10",
  "2026-12-05",
  "2026-12-19",
  "2026-12-26",
  "2027-01-02",
  "2027-01-09",
  "2027-02-13",
]);

/** Public holidays with the Thursday draw moved forward. */
const EARLY_THURSDAYS: Record<string, string> = {
  "2026-12-24": "19:00",
  "2026-12-31": "19:00",
};

const SPECIALS: Record<string, Programme & { label: string }> = {
  "2026-10-12": { label: "Extraordinario del Día de la Hispanidad", ...withTable("13:00", SPECIAL_130_TABLE) },
  "2026-11-07": { label: "Extraordinario de La Cultura", ...withTable("13:00", SPECIAL_150_TABLE) },
  "2026-12-06": { label: "Extraordinario de la Constitución", ...withTable("13:00", SPECIAL_130_TABLE) },
  "2027-01-16": {
    label: "Extraordinario 80 aniversario de La Quiniela",
    ...withoutTable("13:00", euros(15), euros(150_000)),
  },
  "2027-01-23": { label: "Especial Niños de San Ildefonso", ...withoutTable("13:00", euros(12), euros(100_000)) },
  "2027-02-14": { label: "Extraordinario de San Valentín", ...withoutTable("21:00", euros(15), euros(130_000)) },
  "2027-03-20": { label: "Extraordinario del Día del Padre", ...withoutTable("13:00", euros(15), euros(130_000)) },
};

const DAY_MS = 86_400_000;
const THURSDAY_INDEX = 4;
const SATURDAY_INDEX = 6;

function programmeOf(date: string): (Programme & { label: string }) | null {
  if (SPECIALS[date]) return SPECIALS[date];
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  if (weekday === THURSDAY_INDEX) {
    return { ...THURSDAY, time: EARLY_THURSDAYS[date] ?? THURSDAY.time, label: "Sorteo del jueves" };
  }
  if (weekday === SATURDAY_INDEX && !NO_DRAW.has(date)) return { ...SATURDAY, label: "Sorteo del sábado" };
  return null;
}

function buildCalendar(): DrawInfo[] {
  const draws: DrawInfo[] = [];
  for (let time = Date.parse(FIRST_DAY); time <= Date.parse(CALENDAR_END); time += DAY_MS) {
    const date = new Date(time).toISOString().slice(0, 10);
    const programme = programmeOf(date);
    if (!programme) continue;
    draws.push({
      draw: "nacional",
      year: Number(date.slice(0, 4)),
      date,
      drawDate: madridInstant(date, programme.time),
      label: programme.label,
      decimoCents: programme.decimoCents,
    });
  }
  return draws;
}

/** Oldest first. */
export const NATIONAL_DRAWS: readonly DrawInfo[] = buildCalendar();

const byDate = new Map(NATIONAL_DRAWS.map((draw) => [draw.date, draw]));

export function getNationalDraw(date: string): DrawInfo | null {
  return byDate.get(date) ?? null;
}

/** True for draws with a name of their own: they are not one more Thursday or Saturday. */
export function isSpecialDraw(info: Pick<DrawInfo, "draw" | "date">): boolean {
  return info.draw !== "nacional" || info.date in SPECIALS;
}

export type DrawKind = "thursday" | "saturday" | "special";

/** Navidad and El Niño count as specials, and so does a special held on a Saturday. */
export function getDrawKind(info: Pick<DrawInfo, "draw" | "date">): DrawKind {
  if (isSpecialDraw(info)) return "special";
  return new Date(`${info.date}T00:00:00Z`).getUTCDay() === THURSDAY_INDEX ? "thursday" : "saturday";
}

/** Null when we do not know yet everything the draw pays. */
export function getPrizeTable(date: string): PrizeTable | null {
  return programmeOf(date)?.table ?? null;
}

/** Whether the app will be able to tell what each number has won. */
export function canCheckPrizes(info: Pick<DrawInfo, "draw" | "date">): boolean {
  return info.draw !== "nacional" || getPrizeTable(info.date) !== null;
}

/** What the main prizes will pay, for before the draw. */
export function expectedMainPrizes(date: string): Omit<MainPrize, "number">[] {
  return (programmeOf(date)?.main ?? []).map(({ tierId, cents }) => ({ tierId, perDecimoCents: cents }));
}
