import { describe, expect, it } from "vitest";
import { fail, hasSameOrigin, isPlainObject, MAX_BODY_BYTES, readJson } from "./request";

const req = (headers: Record<string, string>, body?: string) =>
  new Request("https://app.example/api/tickets", { method: "POST", headers, body });

describe("hasSameOrigin", () => {
  it("accepts a matching origin and rejects the rest", () => {
    expect(hasSameOrigin(req({ host: "app.example", origin: "https://app.example" }))).toBe(true);
    expect(hasSameOrigin(req({ host: "app.example", origin: "https://evil.example" }))).toBe(false);
    expect(hasSameOrigin(req({ host: "app.example" }))).toBe(false);
    expect(hasSameOrigin(req({ host: "app.example", origin: "null" }))).toBe(false);
    expect(hasSameOrigin(req({ origin: "https://app.example" }))).toBe(false);
  });
  it("prefers the forwarded host behind a proxy", () => {
    expect(
      hasSameOrigin(req({ host: "internal", "x-forwarded-host": "app.example", origin: "https://app.example" })),
    ).toBe(true);
  });
});

describe("readJson", () => {
  it("parses valid JSON", async () => {
    expect(await readJson(req({}, '{"a":1}'))).toEqual({ ok: true, value: { a: 1 } });
  });
  it("rejects invalid JSON with 400 and oversize bodies with 413", async () => {
    const bad = await readJson(req({}, "{nope"));
    expect(bad.ok === false && bad.response.status).toBe(400);
    const big = await readJson(req({}, JSON.stringify({ x: "a".repeat(MAX_BODY_BYTES) })));
    expect(big.ok === false && big.response.status).toBe(413);
  });
});

describe("responses", () => {
  it("errors carry only a code and no-store", async () => {
    const res = fail("unauthenticated");
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ code: "unauthenticated" });
  });
  it("isPlainObject", () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(null)).toBe(false);
  });
});
