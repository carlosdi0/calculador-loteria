import type { TicketPatch } from "@/lib/domain/types";
import { dbFailure, fail, isPlainObject, ok, readJson, requireUser } from "@/lib/server/http";
import { deleteTicket, updateTicket } from "@/lib/server/tickets";
import { validateTicketPatch } from "@/lib/tickets/validation";

type Context = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(request: Request, ctx: Context) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("not_found");

  const body = await readJson(request);
  if (!body.ok) return body.response;
  if (!isPlainObject(body.value)) return fail("invalid");
  const valid = validateTicketPatch(body.value as TicketPatch);
  if (!valid.ok || Object.keys(valid.value).length === 0) return fail("invalid");

  try {
    const ticket = await updateTicket(guard.sql, guard.userId, id, valid.value);
    return ticket ? ok({ ticket }) : fail("not_found");
  } catch (error) {
    return dbFailure(error);
  }
}

export async function DELETE(request: Request, ctx: Context) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;
  const { id } = await ctx.params;
  if (!UUID.test(id)) return fail("not_found");

  try {
    return (await deleteTicket(guard.sql, guard.userId, id)) ? ok({ ok: true }) : fail("not_found");
  } catch (error) {
    return dbFailure(error);
  }
}
