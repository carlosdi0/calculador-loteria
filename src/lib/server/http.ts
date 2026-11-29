import "server-only";
import { connection } from "next/server";
import { getAuth } from "@/lib/auth/server";
import { getSql, type Sql } from "./db";
import { fail, hasSameOrigin } from "./request";
import { userExists } from "./tickets";

export { fail, isPlainObject, ok, readJson } from "./request";

/** Maps a database error to a response without leaking its text. */
export function dbFailure(error: unknown): Response {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("ticket_limit_reached")) return fail("limit");
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : "";
  if (code === "23514" || code === "22P02" || code === "22001") return fail("invalid");
  console.error("database error", typeof code === "string" ? code : "unknown");
  return fail("server");
}

export type Guard =
  | { ok: true; sql: Sql; userId: string }
  | { ok: false; response: Response };

interface GuardOptions {
  /** Mutating routes also check the Origin header. */
  mutating: boolean;
}

/** Resolves the signed-in user and the database, or the response to send instead. */
export async function requireUser(request: Request, { mutating }: GuardOptions): Promise<Guard> {
  // Keeps GET handlers dynamic under cacheComponents: they must never be prerendered.
  await connection();
  const auth = getAuth();
  const sql = getSql();
  if (!auth || !sql) return { ok: false, response: fail("unavailable") };
  if (mutating && !hasSameOrigin(request)) return { ok: false, response: fail("forbidden") };
  try {
    const { data } = await auth.getSession();
    const userId = data?.user?.id;
    if (!userId) return { ok: false, response: fail("unauthenticated") };
    // The SDK caches the session in a signed cookie for a few minutes: confirm the
    // user still exists so a deleted account cannot keep working with an old cookie.
    if (!(await userExists(sql, userId))) return { ok: false, response: fail("unauthenticated") };
    return { ok: true, sql, userId };
  } catch {
    return { ok: false, response: fail("unauthenticated") };
  }
}
