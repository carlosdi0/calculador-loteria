import { DECIMO_CENTS } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";

const MADRID = "Europe/Madrid";

export const formatDate = (date: Date) =>
  date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: MADRID });

export const formatTime = (date: Date) =>
  date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: MADRID });

export const madridDayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: MADRID });

export const isWholeDecimos = (amountCents: number) => amountCents % DECIMO_CENTS === 0;

export function describeAmount(amountCents: number): string {
  if (isWholeDecimos(amountCents)) {
    const count = amountCents / DECIMO_CENTS;
    return `${count} ${count === 1 ? "décimo" : "décimos"} · ${formatEuros(amountCents)}`;
  }
  return `Participación · juegas ${formatEuros(amountCents)}`;
}

/** Parses "5", "2,50" or "2.5" euros into cents; null when not a positive amount. */
export function parseEurosToCents(raw: string): number | null {
  const euros = Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(euros) || euros <= 0) return null;
  return Math.round(euros * 100);
}
