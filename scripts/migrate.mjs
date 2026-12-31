// Runs one SQL migration on the database of DATABASE_URL.
//   node --env-file=.env.local scripts/migrate.mjs db/migrations/0003_national_draws.sql
// The whole file goes in one transaction: if anything fails, nothing changes.
import { readFileSync } from "node:fs";
import { Pool } from "@neondatabase/serverless";

const file = process.argv[2];
const url = process.env.DATABASE_URL;
if (!file || !url) {
  console.error(file ? "DATABASE_URL is not set" : "Usage: node scripts/migrate.mjs <file.sql>");
  process.exit(1);
}

// The endpoint id tells which Neon branch this is without showing the password.
console.log(`Database: ${new URL(url).hostname.split(".")[0]}`);

const pool = new Pool({ connectionString: url });
const client = await pool.connect();
try {
  const count = async () => (await client.query("select count(*)::int as n from public.tickets")).rows[0].n;
  await client.query("begin");
  const before = await count();
  await client.query(readFileSync(file, "utf8"));
  const after = await count();
  if (after !== before) throw new Error(`tickets went from ${before} to ${after}`);
  await client.query("commit");
  const { rows } = await client.query(
    "select column_name from information_schema.columns where table_schema = 'public' and table_name = 'tickets' order by ordinal_position",
  );
  console.log(`Done: ${file}. ${after} tickets kept.`);
  console.log(`Columns: ${rows.map((row) => row.column_name).join(", ")}`);
} catch (error) {
  await client.query("rollback").catch(() => {});
  console.error(`Nothing changed: ${error.message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
