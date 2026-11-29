// End-to-end checks of the account API against a running server.
//   node scripts/e2e-api.mjs [baseUrl]        (default http://localhost:3111)
// Needs DATABASE_URL in the environment only to clean up test users by SQL;
// if the database refuses that it falls back to the Neon CLI (set NEON_PROJECT_ID).
import { execFileSync } from "node:child_process";
import { neon } from "@neondatabase/serverless";

const BASE = process.argv[2] ?? "http://localhost:3111";
const ORIGIN = new URL(BASE).origin;
const PROJECT_ID = process.env.NEON_PROJECT_ID;
const TAG = Math.random().toString(36).slice(2, 7);
const STAMP = Date.now();

let pass = 0;
let fail = 0;
function check(name, condition, detail = "") {
  if (condition) {
    pass++;
    console.log(`PASS ${name}`);
  } else {
    fail++;
    console.log(`FAIL ${name}${detail ? ` -> ${detail}` : ""}`);
  }
}

class Client {
  jar = new Map();
  async call(method, path, { json, origin = ORIGIN, cookies = true } = {}) {
    const headers = {};
    if (origin) headers.Origin = origin;
    if (json !== undefined) headers["Content-Type"] = "application/json";
    if (cookies && this.jar.size) {
      headers.Cookie = [...this.jar].map(([k, v]) => `${k}=${v}`).join("; ");
    }
    const res = await fetch(BASE + path, {
      method,
      headers,
      body: json === undefined ? undefined : JSON.stringify(json),
      redirect: "manual",
    });
    for (const line of res.headers.getSetCookie?.() ?? []) {
      const [pair, ...attrs] = line.split(";");
      const eq = pair.indexOf("=");
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const expired = attrs.some((a) => /^\s*max-age=0/i.test(a)) || value === "";
      if (expired) this.jar.delete(name);
      else this.jar.set(name, value);
    }
    let body = null;
    try {
      body = await res.json();
    } catch {}
    return { status: res.status, body, headers: res.headers };
  }
}

const ticket = (n, extra = {}) => ({
  draw: "navidad", year: 2026, number: String(n).padStart(5, "0"), amountCents: 2000, note: "", ...extra,
});

async function signUp(label) {
  const c = new Client();
  const email = `ctl-test-${TAG}${label}-${STAMP}@example.com`;
  const res = await c.call("POST", "/api/auth/sign-up/email", {
    json: { email, password: `Pw-${TAG}-${STAMP}-xx`, name: `Test ${label}` },
  });
  const id = res.body?.user?.id ?? null;
  return { c, email, id, res };
}

const createdIds = [];
async function cleanup() {
  const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
  for (const id of createdIds) {
    let done = false;
    if (sql) {
      try {
        await sql`delete from neon_auth."user" where id = ${id}::uuid`;
        done = true;
        console.log(`cleanup: deleted user ${id} by SQL`);
      } catch (e) {
        console.log(`cleanup: SQL delete refused (${e.code ?? "error"})`);
      }
    }
    if (!done && !PROJECT_ID) {
      console.log(`cleanup: FAILED to delete user ${id}: set NEON_PROJECT_ID to retry with the Neon CLI`);
    } else if (!done) {
      try {
        execFileSync("npx", ["-y", "neon@latest", "neon-auth", "user", "delete", id, "--project-id", PROJECT_ID], { stdio: "pipe" });
        console.log(`cleanup: deleted user ${id} by CLI`);
      } catch (e) {
        console.log(`cleanup: FAILED to delete user ${id}: ${String(e.message).split("\n")[0]}`);
      }
    }
  }
  if (sql) {
    const [{ users }] = await sql`select count(*)::int as users from neon_auth."user"`;
    const [{ tickets }] = await sql`select count(*)::int as tickets from public.tickets`;
    const [{ shares }] = await sql`select count(*)::int as shares from public.shares`;
    console.log(`final counts: users=${users} tickets=${tickets} shares=${shares}`);
  }
}

