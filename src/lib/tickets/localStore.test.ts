// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_TICKETS_PER_USER, type TicketInput } from "@/lib/domain/types";
import { LOCAL_STORAGE_KEY, localStore } from "./localStore";
import { StoreError } from "./store";

const input: TicketInput = {
  draw: "navidad",
  year: 2026,
  date: "2026-12-22",
  number: "00048",
  amountCents: 2000,
  note: "",
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("localStore", () => {
  it("adds, lists, updates and removes", async () => {
    const created = await localStore.add(input);
    expect(created.id).toBeTruthy();
    expect(await localStore.list()).toEqual([created]);

    const updated = await localStore.update(created.id, { note: "nota" });
    expect(updated.note).toBe("nota");
    expect((await localStore.list())[0].note).toBe("nota");

    await localStore.remove(created.id);
    expect(await localStore.list()).toEqual([]);
    expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBeNull();
  });

  it("returns an empty list on corrupt JSON", async () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, "{not json");
    expect(await localStore.list()).toEqual([]);
    localStorage.setItem(LOCAL_STORAGE_KEY, '{"a":1}');
    expect(await localStore.list()).toEqual([]);
  });

  it("drops invalid entries and keeps the valid ones", async () => {
    const good = await localStore.add(input);
    const raw = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? "[]");
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([...raw, { id: "x", number: "1" }, 7]));
    expect(await localStore.list()).toEqual([good]);
  });

  it("enforces the ticket limit", async () => {
    for (let i = 0; i < MAX_TICKETS_PER_USER; i++) await localStore.add(input);
    await expect(localStore.add(input)).rejects.toBeInstanceOf(StoreError);
    expect(await localStore.list()).toHaveLength(MAX_TICKETS_PER_USER);
  });

  it("fails with a Spanish message when it is not found", async () => {
    await expect(localStore.update("nope", { note: "x" })).rejects.toThrow("No hemos encontrado");
    await expect(localStore.remove("nope")).rejects.toBeInstanceOf(StoreError);
  });

  it("keeps the tickets saved before the day of the draw was stored", async () => {
    const saved = { id: "old", draw: "navidad", year: 2026, number: "00048", amountCents: 2000, note: "", createdAt: "2026-11-01T10:00:00Z" };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([saved]));
    expect(await localStore.list()).toEqual([{ ...saved, date: "2026-12-22" }]);
  });

  it("reports a full storage as a StoreError", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("quota", "QuotaExceededError");
    });
    await expect(localStore.add(input)).rejects.toBeInstanceOf(StoreError);
  });

  it("reports unavailable storage without crashing on read", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(await localStore.list()).toEqual([]);
  });

  it("claimAll empties the store and restore puts tickets back without duplicates", async () => {
    const a = await localStore.add(input);
    const claimed = await localStore.claimAll();
    expect(claimed).toEqual([a]);
    expect(await localStore.list()).toEqual([]);
    expect(await localStore.claimAll()).toEqual([]);

    const b = await localStore.add({ ...input, number: "11111" });
    await localStore.restore(claimed);
    await localStore.restore(claimed);
    expect((await localStore.list()).map((t) => t.id)).toEqual([a.id, b.id]);
  });
});
