import type { DrawInfo } from "@/lib/domain/types";
import { isSpecialDraw } from "@/lib/draws/calendar";
import { formatEuros } from "@/lib/draws/format";

const MADRID = "Europe/Madrid";

export const formatDate = (date: Date) =>
  date.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: MADRID });

export const formatTime = (date: Date) =>
  date.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: MADRID });

/** "31 dic" */
export const formatShortDate = (date: Date) =>
  date
    .toLocaleDateString("es-ES", { day: "numeric", month: "short", timeZone: MADRID })
    .replace("sept", "sep")
    .replace(".", "");

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Name that fits in a tab: the weekday unless the draw has one of its own. */
export function shortDrawName(info: DrawInfo): string {
  if (info.draw === "navidad") return "Navidad";
  if (info.draw === "nino") return "El Niño";
  if (isSpecialDraw(info)) return "Especial";
  return capitalize(new Date(info.drawDate).toLocaleDateString("es-ES", { weekday: "long", timeZone: MADRID }));
}

/** To follow "para": "Navidad", "el jueves 31 de diciembre". */
export function drawInSentence(info: DrawInfo): string {
  return info.draw === "nacional" ? `el ${formatDate(new Date(info.drawDate)).replace(",", "")}` : shortDrawName(info);
}

export const madridDayKey = (date: Date) => date.toLocaleDateString("en-CA", { timeZone: MADRID });

export const isWholeDecimos = (amountCents: number, decimoCents: number) => amountCents % decimoCents === 0;

export function describeAmount(amountCents: number, decimoCents: number): string {
  if (isWholeDecimos(amountCents, decimoCents)) {
    const count = amountCents / decimoCents;
    return `${count} ${count === 1 ? "décimo" : "décimos"} · ${formatEuros(amountCents)}`;
  }
  return `Participación · ${formatEuros(amountCents)}`;
}

/** Parses "5", "2,50" or "2.5" euros into cents; null when not a positive amount. */
export function parseEurosToCents(raw: string): number | null {
  const euros = Number(raw.trim().replace(",", "."));
  if (!Number.isFinite(euros) || euros <= 0) return null;
  return Math.round(euros * 100);
}
