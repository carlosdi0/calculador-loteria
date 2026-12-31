import { afterEach, describe, expect, it, vi } from "vitest";
import { createCloudStore } from "@/lib/tickets/cloudStore";
import { createMyShare, deleteMyShare, fetchSharedTickets, getMyShare } from "./api";
import { buildShareUrl, isShareToken, readShareToken } from "./token";

const TOKEN = "0123456789abcdef0123456789abcdef";
const ticket = {
  id: "t1", draw: "navidad" as const, year: 2026, date: "2026-12-22", number: "00001",
  amountCents: 2000, note: "", createdAt: "2026-01-01T00:00:00.000Z",
};

describe("token helpers", () => {
  it("validates the token shape", () => {
    expect(isShareToken(TOKEN)).toBe(true);
    for (const bad of ["", "ABC", TOKEN.toUpperCase(), TOKEN + "0", TOKEN.slice(1), "g".repeat(32), null, 5]) {
      expect(isShareToken(bad)).toBe(false);
    }
  });
  it("builds the URL with the token in the fragment", () => {
    expect(buildShareUrl("https://x.es", TOKEN)).toBe(`https://x.es/compartido#${TOKEN}`);
  });
  it("reads the token from a hash", () => {
    expect(readShareToken(`#${TOKEN}`)).toBe(TOKEN);
    expect(readShareToken(TOKEN)).toBe(TOKEN);
    for (const bad of ["", "#", "#abc", `#${TOKEN}extra`, `##${TOKEN}`, "#<script>"]) {
      expect(readShareToken(bad)).toBeNull();
    }
  });
});

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("share functions", () => {
  it("reads, creates and deletes through /api/share", async () => {
    const fn = mockFetch(200, { token: TOKEN });
    expect(await getMyShare()).toBe(TOKEN);
    expect(await createMyShare()).toBe(TOKEN);
    await deleteMyShare();
    expect(fn.mock.calls.map((c) => (c as unknown as [string, RequestInit])[1].method)).toEqual(["GET", "POST", "DELETE"]);
  });

  it("returns null when there is no link", async () => {
    mockFetch(200, { token: null });
    expect(await getMyShare()).toBeNull();
  });

  it("rejects a malformed token from the server", async () => {
    mockFetch(200, { token: "nope" });
    await expect(getMyShare()).rejects.toThrow("no entendemos");
  });

  it("maps error codes to Spanish and never leaks raw text", async () => {
    mockFetch(401, { code: "unauthenticated", sql: "select secret" });
    const error = await createMyShare().catch((e: Error) => e);
    expect((error as Error).message).toContain("sesión");
    expect((error as Error).message).not.toContain("select");
  });

  it("reports a network failure as offline", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await expect(getMyShare()).rejects.toThrow("conexión");
  });
});

describe("fetchSharedTickets", () => {
  it("posts the token in the body, not the URL", async () => {
    const fn = mockFetch(200, { tickets: [ticket] });
    expect(await fetchSharedTickets(TOKEN)).toEqual([ticket]);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/compartido");
    expect(JSON.parse(init.body as string)).toEqual({ token: TOKEN });
  });

  it("returns null on 404 and for a malformed token without calling", async () => {
    const fn = mockFetch(404, { code: "not_found" });
    expect(await fetchSharedTickets(TOKEN)).toBeNull();
    fn.mockClear();
    expect(await fetchSharedTickets("nope")).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it("throws a friendly error on a server failure", async () => {
    mockFetch(500, { code: "server" });
    await expect(fetchSharedTickets(TOKEN)).rejects.toThrow("Ha ocurrido un error");
  });
});

describe("createCloudStore", () => {
  it("lists, adds a batch and removes through /api/tickets", async () => {
    const store = createCloudStore();
    mockFetch(200, { tickets: [ticket] });
    expect(await store.list()).toEqual([ticket]);
    const fn = mockFetch(201, { tickets: [ticket] });
    await store.addMany([ticket]);
    const [, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ tickets: [ticket] });
    const del = mockFetch(200, { ok: true });
    await store.remove("a b");
    expect((del.mock.calls[0] as unknown as [string])[0]).toBe("/api/tickets/a%20b");
  });

  it("maps the limit code", async () => {
    mockFetch(409, { code: "limit" });
    await expect(createCloudStore().add({ draw: "navidad", year: 2026, date: "2026-12-22", number: "00001", amountCents: 1, note: "" })).rejects.toThrow("máximo");
  });

  it("rejects malformed rows", async () => {
    mockFetch(200, { tickets: [{ id: 1 }] });
    await expect(createCloudStore().list()).rejects.toThrow("no entendemos");
  });
});
