import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let instance: NeonAuth | null = null;

/** Lazy so a missing env never breaks the build or the import; null when not configured. */
export function getAuth(): NeonAuth | null {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) return null;
  instance ??= createNeonAuth({ baseUrl, cookies: { secret } });
  return instance;
}
