import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { recoverFromUnauthorized } from "./recovery";
import { StoreError } from "@/lib/tickets/store";

const unauthorized = () => new ApiError("Tu sesión ha caducado.", 401);

describe("recoverFromUnauthorized", () => {
  it("returns the value without checking the session when nothing fails", async () => {
    const hasSession = vi.fn(async () => true);
    expect(await recoverFromUnauthorized(async () => 7, hasSession)).toEqual({ kind: "ok", value: 7 });
    expect(hasSession).not.toHaveBeenCalled();
  });

  it("goes quietly to signedOut when a 401 comes and there is no session", async () => {
    const run = vi.fn(async () => { throw unauthorized(); });
    const result = await recoverFromUnauthorized(run, async () => false);
    expect(result).toEqual({ kind: "signedOut" });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it("retries once when the session is still there and returns the retry value", async () => {
    let calls = 0;
    const run = async () => {
      if (++calls === 1) throw unauthorized();
      return "ok";
    };
    expect(await recoverFromUnauthorized(run, async () => true)).toEqual({ kind: "ok", value: "ok" });
    expect(calls).toBe(2);
  });

  it("throws when the retry also fails, and never retries more than once", async () => {
    const run = vi.fn(async () => { throw unauthorized(); });
    await expect(recoverFromUnauthorized(run, async () => true)).rejects.toThrow("caducado");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("does not treat other errors as a session problem", async () => {
    const hasSession = vi.fn(async () => false);
    const run = async () => { throw new StoreError("Sin conexión"); };
    await expect(recoverFromUnauthorized(run, hasSession)).rejects.toThrow("Sin conexión");
    const server = async () => { throw new ApiError("Error", 500); };
    await expect(recoverFromUnauthorized(server, hasSession)).rejects.toThrow("Error");
    expect(hasSession).not.toHaveBeenCalled();
  });
});
