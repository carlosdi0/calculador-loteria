import type { Ticket } from "@/lib/domain/types";
import { StoreError } from "./store";
import { isDrawId, resolveDrawDay } from "./validation";

export interface TicketRow {
  id: string;
  draw: string;
  year: number;
  /** "2026-12-31". Null in rows written before the column existed. */
  draw_date: string | null;
  number: string;
  amount_cents: number;
  note: string;
  created_at: string | Date;
}

export function rowToTicket(row: TicketRow): Ticket {
  const date = isDrawId(row.draw) ? resolveDrawDay(row.draw, row.year, row.draw_date) : null;
  if (!isDrawId(row.draw) || !date) throw new StoreError("Hay un décimo con datos no válidos.");
  return {
    id: row.id,
    draw: row.draw,
    year: row.year,
    date,
    number: row.number,
    amountCents: row.amount_cents,
    note: row.note,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
  };
}
