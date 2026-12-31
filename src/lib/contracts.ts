// Hook contracts consumed by the UI. The UI codes against these interfaces
// only; implementations live in src/hooks and src/providers.

import type {
  DrawStatus,
  MainPrize,
  PrizeEnding,
  Ticket,
  TicketInput,
  TicketPatch,
  TicketPrize,
} from "@/lib/domain/types";

/** Every async action resolves to this instead of throwing. */
export type ActionResult = { ok: true } | { ok: false; message: string };

/**
 * `accountRemoved` is false when the tickets and share link were deleted but
 * the sign-in account (the email) could not be removed.
 */
export type DeleteAccountResult =
  | { ok: true; accountRemoved: boolean }
  | { ok: false; message: string };

export interface AuthState {
  /** "guest" = no account, data stays on this device. */
  status: "loading" | "guest" | "signedIn";
  email: string | null;
  /** False when accounts are not configured: hide every login entry point. */
  cloudAvailable: boolean;
  signInWithGoogle(): Promise<ActionResult>;
  /** Sends a 6-digit code (and a link) to the email. */
  sendEmailCode(email: string): Promise<ActionResult>;
  verifyEmailCode(email: string, code: string): Promise<ActionResult>;
  signOut(): Promise<ActionResult>;
  /** Deletes every ticket and the share link, and the sign-in account itself. */
  deleteAccount(): Promise<DeleteAccountResult>;
}

export interface TicketsState {
  /** All tickets of the current user or device, oldest first. */
  tickets: Ticket[];
  loading: boolean;
  /** User-facing message in Spanish, null when fine. */
  error: string | null;
  /** Where data lives right now. */
  storage: "device" | "cloud";
  /**
   * Set once after signing in when tickets saved on the device were copied
   * to the account. The UI shows it and calls dismissImportNotice().
   */
  importedCount: number | null;
  dismissImportNotice(): void;
  add(input: TicketInput): Promise<ActionResult>;
  update(id: string, patch: TicketPatch): Promise<ActionResult>;
  remove(id: string): Promise<ActionResult>;
}

export interface DrawResultsState {
  /** Null until the first response arrives. */
  status: DrawStatus | null;
  loading: boolean;
  /** User-facing message in Spanish, null when fine. */
  error: string | null;
  /** Last successful check against our API, null before the first one. */
  lastCheckedAt: Date | null;
  /**
   * Prize for a ticket of this draw. Null while there are no results to
   * judge it (phase upcoming / awaiting_data, or still loading).
   */
  prizeFor(ticket: Ticket): TicketPrize | null;
  /** Numbers with a main prize so far, highest first. Empty without results. */
  mainPrizes: MainPrize[];
  /** Prizes by ending, with those drawn twice repeated. Only ordinary draws have them. */
  endings: PrizeEnding[];
  /** Forces a check now (the "Actualizar" button). */
  refresh(): void;
}

export type UseDrawResults = (
  /** Name of the draw in our API, from drawParam(). */
  draw: string,
  options?: { demo?: boolean },
) => DrawResultsState;

/** Read-only link to the signed-in user's tickets. One link per account. */
export interface ShareState {
  /**
   * unavailable -> not signed in (or no cloud): sharing cannot be offered.
   * off         -> signed in, no link yet.
   * on          -> a link exists; `url` is set.
   */
  status: "unavailable" | "loading" | "off" | "on";
  /** Absolute URL to send to other people, e.g. https://host/compartido#<token>. */
  url: string | null;
  /** Creates the link (or returns the existing one). */
  enable(): Promise<ActionResult>;
  /** Deletes the link: it stops working for everyone who had it. */
  disable(): Promise<ActionResult>;
}

/** What someone who opens a shared link gets. */
export interface SharedListState {
  /** Oldest first. Empty while loading or when the link is not valid. */
  tickets: Ticket[];
  loading: boolean;
  /** True when the link does not exist or was turned off. */
  notFound: boolean;
  /** User-facing message in Spanish for any other failure, null when fine. */
  error: string | null;
}
