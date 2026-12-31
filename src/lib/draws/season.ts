import { DECIMO_CENTS, type DrawId, type DrawInfo } from "@/lib/domain/types";

import { CALENDAR_END, FIRST_DAY, FIRST_SEQUENCE, NATIONAL_DRAWS, getNationalDraw } from "./calendar";
import { madridDay } from "./madrid";

type SeasonDrawId = Exclude<DrawId, "nacional">;

const DAY_MS = 86_400_000;
const FEBRUARY = 2;

/** Prizes can be claimed for three months, so older draws are of no use. */
const PAST_DAYS = 90;

export function isSeasonDrawId(value: string): value is SeasonDrawId {
  return value === "navidad" || value === "nino";
}

/** The season starts on 1 February (Madrid calendar) and ends the next January. */
function seasonYear(now: Date): number {
  const [year, month] = madridDay(now).split("-").map(Number);
  return month >= FEBRUARY ? year : year - 1;
}

/** Day of a Navidad or El Niño draw. */
export function seasonDrawDay(draw: SeasonDrawId, year: number): string {
  return draw === "navidad" ? `${year}-12-22` : `${year}-01-06`;
}

export function getDrawInfo(draw: SeasonDrawId, now: Date = new Date()): DrawInfo {
  const season = seasonYear(now);
  const year = draw === "navidad" ? season : season + 1;
  const date = seasonDrawDay(draw, year);
  // Madrid is on CET (+01:00) on both dates, so the offset is fixed.
  return {
    draw,
    year,
    date,
    drawDate: `${date}T${draw === "navidad" ? "09:00:00" : "12:00:00"}+01:00`,
    label: draw === "navidad" ? "Lotería de Navidad" : "Sorteo de El Niño",
    decimoCents: DECIMO_CENTS,
  };
}

/** Every draw that can be picked: the recent ones and all those already announced. Oldest first. */
export function getDraws(now: Date = new Date()): DrawInfo[] {
  const oldest = madridDay(new Date(now.getTime() - PAST_DAYS * DAY_MS));
  return [
    getDrawInfo("navidad", now),
    getDrawInfo("nino", now),
    ...NATIONAL_DRAWS.filter(({ date }) => date >= oldest),
  ].sort((a, b) => a.date.localeCompare(b.date));
}

/** Name of a draw in our API: "navidad", "nino" or the day of any other draw. */
export function drawParam(info: Pick<DrawInfo, "draw" | "date">): string {
  return info.draw === "nacional" ? info.date : info.draw;
}

/** Null when there is no such draw. */
export function findDraw(param: string, now: Date = new Date()): DrawInfo | null {
  return isSeasonDrawId(param) ? getDrawInfo(param, now) : getNationalDraw(param);
}

/**
 * Day of a draw from its number within the year ("1/27" on El Niño of 2027).
 * Null when the calendar does not reach it.
 */
export function findDayBySequence(sequence: number, yearDigit: number): string | null {
  const national = NATIONAL_DRAWS.map(({ date }) => date);
  const year = [...new Set(national.map((date) => date.slice(0, 4)))].find((value) => value.endsWith(String(yearDigit)));
  if (!year) return null;
  const season = [seasonDrawDay("nino", Number(year)), seasonDrawDay("navidad", Number(year))].filter(
    (date) => date >= FIRST_DAY && date <= CALENDAR_END,
  );
  const days = [...national.filter((date) => date.startsWith(year)), ...season].sort();
  const first = FIRST_DAY.startsWith(year) ? FIRST_SEQUENCE : 1;
  return days[sequence - first] ?? null;
}
