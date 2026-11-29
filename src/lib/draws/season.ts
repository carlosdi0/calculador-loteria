import type { DrawId, DrawInfo } from "@/lib/domain/types";

const DRAW_IDS: readonly DrawId[] = ["navidad", "nino"];

const LABELS: Record<DrawId, string> = {
  navidad: "Lotería de Navidad",
  nino: "Sorteo de El Niño",
};

const FEBRUARY = 2;

export function isDrawId(value: string): value is DrawId {
  return (DRAW_IDS as readonly string[]).includes(value);
}

const madridDateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "numeric",
});

function madridYearAndMonth(date: Date): { year: number; month: number } {
  const parts = madridDateFormat.formatToParts(date);
  const read = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { year: read("year"), month: read("month") };
}

/** The season starts on 1 February (Madrid calendar) and ends the next January. */
function seasonYear(now: Date): number {
  const { year, month } = madridYearAndMonth(now);
  return month >= FEBRUARY ? year : year - 1;
}

export function getDrawInfo(draw: DrawId, now: Date = new Date()): DrawInfo {
  const season = seasonYear(now);
  // Madrid is on CET (+01:00) on both dates, so the offset is fixed.
  return draw === "navidad"
    ? {
        draw,
        year: season,
        drawDate: `${season}-12-22T09:00:00+01:00`,
        label: LABELS.navidad,
      }
    : {
        draw,
        year: season + 1,
        drawDate: `${season + 1}-01-06T12:00:00+01:00`,
        label: LABELS.nino,
      };
}

export function getSeasonDraws(now: Date = new Date()): DrawInfo[] {
  return DRAW_IDS.map((draw) => getDrawInfo(draw, now));
}
