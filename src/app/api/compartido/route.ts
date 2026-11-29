import { connection } from "next/server";
import { getSql } from "@/lib/server/db";
import { dbFailure, fail, isPlainObject, ok, readJson } from "@/lib/server/http";
import { sharedTickets } from "@/lib/server/tickets";
import { isShareToken } from "@/lib/shares/token";

/**
 * Public, read only. The token travels in the body so it stays out of URLs and
 * access logs. Unknown and malformed tokens look the same: 404.
 */
export async function POST(request: Request) {
  await connection();
  const sql = getSql();
  if (!sql) return fail("unavailable");

  const body = await readJson(request);
  if (!body.ok) return body.response;
  if (!isPlainObject(body.value) || !isShareToken(body.value.token)) return fail("not_found");

  try {
    const tickets = await sharedTickets(sql, body.value.token);
    return tickets ? ok({ tickets }) : fail("not_found");
  } catch (error) {
    return dbFailure(error);
  }
}
