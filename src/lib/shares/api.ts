import type { Ticket } from "@/lib/domain/types";
import { callApi, field } from "@/lib/cloud/api";
import { StoreError } from "@/lib/tickets/store";
import { isTicket } from "@/lib/tickets/validation";
import { isShareToken } from "./token";

function asToken(value: unknown): string | null {
  if (value === null) return null;
  if (isShareToken(value)) return value;
  throw new StoreError("Hemos recibido datos que no entendemos. Inténtalo de nuevo.");
}

/** Token of the current user's link, or null when there is none. */
export async function getMyShare(): Promise<string | null> {
  const { body } = await callApi("/api/share");
  return asToken(field(body, "token"));
}

/** Idempotent on the server: a double click or two tabs get the same link. */
export async function createMyShare(): Promise<string> {
  const { body } = await callApi("/api/share", { method: "POST" });
  const token = asToken(field(body, "token"));
  if (!token) throw new StoreError("Hemos recibido datos que no entendemos. Inténtalo de nuevo.");
  return token;
}

export async function deleteMyShare(): Promise<void> {
  await callApi("/api/share", { method: "DELETE" });
}

/** Tickets behind a link, or null when the link does not exist (or was turned off). */
export async function fetchSharedTickets(token: string): Promise<Ticket[] | null> {
  if (!isShareToken(token)) return null;
  const { status, body } = await callApi("/api/compartido", {
    method: "POST",
    json: { token },
    accept: [404],
  });
  if (status === 404) return null;
  const tickets = field<unknown>(body, "tickets");
  if (!Array.isArray(tickets) || !tickets.every(isTicket)) {
    throw new StoreError("Hemos recibido datos que no entendemos. Inténtalo de nuevo.");
  }
  return tickets;
}
