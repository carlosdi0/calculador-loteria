import { cookies } from "next/headers";
import { getAuth } from "@/lib/auth/server";
import { dbFailure, ok, requireUser } from "@/lib/server/http";
import { deleteAuthUser, deleteUserData } from "@/lib/server/tickets";

const AUTH_COOKIE_PREFIX = "__Secure-neon-auth";

/** Expires every auth cookie, including the signed session-data cache. */
async function clearAuthCookies(): Promise<void> {
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (!name.startsWith(AUTH_COOKIE_PREFIX)) continue;
    jar.set(name, "", {
      expires: new Date(0),
      maxAge: 0,
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "strict",
    });
  }
}

/**
 * Deletes the signed-in account, in order of preference:
 * 1. the auth service's delete-user;
 * 2. the auth user row by SQL, scoped to the session user (tickets, share and
 *    sessions follow by foreign key cascade);
 * 3. only the tickets and the share by SQL, leaving the account.
 * `accountRemoved` tells which happened. The session is ended in every case.
 */
export async function DELETE(request: Request) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;
  const auth = getAuth();

  let accountRemoved = false;
  try {
    const result = await auth?.deleteUser();
    accountRemoved = Boolean(result && !result.error);
  } catch {
    // Falls through to the SQL deletion.
  }

  if (!accountRemoved) {
    try {
      accountRemoved = await deleteAuthUser(guard.sql, guard.userId);
    } catch {
      // Falls through to the data-only deletion.
    }
  }

  if (!accountRemoved) {
    try {
      await deleteUserData(guard.sql, guard.userId);
    } catch (error) {
      return dbFailure(error);
    }
  }

  await auth?.signOut().catch(() => undefined);
  await clearAuthCookies();
  return ok({ ok: true, accountRemoved });
}
