// Real browser, real backend.
//   node --env-file=.env.local scripts/e2e-browser.mjs [baseUrl]   (default http://localhost:3121)
// Needs DATABASE_URL to read the pending email code and to remove the test users.
// The server must run with the real .env.local (accounts enabled). Creates a throwaway
// user without email by calling the sign-up route from the page, and always removes it.
// Routes: tickets are added and edited on /numeros, the account and sharing live on /cuenta,
// the read-only summary lives on /. The steps go to each route with page.goto.
import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { chromium } from "playwright-core";

const BASE = process.argv[2] ?? "http://localhost:3121";
const STAMP = Date.now();
const EMAIL = `ctl-test-ui-${STAMP}@example.com`;
const PASSWORD = `Pw-${Math.random().toString(36).slice(2)}-${STAMP}`;
const TIMEOUT = 10_000;

let pass = 0;
let fail = 0;
const report = (ok, name, detail = "") => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${!ok && detail ? ` -> ${detail}` : ""}`);
};

async function step(name, action) {
  try {
    await action();
    report(true, name);
  } catch (error) {
    report(false, name, String(error.message).split("\n")[0]);
  }
}

const seen = (locator) => locator.first().waitFor({ state: "visible", timeout: TIMEOUT });
const gone = (locator) => locator.first().waitFor({ state: "hidden", timeout: TIMEOUT });
const expectTrue = (value, what) => {
  if (!value) throw new Error(what);
};

const consoleErrors = [];
const failedRequests = [];
function watch(page, label) {
  page.on("console", (m) => m.type() === "error" && consoleErrors.push(`[${label}] ${m.text()}`));
  page.on("pageerror", (e) => consoleErrors.push(`[${label}] pageerror: ${e.message}`));
  page.on("requestfailed", (r) => failedRequests.push(`[${label}] FAILED ${r.method()} ${new URL(r.url()).pathname} ${r.failure()?.errorText}`));
  page.on("response", (r) => {
    if (r.status() >= 400) failedRequests.push(`[${label}] ${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`);
  });
}

const TRACED = /^\/api\/(tickets|share|auth)(\/|$)/;

/** Records account-related requests with a ms offset from the last reset(). */
function timeline(page) {
  let t0 = Date.now();
  const events = [];
  page.on("response", (r) => {
    const { pathname } = new URL(r.url());
    if (TRACED.test(pathname)) events.push({ at: Date.now() - t0, text: `${r.status()} ${r.request().method()} ${pathname}` });
  });
  return {
    reset() {
      t0 = Date.now();
      events.length = 0;
    },
    print(title) {
      console.log(`--- timeline: ${title}`);
      events.forEach((e) => console.log(`  +${String(e.at).padStart(5)} ms  ${e.text}`));
      if (events.length === 0) console.log("  (no requests)");
      return events.filter((e) => e.text.startsWith("401"));
    },
  };
}

/** In-page sampler: records what the person sees whenever it changes. */
async function startSampler(page) {
  await page.evaluate(() => {
    const samples = [];
    const t0 = performance.now();
    let last = "";
    const read = () => ({
      dialog: Boolean(document.querySelector("dialog[open]")),
      signedIn: document.body.innerText.includes("Has entrado como"),
      path: location.pathname,
      numbers: document.querySelectorAll(".numero").length,
      alerts: [...document.querySelectorAll('[role="alert"], .error, .aviso-error')].map((e) => e.textContent.trim()).filter(Boolean),
      loadingText: document.body.innerText.includes("Cargando tus números"),
    });
    const tick = () => {
      const now = read();
      const key = JSON.stringify(now);
      if (key !== last) {
        last = key;
        samples.push({ at: Math.round(performance.now() - t0), ...now });
      }
    };
    window.__sampler = { samples, timer: setInterval(tick, 20) };
    tick();
  });
}

async function stopSampler(page, title) {
  const samples = await page.evaluate(() => {
    clearInterval(window.__sampler.timer);
    return window.__sampler.samples;
  });
  console.log(`--- what the person saw: ${title}`);
  samples.forEach((x) =>
    console.log(
      `  +${String(x.at).padStart(5)} ms  ${x.path} dialog=${x.dialog} signedIn=${x.signedIn} numbers=${x.numbers} loading=${x.loadingText} alerts=${JSON.stringify(x.alerts)}`,
    ),
  );
  return samples;
}

async function newContext(browser) {
  return browser.newContext({ baseURL: BASE, locale: "es-ES", viewport: { width: 390, height: 844 } });
}

async function addTicket(page, { number, participation, note }) {
  // On a phone the form lives in a sheet behind the floating button.
  const opener = page.getByRole("button", { name: "Añadir número" });
  await page.locator("#numero, .flotante").first().waitFor({ state: "visible", timeout: TIMEOUT });
  const inSheet = await opener.isVisible();
  if (inSheet) await opener.click();
  await page.fill("#numero", number);
  if (participation) {
    await page.getByLabel("Participación", { exact: true }).check({ force: true });
    await page.fill("#importe", participation);
  }
  if (note) await page.fill("#nota", note);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await seen(page.locator(".numero", { hasText: number.padStart(5, "0") }));
  await seen(page.getByText(`Añadido el ${number.padStart(5, "0")}. Puedes apuntar otro.`));
  if (inSheet) await page.locator(".hoja-cerrar").click();
}

const deviceHolds = (page, text) =>
  page.evaluate((needle) => Object.values(localStorage).some((v) => v.includes(needle)), text);

async function sql(statement) {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  return neon(process.env.DATABASE_URL).query(statement);
}

async function main(browser) {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  watch(page, "tab1");
  const signOutTimeline = timeline(page);

  await step("guest: add a décimo through the form, it lands in localStorage", async () => {
    await page.goto("/numeros");
    await seen(page.getByRole("button", { name: "Añadir número" }));
    await addTicket(page, { number: "12345" });
    expectTrue(await deviceHolds(page, "12345"), "number not in localStorage");
  });

  await step("create throwaway account through the same-origin auth proxy", async () => {
    const status = await page.evaluate(
      async ([email, password]) => {
        const res = await fetch("/api/auth/sign-up/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, name: "Test UI" }),
        });
        return res.status;
      },
      [EMAIL, PASSWORD],
    );
    expectTrue(status === 200, `sign-up status ${status}`);
  });

  await step("reload on /cuenta: account card shows the email and the import notice, /numeros lists the number", async () => {
    await page.goto("/cuenta");
    await seen(page.getByText("Has entrado como"));
    await seen(page.getByText(EMAIL));
    await seen(page.getByText("Hemos guardado en tu cuenta el número que tenías en este dispositivo."));
    expectTrue(!(await deviceHolds(page, "12345")), "number still in localStorage");
    await page.goto("/numeros");
    await seen(page.locator(".numero", { hasText: "12345" }));
  });

  await step("reload again: session restored by cookie, number still listed, no notice", async () => {
    await page.goto("/cuenta");
    await seen(page.getByText(EMAIL));
    expectTrue((await page.getByText("Hemos guardado en tu cuenta").count()) === 0, "import notice shown again on /cuenta");
    await page.goto("/numeros");
    await seen(page.locator(".numero", { hasText: "12345" }));
    expectTrue((await page.getByText("Hemos guardado en tu cuenta").count()) === 0, "import notice shown again on /numeros");
  });

  await step("add a participación with a note", async () => {
    await addTicket(page, { number: "48", participation: "5", note: "Peña" });
    await seen(page.getByText("Peña", { exact: true }));
  });

  await step("edit the note in the sheet", async () => {
    await page.getByRole("button", { name: "Editar el 00048" }).click();
    await seen(page.getByRole("heading", { name: "Cambiar el 00048" }));
    await page.fill("#editar-nota", "Peña del bar");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await gone(page.getByRole("heading", { name: "Cambiar el 00048" }));
    await seen(page.getByText("Peña del bar", { exact: true }));
    await page.reload();
    await seen(page.getByText("Peña del bar", { exact: true }));
  });

  await step("change the number of a ticket already written down", async () => {
    await page.getByRole("button", { name: "Editar el 12345" }).click();
    await page.fill("#editar-numero", "54321");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await seen(page.locator(".numero", { hasText: "54321" }));
    await gone(page.locator(".numero", { hasText: "12345" }));
    await page.reload();
    await seen(page.locator(".numero", { hasText: "54321" }));
    expectTrue((await page.locator(".numero", { hasText: "12345" }).count()) === 0, "old number came back");
  });

  await step("remove 54321 from the sheet, with the confirmation", async () => {
    await page.getByRole("button", { name: "Editar el 54321" }).click();
    await page.getByRole("button", { name: "Quitar este número" }).click();
    await page.getByRole("button", { name: "Sí, quitar" }).click();
    await gone(page.locator(".numero", { hasText: "54321" }));
    await page.reload();
    await seen(page.locator(".numero", { hasText: "00048" }));
    expectTrue((await page.locator(".numero", { hasText: "54321" }).count()) === 0, "removed number came back");
  });

  let link = "";
  await step("share: press the button and read the link", async () => {
    await page.goto("/cuenta");
    await page.getByRole("button", { name: "Compartir mis números" }).click();
    await seen(page.getByRole("button", { name: "Copiar enlace" }));
    link = await page.inputValue("#enlace-compartir");
    expectTrue(/\/compartido#[0-9a-f]{32}$/.test(link), `unexpected link ${link}`);
  });

  await step("shared link in a fresh context shows the numbers read-only", async () => {
    const fresh = await newContext(browser);
    const other = await fresh.newPage();
    watch(other, "fresh");
    await other.goto(link);
    await seen(other.getByText("Estás viendo los números que alguien ha compartido contigo"));
    await seen(other.locator(".numero", { hasText: "00048" }));
    expectTrue((await other.locator(".numero", { hasText: "54321" }).count()) === 0, "removed number visible in share");
    expectTrue((await other.getByRole("button", { name: /Editar|Añadir/ }).count()) === 0, "page is not read-only");
    expectTrue((await fresh.cookies()).length === 0, "fresh context received cookies");
    await fresh.close();
  });

  await step("stop sharing, then the same link shows not found", async () => {
    await page.getByRole("button", { name: "Dejar de compartir" }).click();
    await page.getByRole("button", { name: "Sí, dejar de compartir" }).click();
    await seen(page.getByRole("button", { name: "Compartir mis números" }));
    const fresh = await newContext(browser);
    const other = await fresh.newPage();
    watch(other, "fresh2");
    await other.goto(link);
    await seen(other.getByText("Este enlace no existe o ya no se comparte"));
    await fresh.close();
  });

  console.log("--- second tab, sign out in tab 1");
  const tab2 = await ctx.newPage();
  watch(tab2, "tab2");
  await tab2.goto("/cuenta");
  await seen(tab2.getByText(EMAIL));
  await page.bringToFront();
  await startSampler(page);
  signOutTimeline.reset();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await seen(page.getByText("Tus números se guardan solo en este dispositivo"));
  await page.waitForTimeout(2500);
  signOutTimeline.print("sign out through the button");
  await stopSampler(page, "sign out");
  await tab2.bringToFront();
  await tab2.evaluate(() => {
    window.dispatchEvent(new Event("focus"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await tab2.waitForTimeout(3000);
  const tab2Signed = (await tab2.getByText(EMAIL).count()) > 0;
  console.log(`INFO tab 2 after sign-out in tab 1 (focus event, 3 s): ${tab2Signed ? "still shows signed in" : "switched to guest"}`);
  await tab2.reload();
  await tab2.waitForTimeout(1500);
  console.log(`INFO tab 2 after reload: ${(await tab2.getByText(EMAIL).count()) > 0 ? "signed in" : "guest"}`);
  await tab2.close();

  await step("sign in again (test-only password call), then delete the account with its confirmation", async () => {
    const status = await page.evaluate(
      async ([email, password]) =>
        (await fetch("/api/auth/sign-in/email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        })).status,
      [EMAIL, PASSWORD],
    );
    expectTrue(status === 200, `sign-in status ${status}`);
    await page.reload();
    await seen(page.getByText(EMAIL));
    await page.getByRole("button", { name: "Borrar mi cuenta y mis números" }).click();
    await seen(page.getByText("No se puede deshacer"));
    await page.getByRole("button", { name: "Sí, borrar todo" }).click();
    await seen(page.getByText("Tus números se guardan solo en este dispositivo"));
    expectTrue((await page.getByText("sigue registrada").count()) === 0, "account reported as still registered");
    await page.goto("/numeros");
    await seen(page.getByText("Aquí aparecerán los números que apuntes."));
    expectTrue((await page.locator(".numero").count()) === 0, "list not empty after deleting the account");
  });

  await step("after reload the app stays guest with an empty list", async () => {
    await page.goto("/cuenta");
    await seen(page.getByText("Tus números se guardan solo en este dispositivo"));
    expectTrue((await page.getByText(EMAIL).count()) === 0, "still signed in");
    await page.goto("/numeros");
    await seen(page.getByText("Aquí aparecerán los números que apuntes."));
    expectTrue((await page.locator(".numero").count()) === 0, "list not empty");
  });
  await ctx.close();

  await step("login dialog: invalid email gives a Spanish error and sends no request", async () => {
    const fresh = await newContext(browser);
    const p = await fresh.newPage();
    watch(p, "login");
    const sent = [];
    p.on("request", (r) => /email-otp|sign-in/.test(r.url()) && sent.push(r.url()));
    await p.goto("/cuenta");
    await p.getByRole("button", { name: "Guardar en mi cuenta", exact: true }).click();
    await p.fill("#login-email", "persona@sinpunto");
    await p.getByRole("button", { name: "Enviar código" }).click();
    await seen(p.getByRole("alert").filter({ hasText: "correo electrónico" }));
    expectTrue(sent.length === 0, `requests sent: ${sent.join(", ")}`);
    await fresh.close();
  });
}

async function otpFlow(browser) {
  const email = `ctl-test-otp-${STAMP}@example.com`;
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  watch(page, "otp");
  const tl = timeline(page);
  let code = null;

  await step("otp: guest adds a décimo, opens the dialog and asks for a code", async () => {
    await page.goto("/numeros");
    await addTicket(page, { number: "54321" });
    await page.goto("/cuenta");
    await page.getByRole("button", { name: "Guardar en mi cuenta", exact: true }).click();
    await page.fill("#login-email", email);
    await page.getByRole("button", { name: "Enviar código" }).click();
    await seen(page.locator("#login-code"));
  });

  await step("otp: read the pending code from the database", async () => {
    const rows = await sql(`select value from neon_auth.verification where identifier like '%${email}%' order by "createdAt" desc limit 3`);
    // The stored value is "<sha256(code) as base64url>:<attempts>": recover the code by hashing all 10^6 candidates.
    const stored = rows.map((row) => String(row.value).match(/^([A-Za-z0-9_-]{43}):\d+$/)?.[1]).find(Boolean);
    expectTrue(stored, "unexpected verification row format");
    for (let n = 0; n < 1_000_000 && !code; n++) {
      const candidate = String(n).padStart(6, "0");
      if (createHash("sha256").update(candidate).digest("base64url") === stored) code = candidate;
    }
    expectTrue(code, "no 6-digit code hashes to the stored value");
  });

  if (code) {
    const wrong = code.slice(0, 5) + String((Number(code[5]) + 1) % 10);
    await step("otp: a wrong code shows a Spanish error and keeps the dialog open", async () => {
      await page.fill("#login-code", wrong);
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await seen(page.getByRole("alert").filter({ hasText: "código" }));
      expectTrue(await page.locator("dialog[open]").count(), "dialog closed after a wrong code");
    });

    await step("otp: the right code signs in without a reload", async () => {
      await page.fill("#login-code", code);
      await startSampler(page);
      tl.reset();
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
      await gone(page.locator("dialog[open]"));
      await seen(page.getByText(email));
      await seen(page.getByText("Hemos guardado en tu cuenta el número que tenías en este dispositivo."));
      // The list lives on /numeros: go there through the menu (no reload) to check what the person sees.
      await page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: "Mis números" }).click();
      await seen(page.locator(".numero", { hasText: "54321" }));
      await page.waitForTimeout(2500);
      const samples = await stopSampler(page, "sign in with the emailed code (no reload)");
      const unauthorized = tl.print("sign in with the emailed code");
      console.log(`INFO 401 responses during sign-in: ${unauthorized.length}`);
      const closed = samples.findIndex((x) => !x.dialog);
      const afterClose = samples.slice(closed);
      const sawError = afterClose.some((x) => x.alerts.length > 0);
      const sawEmpty = afterClose.some((x) => x.path === "/numeros" && x.numbers === 0 && !x.loadingText);
      console.log(`INFO after the dialog closed: error visible=${sawError}, empty list while signed in=${sawEmpty}`);
      expectTrue(!sawError, `an error was visible after sign-in: ${JSON.stringify(afterClose.flatMap((x) => x.alerts))}`);
      expectTrue(!sawEmpty, "the list was empty for a moment after sign-in");
      expectTrue(!(await deviceHolds(page, "54321")), "number still in localStorage");
    });

    await step("otp: after a reload the same state", async () => {
      await startSampler(page).catch(() => {});
      tl.reset();
      await page.goto("/cuenta"); // full page load while signed in, as a reload would be
      await startSampler(page);
      await seen(page.getByText(email));
      await page.waitForTimeout(2000);
      const samples = await stopSampler(page, "reload while signed in with the OTP account");
      tl.print("reload while signed in with the OTP account");
      const alerts = samples.flatMap((x) => x.alerts);
      expectTrue(alerts.length === 0, `alert visible after reload: ${JSON.stringify(alerts)}`);
      await page.goto("/numeros");
      await seen(page.locator(".numero", { hasText: "54321" }));
    });

    await step("otp: delete the account through the UI", async () => {
      await page.goto("/cuenta");
      await page.getByRole("button", { name: "Borrar mi cuenta y mis números" }).click();
      await page.getByRole("button", { name: "Sí, borrar todo" }).click();
      await seen(page.getByText("Tus números se guardan solo en este dispositivo"));
      await page.goto("/numeros");
      await seen(page.getByText("Aquí aparecerán los números que apuntes."));
      expectTrue((await page.locator(".numero").count()) === 0, "list not empty after deleting");
    });
  }
  await ctx.close();
}

const IPHONE_AGENT =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

async function installFlow(browser) {
  await step("install: the manifest and its icons are served", async () => {
    const response = await fetch(`${BASE}/manifest.webmanifest`);
    expectTrue(response.ok, `manifest status ${response.status}`);
    const manifest = await response.json();
    expectTrue(manifest.display === "standalone" && manifest.start_url === "/", "manifest is not an installable app");
    for (const icon of manifest.icons) {
      const image = await fetch(new URL(icon.src, BASE));
      expectTrue(image.ok && image.headers.get("content-type") === "image/png", `icon ${icon.src} not served`);
    }
  });

  await step("install: an iPhone gets the steps, and \"Ahora no\" is remembered", async () => {
    const ctx = await browser.newContext({
      baseURL: BASE,
      locale: "es-ES",
      viewport: { width: 390, height: 844 },
      userAgent: IPHONE_AGENT,
      hasTouch: true,
    });
    const page = await ctx.newPage();
    await page.goto("/");
    await seen(page.getByText("Tenla a mano."));
    await page.getByRole("button", { name: "Instalar", exact: true }).click();
    await seen(page.getByText("Añadir a pantalla de inicio"));
    await page.locator(".hoja-cerrar").click();
    await page.getByRole("button", { name: "Ahora no" }).click();
    await gone(page.getByText("Tenla a mano."));
    await page.reload();
    await seen(page.getByRole("heading", { name: "Tus números" }));
    expectTrue((await page.getByText("Tenla a mano.").count()) === 0, "suggestion came back after a reload");
    await page.goto("/cuenta");
    await seen(page.getByRole("heading", { name: "Instalar la app" }));
    await ctx.close();
  });

  await step("install: a browser with its own dialog gets the button, and no offer means no suggestion", async () => {
    const ctx = await newContext(browser);
    const page = await ctx.newPage();
    await page.goto("/");
    await seen(page.getByRole("heading", { name: "Tus números" }));
    expectTrue((await page.getByText("Tenla a mano.").count()) === 0, "suggestion shown although the browser cannot install");
    await page.evaluate(() => {
      const offer = new Event("beforeinstallprompt", { cancelable: true });
      offer.prompt = async () => {
        window.__asked = true;
      };
      offer.userChoice = Promise.resolve({ outcome: "accepted" });
      window.dispatchEvent(offer);
    });
    await page.getByRole("button", { name: "Instalar", exact: true }).click();
    await page.locator("dialog").getByRole("button", { name: "Instalar", exact: true }).click();
    await gone(page.getByText("Tenla a mano."));
    expectTrue(await page.evaluate(() => window.__asked === true), "the browser dialog was not asked for");
    await ctx.close();
  });
}

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  await main(browser);
  await otpFlow(browser);
  await installFlow(browser);
} catch (error) {
  report(false, "unexpected abort", String(error.message).split("\n")[0]);
} finally {
  await browser.close();
  try {
    const removed = await sql(`delete from neon_auth."user" where email like 'ctl-test-ui-%@example.com' or email like 'ctl-test-otp-%@example.com' returning id`);
    console.log("cleanup users:", removed.length);
    try {
      const codes = await sql(`delete from neon_auth.verification where identifier like '%ctl-test-%@example.com%' returning id`);
      console.log("cleanup verification rows:", codes.length);
    } catch (error) {
      console.log("cleanup verification rows: not allowed/failed:", String(error.message).split("\n")[0]);
    }
    const [left] = await sql(`select (select count(*) from neon_auth.verification)::int as codes, (select count(*) from neon_auth."user")::int as users`);
    console.log(`left in the database: users=${left.users} verification rows=${left.codes}`);
  } catch (error) {
    report(false, "cleanup", String(error.message).split("\n")[0]);
  }
}

console.log("--- console errors:", consoleErrors.length ? "" : "none");
consoleErrors.forEach((line) => console.log(line));
console.log("--- failed requests:", failedRequests.length ? "" : "none");
failedRequests.forEach((line) => console.log(line));
console.log(`TOTAL ${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
