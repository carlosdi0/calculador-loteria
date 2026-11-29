import type { Ticket, TicketInput, TicketPatch } from "@/lib/domain/types";

/** Error whose message is already safe to show to the user (Spanish). */
export class StoreError extends Error {
  constructor(userMessage: string) {
    super(userMessage);
    this.name = "StoreError";
  }
}

const GENERIC_MESSAGE = "Ha ocurrido un error. Inténtalo de nuevo en un momento.";

/** Never leaks raw error text: anything that is not a StoreError becomes generic. */
export function toUserMessage(error: unknown): string {
  return error instanceof StoreError ? error.message : GENERIC_MESSAGE;
}

export interface TicketStore {
  list(): Promise<Ticket[]>;
  add(input: TicketInput): Promise<Ticket>;
  update(id: string, patch: TicketPatch): Promise<Ticket>;
  remove(id: string): Promise<void>;
}

/** Store that can hand over its whole content (the device store). */
export interface ClaimableStore extends TicketStore {
  /** Empties the store and returns what it held. */
  claimAll(): Promise<Ticket[]>;
  /** Puts tickets back (used when a claim could not be completed). */
  restore(tickets: Ticket[]): Promise<void>;
}

/** Store that accepts many tickets in one atomic request (the account). */
export interface BulkStore extends TicketStore {
  addMany(inputs: TicketInput[]): Promise<Ticket[]>;
}

export function sortOldestFirst(tickets: Ticket[]): Ticket[] {
  return [...tickets].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}
