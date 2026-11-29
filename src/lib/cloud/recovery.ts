import { ApiError } from "./api";

export type Recovered<T> = { kind: "ok"; value: T } | { kind: "signedOut" };

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

/**
 * Runs a request that needs the session. On a 401 the session is checked once:
 * if it is really gone the caller should go quietly to guest ("signedOut");
 * if it is still there the request is retried once and any further failure
 * (including another 401) is thrown for the caller to show.
 */
export async function recoverFromUnauthorized<T>(
  run: () => Promise<T>,
  hasSession: () => Promise<boolean>,
): Promise<Recovered<T>> {
  try {
    return { kind: "ok", value: await run() };
  } catch (error) {
    if (!isUnauthorized(error)) throw error;
  }
  if (!(await hasSession())) return { kind: "signedOut" };
  return { kind: "ok", value: await run() };
}