async function main() {
  const a = await signUp("a");
  const b = await signUp("b");
  if (a.id) createdIds.push(a.id);
  if (b.id) createdIds.push(b.id);
  check("sign-up user A through the proxy", a.res.status === 200 && !!a.id, `status ${a.res.status}`);
  check("sign-up user B through the proxy", b.res.status === 200 && !!b.id, `status ${b.res.status}`);
  if (!a.id || !b.id) throw new Error("cannot continue without both users");
  const A = a.c;
  const B = b.c;

  const sessionA = await A.call("GET", "/api/auth/get-session");
  check("session restored for A", sessionA.body?.user?.id === a.id || sessionA.body?.session != null, JSON.stringify(sessionA.body)?.slice(0, 80));

  // Unauthenticated and cross-site
  const anon = new Client();
  for (const [m, p, json] of [
    ["GET", "/api/tickets"], ["POST", "/api/tickets", ticket(1)], ["PATCH", "/api/tickets/00000000-0000-4000-8000-000000000000", { note: "x" }],
    ["DELETE", "/api/tickets/00000000-0000-4000-8000-000000000000"], ["GET", "/api/share"], ["POST", "/api/share"], ["DELETE", "/api/share"], ["DELETE", "/api/account"],
  ]) {
    const r = await anon.call(m, p, { json });
    check(`unauthenticated ${m} ${p.slice(0, 18)} -> 401`, r.status === 401, `status ${r.status}`);
  }
  const noOrigin = await A.call("POST", "/api/tickets", { json: ticket(1), origin: null });
  check("mutating call without Origin -> 403", noOrigin.status === 403, `status ${noOrigin.status}`);
  const evil = await A.call("POST", "/api/tickets", { json: ticket(1), origin: "https://evil.example" });
  check("mutating call with foreign Origin -> 403", evil.status === 403, `status ${evil.status}`);
  const cc = await A.call("GET", "/api/tickets");
  check("responses are no-store", cc.headers.get("cache-control") === "no-store");

  // Create and isolation
  const ta = await A.call("POST", "/api/tickets", { json: ticket(11, { note: "de A" }) });
  check("A creates a ticket", ta.status === 201 && ta.body?.ticket?.number === "00011", `status ${ta.status}`);
  const idA = ta.body?.ticket?.id;
  const tb = await B.call("POST", "/api/tickets", { json: ticket(22) });
  check("B creates a ticket", tb.status === 201, `status ${tb.status}`);
  const idB = tb.body?.ticket?.id;

  const listA = await A.call("GET", "/api/tickets");
  const listB = await B.call("GET", "/api/tickets");
  check("A sees only its own ticket", listA.body?.tickets?.length === 1 && listA.body.tickets[0].id === idA);
  check("B sees only its own ticket", listB.body?.tickets?.length === 1 && listB.body.tickets[0].id === idB);

  const patchOther = await A.call("PATCH", `/api/tickets/${idB}`, { json: { note: "hack" } });
  check("A cannot edit B's ticket (404)", patchOther.status === 404, `status ${patchOther.status}`);
  const delOther = await A.call("DELETE", `/api/tickets/${idB}`);
  check("A cannot delete B's ticket (404)", delOther.status === 404, `status ${delOther.status}`);
  const stillB = await B.call("GET", "/api/tickets");
  check("B's ticket is untouched", stillB.body?.tickets?.[0]?.note === "");

  const patchOwn = await A.call("PATCH", `/api/tickets/${idA}`, { json: { amountCents: 500, note: "  nota " } });
  check("A edits own ticket (trimmed note)", patchOwn.status === 200 && patchOwn.body?.ticket?.amountCents === 500 && patchOwn.body.ticket.note === "nota", `status ${patchOwn.status}`);
  const badId = await A.call("PATCH", "/api/tickets/not-a-uuid", { json: { note: "x" } });
  check("malformed id -> 404", badId.status === 404, `status ${badId.status}`);

  // Validation
  const bad = [
    ["number too short", ticket(1, { number: "123" })],
    ["number with letters", ticket(1, { number: "12a45" })],
    ["amount zero", ticket(1, { amountCents: 0 })],
    ["amount fraction", ticket(1, { amountCents: 1.5 })],
    ["amount too big", ticket(1, { amountCents: 2_000_001 })],
    ["note too long", ticket(1, { note: "x".repeat(201) })],
    ["unknown draw", ticket(1, { draw: "gordo" })],
    ["silly year", ticket(1, { year: 1900 })],
    ["user_id smuggled is ignored, not accepted as other user", null],
  ];
  for (const [name, body] of bad) {
    if (body === null) continue;
    const r = await A.call("POST", "/api/tickets", { json: body });
    check(`invalid body rejected: ${name}`, r.status === 400, `status ${r.status}`);
  }
  const smuggle = await A.call("POST", "/api/tickets", { json: { ...ticket(33), user_id: b.id, userId: b.id } });
  const afterSmuggle = await B.call("GET", "/api/tickets");
  check("a user_id in the body cannot plant a ticket on another user", smuggle.status === 201 && afterSmuggle.body.tickets.length === 1);
  const notJson = await A.call("POST", "/api/tickets", { json: undefined });
  check("empty body rejected", notJson.status === 400, `status ${notJson.status}`);
  const arr = await A.call("POST", "/api/tickets", { json: [ticket(1)] });
  check("array body rejected", arr.status === 400, `status ${arr.status}`);
  const empty = await A.call("PATCH", `/api/tickets/${idA}`, { json: {} });
  check("empty patch rejected", empty.status === 400, `status ${empty.status}`);
  const huge = await A.call("POST", "/api/tickets", { json: { tickets: [ticket(1)], pad: "x".repeat(300 * 1024) } });
  check("oversized body rejected (413)", huge.status === 413, `status ${huge.status}`);
  const tooMany = await A.call("POST", "/api/tickets", { json: { tickets: Array.from({ length: 301 }, (_, i) => ticket(i)) } });
  check("batch above 300 rejected (400)", tooMany.status === 400, `status ${tooMany.status}`);

  // Batch import (B has 1) and the 300 limit
  const batch = await B.call("POST", "/api/tickets", { json: { tickets: Array.from({ length: 10 }, (_, i) => ticket(100 + i, { note: `n${i}` })) } });
  check("batch import works", batch.status === 201 && batch.body?.tickets?.length === 10, `status ${batch.status}`);
  check("batch keeps the order", batch.body?.tickets?.map((t) => t.note).join(",") === Array.from({ length: 10 }, (_, i) => `n${i}`).join(","));
  const listB2 = await B.call("GET", "/api/tickets");
  check("list is oldest first", listB2.body?.tickets?.length === 11 && listB2.body.tickets[1].note === "n0");
  const fill = await B.call("POST", "/api/tickets", { json: { tickets: Array.from({ length: 289 }, (_, i) => ticket(i % 100000)) } });
  check("B fills up to exactly 300", fill.status === 201, `status ${fill.status} ${JSON.stringify(fill.body)}`);
  const over = await B.call("POST", "/api/tickets", { json: ticket(7) });
  check("301st ticket rejected with 409 limit", over.status === 409 && over.body?.code === "limit", `status ${over.status} ${JSON.stringify(over.body)}`);
  const overBatch = await B.call("POST", "/api/tickets", { json: { tickets: [ticket(8), ticket(9)] } });
  check("batch over the limit rejected atomically", overBatch.status === 409, `status ${overBatch.status}`);
  const count300 = await B.call("GET", "/api/tickets");
  check("still exactly 300 after rejections", count300.body?.tickets?.length === 300);
  const raceTickets = await Promise.all(Array.from({ length: 5 }, () => A.call("POST", "/api/tickets", { json: ticket(5) })));
  check("concurrent inserts succeed for A (well under limit)", raceTickets.every((r) => r.status === 201));

  // Share
  const s0 = await A.call("GET", "/api/share");
  check("A has no share at first", s0.status === 200 && s0.body?.token === null);
  const [s1, s2] = await Promise.all([A.call("POST", "/api/share"), A.call("POST", "/api/share")]);
  const token = s1.body?.token;
  check("share create is idempotent (concurrent)", /^[0-9a-f]{32}$/.test(token ?? "") && s1.body.token === s2.body?.token);
  const s3 = await A.call("POST", "/api/share");
  check("share create again returns the same token", s3.body?.token === token);
  const s4 = await A.call("GET", "/api/share");
  check("GET share returns the token", s4.body?.token === token);

  const pub = new Client();
  const shared = await pub.call("POST", "/api/compartido", { json: { token }, origin: null, cookies: false });
  check("public route returns the owner's tickets", shared.status === 200 && shared.body?.tickets?.length === 7 && shared.body.tickets.every((t) => t.id !== idB), `status ${shared.status} n=${shared.body?.tickets?.length}`);
  check("public response has no user id", !JSON.stringify(shared.body).includes(a.id));
  const unknown = await pub.call("POST", "/api/compartido", { json: { token: "0".repeat(32) }, origin: null });
  check("unknown token -> 404", unknown.status === 404, `status ${unknown.status}`);
  for (const t of ["nope", "A".repeat(32), "", null, 5, `${token}x`]) {
    const r = await pub.call("POST", "/api/compartido", { json: { token: t }, origin: null });
    check(`malformed token ${JSON.stringify(t)?.slice(0, 12)} -> 404`, r.status === 404, `status ${r.status}`);
  }
  const noBody = await pub.call("POST", "/api/compartido", { origin: null });
  check("public route without body -> 400", noBody.status === 400, `status ${noBody.status}`);
  const getPub = await pub.call("GET", `/api/compartido?token=${token}`);
  check("token in the URL is not accepted (GET -> 405)", getPub.status === 405, `status ${getPub.status}`);

  const delOtherShare = await B.call("DELETE", "/api/share");
  const stillShared = await pub.call("POST", "/api/compartido", { json: { token }, origin: null });
  check("B's DELETE /api/share does not remove A's link", delOtherShare.status === 200 && stillShared.status === 200);

  const emptyShareUser = await B.call("POST", "/api/share");
  const emptyTok = emptyShareUser.body?.token;
  await B.call("DELETE", "/api/share");
  void emptyTok;

  const off = await A.call("DELETE", "/api/share");
  const gone = await pub.call("POST", "/api/compartido", { json: { token }, origin: null });
  check("after turning sharing off the token returns 404", off.status === 200 && gone.status === 404, `status ${gone.status}`);
  const s5 = await A.call("POST", "/api/share");
  check("re-enabling gives a new token", s5.body?.token && s5.body.token !== token);

  // Email code endpoint reachability (invalid address only: nothing is sent)
  const otp = await new Client().call("POST", "/api/auth/email-otp/send-verification-otp", { json: { email: "not-an-email", type: "sign-in" } });
  console.log(`INFO email-otp with an invalid address -> ${otp.status} ${JSON.stringify(otp.body)?.slice(0, 160)}`);
  check("email-otp endpoint reachable and rejects an invalid address", otp.status >= 400 && otp.status < 500, `status ${otp.status}`);

  // Sign-out
  const out = await B.call("POST", "/api/auth/sign-out", { json: {} });
  check("sign-out succeeds", out.status === 200, `status ${out.status}`);
  const afterOut = await B.call("GET", "/api/tickets");
  check("after sign-out B gets 401", afterOut.status === 401, `status ${afterOut.status}`);
  const sessAfter = await B.call("GET", "/api/auth/get-session");
  check("after sign-out there is no session", !sessAfter.body || !sessAfter.body.user, JSON.stringify(sessAfter.body)?.slice(0, 80));

  // Account deletion (A)
  const oldCookies = new Client();
  oldCookies.jar = new Map(A.jar);
  const bBefore = await B.call("POST", "/api/auth/sign-in/email", { json: { email: b.email, password: `Pw-${TAG}-${STAMP}-xx` } });
  const del = await A.call("DELETE", "/api/account");
  console.log(`INFO DELETE /api/account -> ${del.status} ${JSON.stringify(del.body)}`);
  check("account deletion answers ok with accountRemoved true", del.status === 200 && del.body?.ok === true && del.body?.accountRemoved === true, JSON.stringify(del.body));
  const gonePub = await pub.call("POST", "/api/compartido", { json: { token: s5.body.token }, origin: null });
  check("A's share link answers 404 after deletion", gonePub.status === 404, `status ${gonePub.status}`);
  const afterDel = await A.call("GET", "/api/tickets");
  check("after deletion A's own client gets 401", afterDel.status === 401, `status ${afterDel.status}`);
  const replay = await oldCookies.call("GET", "/api/tickets");
  check("the old cookies replayed get 401 (no cached session survives)", replay.status === 401, `status ${replay.status}`);
  const replayWrite = await oldCookies.call("POST", "/api/tickets", { json: ticket(1) });
  check("the old cookies cannot write either", replayWrite.status === 401, `status ${replayWrite.status}`);
  const signIn = await new Client().call("POST", "/api/auth/sign-in/email", { json: { email: a.email, password: `Pw-${TAG}-${STAMP}-xx` } });
  check("the deleted user cannot sign in again", signIn.status >= 400 && !signIn.body?.user, `status ${signIn.status}`);
  const again = await signUp("a");
  if (again.id) createdIds.push(again.id);
  check("signing up again with the same email creates a new account", again.res.status === 200 && !!again.id && again.id !== a.id, `status ${again.res.status}`);
  if (again.id) {
    const fresh = await again.c.call("GET", "/api/tickets");
    check("the new account starts empty", fresh.status === 200 && fresh.body?.tickets?.length === 0, `status ${fresh.status}`);
  }
  const bAfter = await B.call("POST", "/api/auth/sign-in/email", { json: { email: b.email, password: `Pw-${TAG}-${STAMP}-xx` } });
  const bList = await B.call("GET", "/api/tickets");
  check("the other user is untouched (still signs in, 300 tickets intact)", bBefore.status === 200 && bAfter.status === 200 && bList.body?.tickets?.length === 300, `status ${bAfter.status} n=${bList.body?.tickets?.length}`);
}

try {
  await main();
} catch (e) {
  fail++;
  console.log(`FAIL unexpected error -> ${e.message}`);
} finally {
  await cleanup();
  console.log(`\nRESULT: ${pass} PASS, ${fail} FAIL`);
  process.exit(fail > 0 ? 1 : 0);
}
