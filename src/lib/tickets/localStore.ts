import { MAX_TICKETS_PER_USER, type Ticket } from "@/lib/domain/types";
import { StoreError, type ClaimableStore } from "./store";
import { isTicket, withDrawDay } from "./validation";

export const LOCAL_STORAGE_KEY = "ctl.tickets.v1";

const UNAVAILABLE = new StoreError(
  "Tu navegador no permite guardar décimos en este dispositivo. Desactiva el modo privado e inténtalo de nuevo.",
);
const FULL = new StoreError(
  "No hay espacio para guardar más datos en este dispositivo.",
);
const LIMIT = new StoreError("Has llegado al máximo de décimos que se pueden guardar.");
const NOT_FOUND = new StoreError("No hemos encontrado ese décimo.");

function storage(): Storage {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {
    // Access itself can throw when site data is blocked.
  }
  throw UNAVAILABLE;
}

function readAll(): Ticket[] {
  let raw: string | null;
  try {
    raw = storage().getItem(LOCAL_STORAGE_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(withDrawDay).filter(isTicket) : [];
  } catch {
    return [];
  }
}

function writeAll(tickets: Ticket[]): void {
  const s = storage();
  try {
    if (tickets.length === 0) s.removeItem(LOCAL_STORAGE_KEY);
    else s.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    throw FULL;
  }
}

export const localStore: ClaimableStore = {
  async list() {
    return readAll();
  },

  async add(input) {
    const tickets = readAll();
    if (tickets.length >= MAX_TICKETS_PER_USER) throw LIMIT;
    const ticket: Ticket = {
      id: crypto.randomUUID(),
      ...input,
      createdAt: new Date().toISOString(),
    };
    writeAll([...tickets, ticket]);
    return ticket;
  },

  async update(id, patch) {
    const tickets = readAll();
    const index = tickets.findIndex((t) => t.id === id);
    if (index === -1) throw NOT_FOUND;
    const updated = { ...tickets[index], ...patch };
    tickets[index] = updated;
    writeAll(tickets);
    return updated;
  },

  async remove(id) {
    const tickets = readAll();
    const next = tickets.filter((t) => t.id !== id);
    if (next.length === tickets.length) throw NOT_FOUND;
    writeAll(next);
  },

  async claimAll() {
    const tickets = readAll();
    if (tickets.length > 0) writeAll([]);
    return tickets;
  },

  async restore(tickets) {
    const current = readAll();
    const known = new Set(current.map((t) => t.id));
    writeAll([...tickets.filter((t) => !known.has(t.id)), ...current]);
  },
};
