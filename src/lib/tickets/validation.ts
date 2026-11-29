import {
  MAX_AMOUNT_CENTS,
  NOTE_MAX_LENGTH,
  type DrawId,
  type Ticket,
  type TicketInput,
  type TicketPatch,
} from "@/lib/domain/types";

export type Validation<T> = { ok: true; value: T } | { ok: false; message: string };

export const MIN_YEAR = 2000;
export const MAX_YEAR = 2100;

const NUMBER_PATTERN = /^\d{5}$/;
const DRAWS: readonly DrawId[] = ["navidad", "nino"];

const MESSAGES = {
  number: "El número debe tener 5 cifras.",
  amount: "Indica cuánto juegas: una cantidad mayor que cero y razonable.",
  note: `La nota puede tener como máximo ${NOTE_MAX_LENGTH} caracteres.`,
  draw: "El sorteo no es válido.",
  year: "El año del sorteo no es válido.",
};

export function isDrawId(value: unknown): value is DrawId {
  return typeof value === "string" && (DRAWS as readonly string[]).includes(value);
}

const isNumber = (v: unknown): v is string => typeof v === "string" && NUMBER_PATTERN.test(v);
const isAmount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= MAX_AMOUNT_CENTS;
const isYear = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= MIN_YEAR && v <= MAX_YEAR;

function cleanNote(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const note = value.trim();
  return note.length <= NOTE_MAX_LENGTH ? note : null;
}

export function validateTicketInput(input: TicketInput): Validation<TicketInput> {
  if (!isDrawId(input.draw)) return { ok: false, message: MESSAGES.draw };
  if (!isYear(input.year)) return { ok: false, message: MESSAGES.year };
  if (!isNumber(input.number)) return { ok: false, message: MESSAGES.number };
  if (!isAmount(input.amountCents)) return { ok: false, message: MESSAGES.amount };
  const note = cleanNote(input.note ?? "");
  if (note === null) return { ok: false, message: MESSAGES.note };
  return {
    ok: true,
    value: {
      draw: input.draw,
      year: input.year,
      number: input.number,
      amountCents: input.amountCents,
      note,
    },
  };
}

export function validateTicketPatch(patch: TicketPatch): Validation<TicketPatch> {
  const clean: TicketPatch = {};
  if (patch.number !== undefined) {
    if (!isNumber(patch.number)) return { ok: false, message: MESSAGES.number };
    clean.number = patch.number;
  }
  if (patch.amountCents !== undefined) {
    if (!isAmount(patch.amountCents)) return { ok: false, message: MESSAGES.amount };
    clean.amountCents = patch.amountCents;
  }
  if (patch.note !== undefined) {
    const note = cleanNote(patch.note);
    if (note === null) return { ok: false, message: MESSAGES.note };
    clean.note = note;
  }
  return { ok: true, value: clean };
}

/** Structural check used on data read from storage, which may be tampered with. */
export function isTicket(value: unknown): value is Ticket {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    t.id.length > 0 &&
    isDrawId(t.draw) &&
    isYear(t.year) &&
    isNumber(t.number) &&
    isAmount(t.amountCents) &&
    typeof t.note === "string" &&
    t.note.length <= NOTE_MAX_LENGTH &&
    typeof t.createdAt === "string" &&
    !Number.isNaN(Date.parse(t.createdAt))
  );
}
