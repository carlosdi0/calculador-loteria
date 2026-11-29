import { createAuthClient } from "@neon/auth";

// Public flag, read as a literal so Next.js inlines it. The Neon credentials
// are server-only: the browser never talks to Neon, only to our own routes.
export function isCloudConfigured(): boolean {
  return process.env.NEXT_PUBLIC_ACCOUNTS_ENABLED === "true";
}

function build() {
  // Same-origin proxy (src/app/api/auth): the session cookie is first-party.
  return createAuthClient(`${window.location.origin}/api/auth`);
}

export type CloudAuth = ReturnType<typeof build>;

let auth: CloudAuth | null = null;

/** Browser-only singleton. Returns null when accounts are not enabled. */
export function getCloudAuth(): CloudAuth | null {
  if (!isCloudConfigured() || typeof window === "undefined") return null;
  auth ??= build();
  return auth;
}
