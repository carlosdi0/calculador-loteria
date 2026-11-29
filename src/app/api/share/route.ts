import { dbFailure, ok, requireUser } from "@/lib/server/http";
import { deleteShare, ensureShareToken, getShareToken } from "@/lib/server/tickets";

export async function GET(request: Request) {
  const guard = await requireUser(request, { mutating: false });
  if (!guard.ok) return guard.response;
  try {
    return ok({ token: await getShareToken(guard.sql, guard.userId) });
  } catch (error) {
    return dbFailure(error);
  }
}

export async function POST(request: Request) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;
  try {
    return ok({ token: await ensureShareToken(guard.sql, guard.userId) });
  } catch (error) {
    return dbFailure(error);
  }
}

export async function DELETE(request: Request) {
  const guard = await requireUser(request, { mutating: true });
  if (!guard.ok) return guard.response;
  try {
    await deleteShare(guard.sql, guard.userId);
    return ok({ ok: true });
  } catch (error) {
    return dbFailure(error);
  }
}
