// Usage: node scripts/screenshots.mjs <outDir>
// Covers every route: / (home), the draw picker, /numeros (add and edit), /cuenta (account and sharing),
// /compartido and /privacidad, in a phone and a desktop viewport.
// Needs a server on BASE_URL (default :3121) and, for the login dialog, a
// second one on CLOUD_URL (default :3122) started with NEXT_PUBLIC_ACCOUNTS_ENABLED=true (account routes are faked).
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const outDir = process.argv[2];
if (!outDir) {
  console.error("Usage: node scripts/screenshots.mjs <outDir>");
  process.exit(1);
}
const BASE_URL = process.env.BASE_URL ?? "http://localhost:3121";
const CLOUD_URL = process.env.CLOUD_URL ?? "http://localhost:3122";
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];
const TIMEOUT = 10_000;

const problems = [];

async function expectVisible(locator, what) {
  try {
    await locator.first().waitFor({ state: "visible", timeout: TIMEOUT });
  } catch {
    throw new Error(`Expected to find: ${what}`);
  }
}

async function shot(page, viewport, name) {
  const file = path.join(outDir, `${viewport.name}-${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  if (overflow > 0) problems.push(`${viewport.name}-${name}: horizontal overflow of ${overflow}px`);
  console.log("saved", file);
}

async function newPage(browser, viewport, baseURL) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    baseURL,
    locale: "es-ES",
  });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") console.log(`[console.error ${viewport.name}]`, message.text());
  });
  page.on("pageerror", (error) => problems.push(`pageerror ${viewport.name}: ${error.message}`));
  return page;
}

/** On a phone the add form lives in a sheet behind the floating button. True if it had to be opened. */
async function openAddForm(page) {
  const opener = page.getByRole("button", { name: "Añadir número" });
  await expectVisible(page.locator("#numero, .flotante").first(), "add form or its floating button");
  const inSheet = await opener.isVisible();
  if (inSheet) await opener.click();
  await expectVisible(page.getByRole("heading", { name: "Añadir un número" }), "add form");
  return inSheet;
}

async function addTicket(page, { number, participation, note }) {
  await page.fill("#numero", number);
  if (participation) {
    await page.getByLabel("Participación", { exact: true }).check({ force: true });
    await page.fill("#importe", participation);
  }
  if (note) await page.fill("#nota", note);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expectVisible(page.locator(".numero", { hasText: number.padStart(5, "0") }), `ticket ${number} in list`);
}

async function mainFlow(browser, viewport) {
  const page = await newPage(browser, viewport, BASE_URL);
  await page.goto("/");
  await expectVisible(page.getByRole("link", { name: "Apuntar mis números" }), "empty home with link to /numeros");
  await shot(page, viewport, "a-empty");

  await page.goto("/numeros");
  await expectVisible(page.getByText("Aquí aparecerán los números que apuntes."), "empty list");
  await shot(page, viewport, "a2-numbers-empty");

  const inSheet = await openAddForm(page);
  if (inSheet) await shot(page, viewport, "a3-add-sheet");
  await addTicket(page, { number: "79432" });
  await addTicket(page, { number: "48", participation: "5", note: "Peña del bar" });
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expectVisible(page.getByRole("alert").filter({ hasText: "5 cifras" }), "validation error");
  await shot(page, viewport, "b-added");
  if (inSheet) await page.locator(".hoja-cerrar").click();

  await page.reload();
  await expectVisible(page.locator(".numero", { hasText: "00048" }), "00048 after reload");
  await expectVisible(page.locator(".numero", { hasText: "79432" }), "79432 after reload");
  await expectVisible(page.getByText("Peña del bar"), "note after reload");
  await shot(page, viewport, "c-reloaded");

  await page.getByRole("button", { name: "Editar el 79432" }).click();
  await expectVisible(page.getByRole("button", { name: "Guardar cambios" }), "edit sheet");
  await shot(page, viewport, "c1-edit-sheet");
  await page.getByRole("button", { name: "Quitar este número" }).click();
  await expectVisible(page.getByRole("button", { name: "Sí, quitar" }), "remove confirmation");
  await shot(page, viewport, "c2-confirm-remove");

  await page.goto("/");
  await expectVisible(page.locator(".numero", { hasText: "00048" }), "00048 in the read-only home list");
  if ((await page.getByRole("button", { name: /^Editar/ }).count()) > 0) throw new Error("Home list is not read-only");
  await shot(page, viewport, "c3-home-with-numbers");

  await page.getByRole("button", { name: "Ver un ejemplo con el sorteo de 2025" }).click();
  await expectVisible(page.getByRole("button", { name: "Salir del ejemplo" }), "demo banner");
  await expectVisible(page.getByText("Lista oficial"), "official badge in demo");
  await expectVisible(page.getByText("¡Te ha tocado!"), "winner summary in demo");
  await shot(page, viewport, "d-demo");

  await page.goto("/privacidad");
  await expectVisible(page.getByRole("heading", { name: "Privacidad" }), "privacy heading");
  await shot(page, viewport, "e-privacy");
  await page.context().close();
}

const pickerRow = (page, text) => page.locator(".sorteos li button", { hasText: text });

/** Another draw: picking it, its own décimo price and, once held, its prizes by ending. */
async function drawsFlow(browser, viewport) {
  const page = await newPage(browser, viewport, BASE_URL);
  await page.goto("/numeros");
  await page.getByRole("button", { name: "Otros sorteos" }).click();
  await expectVisible(page.getByRole("heading", { name: "Elige el sorteo" }), "draw picker");
  await shot(page, viewport, "m1-picker");
  await page.getByLabel("Especiales").check({ force: true });
  await expectVisible(pickerRow(page, "Sorteo de El Niño").or(pickerRow(page, /Extraordinario/)).first(), "special draws");
  if (await pickerRow(page, "Décimo a 3 €").count()) throw new Error("a Thursday draw among the specials");
  await shot(page, viewport, "m1b-picker-specials");
  await page.getByLabel("Todos").check({ force: true });
  await page.getByLabel("Ya celebrados").check({ force: true });
  await shot(page, viewport, "m2-picker-held");
  await pickerRow(page, "Décimo a 3 €").first().click();
  await expectVisible(page.getByRole("heading", { name: /Apuntados para el jueves/ }), "Thursday list");

  await openAddForm(page);
  await expectVisible(page.getByText("Décimo a 3 €"), "price of the Thursday draw in the form");
  await addTicket(page, { number: "12345" });
  await expectVisible(page.locator(".juegas", { hasText: "1 décimo · 3 €" }), "a décimo of 3 €");

  await page.goto("/");
  await expectVisible(page.locator(".numero", { hasText: "12345" }).or(page.getByRole("button", { name: /^Jueves/ })), "home");
  await page.getByRole("button", { name: /^Jueves/ }).first().click();
  await expectVisible(page.getByText("Últimas 2 cifras"), "prizes by ending");
  await shot(page, viewport, "m3-thursday-results");
  await page.context().close();
}

async function loginFlow(browser, viewport) {
  const page = await newPage(browser, viewport, CLOUD_URL);
  await installFakeBackend(page.context(), { signedIn: false });
  await page.goto("/cuenta");
  await expectVisible(page.getByText("Nadie más puede verlos"), "guest account text");
  await shot(page, viewport, "f0-account-guest");
  await page.getByRole("button", { name: "Guardar en mi cuenta", exact: true }).click();
  await expectVisible(page.getByRole("button", { name: "Continuar con Google" }), "login dialog");
  await shot(page, viewport, "f1-login-email");

  await page.fill("#login-email", "persona@example.com");
  await page.getByRole("button", { name: "Enviar código" }).click();
  await expectVisible(page.locator("#login-code"), "code step");
  await shot(page, viewport, "f2-login-code");
  await page.context().close();
}


// ---- Fake account backend: our own same-origin routes, nothing reaches Neon ----
const SHARE_TOKEN = "0123456789abcdef0123456789abcdef";
const FAKE_USER = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "persona@example.com",
  name: "Persona",
  emailVerified: true,
  image: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const FAKE_SESSION = {
  id: "fake-session",
  userId: FAKE_USER.id,
  token: "fake-token",
  expiresAt: "2099-01-01T00:00:00.000Z",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

/** The next big draw: the app opens with it when it has numbers. */
function nextBigDraw() {
  const now = new Date();
  const year = now.getFullYear();
  if (now < new Date(`${year}-01-06T11:00:00Z`)) return { draw: "nino", year, date: `${year}-01-06` };
  if (now < new Date(`${year}-12-22T08:00:00Z`)) return { draw: "navidad", year, date: `${year}-12-22` };
  return { draw: "nino", year: year + 1, date: `${year + 1}-01-06` };
}

function fakeTickets() {
  const draw = nextBigDraw();
  const ticket = (n, number, amountCents, note) => ({
    id: `00000000-0000-4000-8000-00000000010${n}`,
    ...draw,
    number,
    amountCents,
    note,
    createdAt: `2026-11-0${n}T10:00:00.000Z`,
  });
  return [ticket(1, "79432", 2000, "Del trabajo"), ticket(2, "00048", 500, "Peña del bar"), ticket(3, "27182", 4000, "")];
}

const unfaked = new Set();

async function installFakeBackend(context, { signedIn, shareToken = null, sharedValid = false }) {
  let currentShare = shareToken;
  await context.route(
    (url) => /^\/api\/(auth|tickets|share|compartido|account)(\/|$)/.test(url.pathname),
    (route) => {
      const request = route.request();
      const { pathname } = new URL(request.url());
      const method = request.method();
      const reply = (status, body) =>
        route.fulfill({ status, contentType: "application/json", body: body === undefined ? "{}" : JSON.stringify(body) });

      if (pathname.startsWith("/api/auth/get-session")) {
        return reply(200, signedIn ? { session: FAKE_SESSION, user: FAKE_USER } : null);
      }
      if (pathname.startsWith("/api/auth/email-otp")) return reply(200, { success: true });
      if (pathname.startsWith("/api/auth/")) {
        unfaked.add(`${method} ${pathname}`);
        return reply(200, signedIn ? { session: FAKE_SESSION, user: FAKE_USER } : null);
      }
      if (pathname === "/api/tickets" && method === "GET") return reply(200, { tickets: signedIn ? fakeTickets() : [] });
      if (pathname === "/api/share") {
        if (method === "GET") return reply(200, { token: currentShare });
        if (method === "POST") {
          currentShare = SHARE_TOKEN;
          return reply(200, { token: SHARE_TOKEN });
        }
        if (method === "DELETE") {
          currentShare = null;
          return reply(200, { ok: true });
        }
      }
      if (pathname === "/api/compartido" && method === "POST") {
        return sharedValid ? reply(200, { tickets: fakeTickets() }) : reply(404, { code: "not_found" });
      }
      if (pathname === "/api/account" && method === "DELETE") return reply(200, { ok: true, accountRemoved: true });
      problems.push(`unexpected request: ${method} ${pathname}`);
      return reply(404, { code: "not_found" });
    },
  );
}

async function signedInFlow(browser, viewport) {
  const page = await newPage(browser, viewport, CLOUD_URL);
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: CLOUD_URL });
  await installFakeBackend(page.context(), { signedIn: true });
  await page.goto("/");
  await expectVisible(page.locator(".numero", { hasText: "79432" }), "signed-in tickets on home");
  await shot(page, viewport, "k-home-signed-in");
  await page.goto("/numeros");
  await expectVisible(page.getByRole("button", { name: /^Editar/ }).first(), "signed-in tickets with actions on /numeros");
  await shot(page, viewport, "l-numbers-signed-in");
  await page.goto("/cuenta");
  await expectVisible(page.getByText("persona@example.com"), "signed-in email");
  await expectVisible(page.getByRole("button", { name: "Compartir mis números" }), "share button (off)");
  await shot(page, viewport, "g1-signed-in-share-off");

  await page.getByRole("button", { name: "Compartir mis números" }).click();
  await expectVisible(page.getByRole("button", { name: "Copiar enlace" }), "share on");
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expectVisible(page.getByText("Copiado."), "copied confirmation");
  const link = await page.inputValue("#enlace-compartir");
  if (!link.endsWith(`/compartido#${SHARE_TOKEN}`)) throw new Error(`Unexpected share link: ${link}`);
  await shot(page, viewport, "g2-share-on");

  await page.getByRole("button", { name: "Dejar de compartir" }).click();
  await expectVisible(page.getByRole("button", { name: "Sí, dejar de compartir" }), "stop-sharing confirmation");
  await shot(page, viewport, "g3-stop-sharing-confirm");
  await page.getByRole("button", { name: "Sí, dejar de compartir" }).click();
  await expectVisible(page.getByRole("button", { name: "Compartir mis números" }), "share off again");

  await page.getByRole("button", { name: "Borrar mi cuenta y mis números" }).click();
  await expectVisible(page.getByRole("button", { name: "Sí, borrar todo" }), "delete-account confirmation");
  await shot(page, viewport, "g4-delete-account-confirm");
  await page.context().close();
}

async function sharedFlow(browser, viewport) {
  const valid = await newPage(browser, viewport, CLOUD_URL);
  await installFakeBackend(valid.context(), { signedIn: false, sharedValid: true });
  await valid.goto(`/compartido#${SHARE_TOKEN}`);
  await expectVisible(valid.getByText("Estás viendo los números que alguien ha compartido contigo"), "shared banner");
  await expectVisible(valid.locator(".numero", { hasText: "79432" }), "shared ticket");
  if ((await valid.locator(".numero").count()) !== 3) throw new Error("Expected 3 shared tickets");
  if ((await valid.getByRole("button", { name: /Editar|Añadir/ }).count()) > 0) throw new Error("Shared page is not read-only");
  await shot(valid, viewport, "h-shared-valid");
  await valid.context().close();

  const gone = await newPage(browser, viewport, CLOUD_URL);
  await installFakeBackend(gone.context(), { signedIn: false, sharedValid: false });
  await gone.goto(`/compartido#${SHARE_TOKEN}`);
  await expectVisible(gone.getByText("Este enlace no existe o ya no se comparte"), "not-found state");
  await shot(gone, viewport, "i-shared-notfound");
  await gone.context().close();

  const bare = await newPage(browser, viewport, CLOUD_URL);
  await installFakeBackend(bare.context(), { signedIn: false });
  await bare.goto("/compartido");
  await expectVisible(bare.getByText("Este enlace no existe o ya no se comparte"), "no-fragment state");
  await shot(bare, viewport, "j-shared-nofragment");
  await bare.context().close();
}

async function noCloudCheck(browser) {
  const page = await newPage(browser, VIEWPORTS[0], BASE_URL);
  await page.goto("/cuenta");
  await expectVisible(page.getByText("Nadie más puede verlos"), "guest account text");
  if ((await page.getByRole("button", { name: "Guardar en mi cuenta", exact: true }).count()) > 0) {
    throw new Error("Login button visible although cloud is unavailable");
  }
  await page.context().close();
}

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const flows = [mainFlow, drawsFlow, loginFlow, signedInFlow, sharedFlow];
  // Every flow has its own browser context, so the two viewports can go at once.
  await Promise.all(
    VIEWPORTS.map(async (viewport) => {
      for (const flow of flows) await flow(browser, viewport);
    }),
  );
  await noCloudCheck(browser);
} finally {
  await browser.close();
}
if (unfaked.size > 0) console.log("auth routes answered with a generic fake:", [...unfaked].join(", "));
if (problems.length > 0) {
  console.error("PROBLEMS:\n" + problems.join("\n"));
  process.exit(1);
}
console.log("OK");
