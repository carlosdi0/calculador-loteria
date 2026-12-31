// Shared domain types. This file is the contract between the data layer,
// the results layer and the UI: change it only by agreement of all three.

/** "nacional" is every other Lotería Nacional draw: Thursdays, Saturdays and specials. */
export type DrawId = "navidad" | "nino" | "nacional";

export interface Ticket {
  id: string;
  draw: DrawId;
  /** Year the draw is held: Navidad 2026 -> 2026, El Niño 2027 -> 2027. */
  year: number;
  /** Day of the draw, "2026-12-31". There is never more than one draw a day, so it identifies it. */
  date: string;
  /** Exactly 5 digits, zero-padded ("00048"). */
  number: string;
  /** Amount played in euro cents. What a full décimo costs depends on the draw. */
  amountCents: number;
  /** Free text ("lo juego con Ana", "el del bar"). Max NOTE_MAX_LENGTH chars. */
  note: string;
  /** ISO 8601 timestamp. */
  createdAt: string;
}

export type TicketInput = Pick<
  Ticket,
  "draw" | "year" | "date" | "number" | "amountCents" | "note"
>;

export type TicketPatch = Partial<Pick<Ticket, "number" | "amountCents" | "note">>;

/** Price of a décimo of Navidad and El Niño. Other draws: DrawInfo.decimoCents. */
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
  /** Day of the draw in Madrid, "2026-12-31". */
  date: string;
  /** ISO 8601 with offset, e.g. "2026-12-22T09:00:00+01:00". */
  drawDate: string;
  /** Human name in Spanish: "Lotería de Navidad", "Sorteo del jueves"... */
  label: string;
  /** Price of one décimo, in cents. */
  decimoCents: number;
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
  /**
   * Prizes by ending. They add up, and only count for numbers that are not in
   * `prizesPerDecimoCents`, whose amount is already the total.
   */
  endings: PrizeEnding[];
  /** Numbers with a main prize, highest first. */
  mainPrizes: MainPrize[];
}

export interface PrizeEnding {
  /** 1 to 4 digits. The same ending can be drawn twice, and then it pays twice. */
  digits: string;
  cents: number;
}

export interface MainPrize {
  number: string;
  /** What the prize itself pays, without smaller ones the number may add. */
  perDecimoCents: number;
  tierId: string;
}

export interface TicketPrize {
  /** Gross prize for the amount played, in cents. 0 when not a winner. */
  grossCents: number;
  /** Withholding tax (20% above the exempt 40.000 € per décimo), in cents. */
  taxCents: number;
  /** grossCents - taxCents. */
  netCents: number;
}
