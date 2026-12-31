import "server-only";
import type { Ticket, TicketInput, TicketPatch } from "@/lib/domain/types";
import { rowToTicket, type TicketRow } from "@/lib/tickets/rows";
import type { Sql } from "./db";

// Every statement below filters or inserts by the session user id, passed as a
// bind parameter: the application is the only access control layer.

export async function listTickets(sql: Sql, userId: string): Promise<Ticket[]> {
  const rows = (await sql`
    select id, draw, year, draw_date::text as draw_date, number, amount_cents, note, created_at
    from public.tickets
    where user_id = ${userId}
    order by created_at asc, id asc`) as TicketRow[];
  return rows.map(rowToTicket);
}

export async function insertTickets(
  sql: Sql,
  userId: string,
  inputs: TicketInput[],
): Promise<Ticket[]> {
  // One statement: the whole batch is inserted or none of it is.
  const rows = (await sql`
    insert into public.tickets (user_id, draw, year, draw_date, number, amount_cents, note)
    select ${userId}::uuid, t.draw, t.year, t.draw_date, t.number, t.amount_cents, t.note
    from unnest(
      ${inputs.map((i) => i.draw)}::text[],
      ${inputs.map((i) => i.year)}::smallint[],
      ${inputs.map((i) => i.date)}::date[],
      ${inputs.map((i) => i.number)}::text[],
      ${inputs.map((i) => i.amountCents)}::integer[],
      ${inputs.map((i) => i.note)}::text[]
    ) with ordinality as t(draw, year, draw_date, number, amount_cents, note, position)
    order by t.position
    returning id, draw, year, draw_date::text as draw_date, number, amount_cents, note, created_at`) as TicketRow[];
  return rows.map(rowToTicket);
}

export async function updateTicket(
  sql: Sql,
  userId: string,
  id: string,
  patch: TicketPatch,
): Promise<Ticket | null> {
  const rows = (await sql`
    update public.tickets set
      number = coalesce(${patch.number ?? null}::text, number),
      amount_cents = coalesce(${patch.amountCents ?? null}::integer, amount_cents),
      note = coalesce(${patch.note ?? null}::text, note)
    where id = ${id}::uuid and user_id = ${userId}::uuid
    returning id, draw, year, draw_date::text as draw_date, number, amount_cents, note, created_at`) as TicketRow[];
  return rows.length > 0 ? rowToTicket(rows[0]) : null;
}

export async function deleteTicket(sql: Sql, userId: string, id: string): Promise<boolean> {
  const rows = (await sql`
    delete from public.tickets
    where id = ${id}::uuid and user_id = ${userId}::uuid
    returning id`) as { id: string }[];
  return rows.length > 0;
}

export async function getShareToken(sql: Sql, userId: string): Promise<string | null> {
  const rows = (await sql`
    select token from public.shares where user_id = ${userId}::uuid`) as { token: string }[];
  return rows[0]?.token ?? null;
}

/** Idempotent: a double click or a second tab gets the same link. */
export async function ensureShareToken(sql: Sql, userId: string): Promise<string> {
  const created = (await sql`
    insert into public.shares (user_id) values (${userId}::uuid)
    on conflict (user_id) do nothing
    returning token`) as { token: string }[];
  if (created[0]) return created[0].token;
  const existing = await getShareToken(sql, userId);
  if (!existing) throw new Error("share vanished");
  return existing;
}

export async function deleteShare(sql: Sql, userId: string): Promise<void> {
  await sql`delete from public.shares where user_id = ${userId}::uuid`;
}

/** null = unknown link; [] = link exists with no tickets. */
export async function sharedTickets(sql: Sql, token: string): Promise<Ticket[] | null> {
  const rows = (await sql`
    select t.id, t.draw, t.year, t.draw_date::text as draw_date, t.number, t.amount_cents, t.note, t.created_at
    from public.shares s
    left join public.tickets t on t.user_id = s.user_id
    where s.token = ${token}
    order by t.created_at asc, t.id asc`) as (TicketRow | Record<string, null>)[];
  if (rows.length === 0) return null;
  return rows.filter((r): r is TicketRow => r.id !== null).map(rowToTicket);
}

export async function deleteUserData(sql: Sql, userId: string): Promise<void> {
  await sql.transaction([
    sql`delete from public.tickets where user_id = ${userId}::uuid`,
    sql`delete from public.shares where user_id = ${userId}::uuid`,
  ]);
}

export async function userExists(sql: Sql, userId: string): Promise<boolean> {
  const rows = (await sql`
    select 1 as present from neon_auth."user" where id = ${userId}::uuid`) as unknown[];
  return rows.length > 0;
}

/** Deletes the auth user; sessions, accounts, tickets and share follow by cascade. */
export async function deleteAuthUser(sql: Sql, userId: string): Promise<boolean> {
  const rows = (await sql`
    delete from neon_auth."user" where id = ${userId}::uuid returning id`) as unknown[];
  return rows.length > 0;
}
