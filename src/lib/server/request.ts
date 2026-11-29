// Pure request/response helpers for the route handlers (no server-only deps, unit tested).

export type ErrorCode =
  | "unavailable"
  | "unauthenticated"
  | "forbidden"
  | "invalid"
  | "not_found"
  | "limit"
  | "too_large"
  | "server";

const STATUS: Record<ErrorCode, number> = {
  unavailable: 503,
  unauthenticated: 401,
  forbidden: 403,
  invalid: 400,
  not_found: 404,
  limit: 409,
  too_large: 413,
  server: 500,
};

const HEADERS = { "Cache-Control": "no-store" };

export function ok(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: HEADERS });
}

/** Error bodies carry a stable `code` only: never SQL or stack text. */
export function fail(code: ErrorCode): Response {
  return Response.json({ code }, { status: STATUS[code], headers: HEADERS });
}

/** The host the browser used, as seen behind a proxy too. */
function expectedHost(request: Request): string | null {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host");
}

/**
 * Cross-site request guard for mutating routes. The session cookie is
 * SameSite=Strict, and on top of that the Origin header must match our host.
 * Browsers always send Origin on these methods; a request without it is refused.
 */
export function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = expectedHost(request);
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export const MAX_BODY_BYTES = 256 * 1024;

export type JsonBody = { ok: true; value: unknown } | { ok: false; response: Response };

export async function readJson(request: Request): Promise<JsonBody> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return { ok: false, response: fail("too_large") };
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return { ok: false, response: fail("too_large") };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: fail("invalid") };
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

