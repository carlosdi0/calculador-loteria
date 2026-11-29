import "server-only";
import { neon } from "@neondatabase/serverless";

export type Sql = ReturnType<typeof neon>;

let sql: Sql | null = null;

/** Null when DATABASE_URL is not set. Only the server role ever connects. */
export function getSql(): Sql | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  sql ??= neon(url);
  return sql;
}
