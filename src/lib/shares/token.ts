const TOKEN_PATTERN = /^[0-9a-f]{32}$/;

export function isShareToken(value: unknown): value is string {
  return typeof value === "string" && TOKEN_PATTERN.test(value);
}

/** The token goes in the fragment so it never reaches server logs. */
export function buildShareUrl(origin: string, token: string): string {
  return `${origin}/compartido#${token}`;
}

/** Takes `location.hash` ("#abc...") and returns a valid token or null. */
export function readShareToken(hash: string): string | null {
  const candidate = hash.startsWith("#") ? hash.slice(1) : hash;
  return isShareToken(candidate) ? candidate : null;
}
