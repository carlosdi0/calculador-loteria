// Shared domain types. This file is the contract between the data layer,
// the results layer and the UI: change it only by agreement of all three.

export type DrawId = "navidad" | "nino";

export interface Ticket {
  id: string;
  draw: DrawId;
  /** Year the draw is held: Navidad 2026 -> 2026, El Niño 2027 -> 2027. */
  year: number;
  /** Exactly 5 digits, zero-padded ("00048"). */
  number: string;
  /** Amount played in euro cents. A full décimo is 2000. */
  amountCents: number;
  /** Free text ("lo juego con Ana", "el del bar"). Max NOTE_MAX_LENGTH chars. */
  note: string;
  /** ISO 8601 timestamp. */
  createdAt: string;
}

export type TicketInput = Pick<
  Ticket,
  "draw" | "year" | "number" | "amountCents" | "note"
>;

export type TicketPatch = Partial<Pick<Ticket, "number" | "amountCents" | "note">>;

export const DECIMO_CENTS = 2000;
export const NOTE_MAX_LENGTH = 200;
export const MAX_AMOUNT_CENTS = 2_000_000;
export const MAX_TICKETS_PER_USER = 300;

/**
 * upcoming      -> before the draw starts.
 * awaiting_data -> the draw should have started but the source has not
 *                  published this year's results yet.
 * in_progress   -> results are arriving; a number without prize may still win.
 * finished      -> all prizes are out; a number without prize has lost.
 */
export type DrawPhase = "upcoming" | "awaiting_data" | "in_progress" | "finished";

export interface DrawInfo {
  draw: DrawId;
  year: number;
  /** ISO 8601 with offset, e.g. "2026-12-22T09:00:00+01:00". */
  drawDate: string;
  /** Human name in Spanish: "Lotería de Navidad" / "Sorteo de El Niño". */
  label: string;
}

/** Body of GET /api/sorteo/[draw]/estado */
export interface DrawStatus extends DrawInfo {
  phase: DrawPhase;
  /** Opaque string that changes whenever the prize list changes. */
  version: string;
  /** When the source last changed its data (ISO), null if unknown. */
  updatedAt: string | null;
  /** True once the source says the list was checked against the official one. */
  official: boolean;
  /** False when the results source could not be reached. */
  sourceOk: boolean;
  /** True when serving last season's results as a demo (?ejemplo=1). */
  demo: boolean;
}

/** Body of GET /api/sorteo/[draw]/premios */
export interface DrawResults extends DrawStatus {
  /**
   * Prize in euro cents for ONE full décimo, keyed by 5-digit number.
   * Numbers without prize are absent. Empty unless phase is
   * in_progress or finished.
   */
  prizesPerDecimoCents: Record<string, number>;
}

export interface TicketPrize {
  /** Gross prize for the amount played, in cents. 0 when not a winner. */
  grossCents: number;
  /** Withholding tax (20% above the exempt 40.000 € per décimo), in cents. */
  taxCents: number;
  /** grossCents - taxCents. */
  netCents: number;
}
