import type { Ticket } from "@/lib/domain/types";
import { StoreError } from "./store";
import { isDrawId } from "./validation";

export interface TicketRow {
  id: string;
  draw: string;
  year: number;
  number: string;
  amount_cents: number;
  note: string;
  created_at: string | Date;
}

export function rowToTicket(row: TicketRow): Ticket {
  if (!isDrawId(row.draw)) throw new StoreError("Hay un décimo con datos no válidos.");
  return {
    id: row.id,
    draw: row.draw,
    year: row.year,
    number: row.number,
    amountCents: row.amount_cents,
    note: row.note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}
