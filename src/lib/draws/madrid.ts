const MADRID = "Europe/Madrid";

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: MADRID });
const hourFormat = new Intl.DateTimeFormat("en-GB", { timeZone: MADRID, hour: "2-digit", hourCycle: "h23" });

/** Calendar day in Madrid, "2026-12-31". */
export function madridDay(date: Date): string {
  return dayFormat.format(date);
}

/** ISO instant, with its offset, of a wall-clock time in Madrid. */
export function madridInstant(day: string, time: string): string {
  // Noon is never near a clock change, and draws are always after it on the days there is one.
  const offset = Number(hourFormat.format(new Date(`${day}T12:00:00Z`))) - 12;
  return `${day}T${time}:00+0${offset}:00`;
}
