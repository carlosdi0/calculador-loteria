import { MAX_TICKETS_PER_USER, type TicketInput } from "@/lib/domain/types";
import { dbFailure, fail, isPlainObject, ok, readJson, requireUser } from "@/lib/server/http";
import { insertTickets, listTickets } from "@/lib/server/tickets";
import { validateTicketInput } from "@/lib/tickets/validation";

export async function GET(request: Request) {
  const guard = await requireUser(request, { mutating: false });
  if (!guard.ok) return guard.response;
  try {
    return ok({ tickets: await listTickets(guard.sql, guard.userId) });
  } catch (error) {
    return dbFailure(error);
  }
}

/** Body: one ticket, or `{ tickets: [...] }` for the device-to-account import. */
export async function POST(request: Request) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;

  const body = await readJson(request);
  if (!body.ok) return body.response;
  if (!isPlainObject(body.value)) return fail("invalid");

  const isBatch = "tickets" in body.value;
  const raw: unknown[] = isBatch
    ? Array.isArray(body.value.tickets)
      ? body.value.tickets
      : []
    : [body.value];
  if (raw.length === 0 || raw.length > MAX_TICKETS_PER_USER) return fail("invalid");

  const inputs: TicketInput[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) return fail("invalid");
    const valid = validateTicketInput(item as unknown as TicketInput);
    if (!valid.ok) return fail("invalid");
    inputs.push(valid.value);
  }

  try {
    const created = await insertTickets(guard.sql, guard.userId, inputs);
    return isBatch ? ok({ tickets: created }, 201) : ok({ ticket: created[0] }, 201);
  } catch (error) {
    return dbFailure(error);
  }
}
