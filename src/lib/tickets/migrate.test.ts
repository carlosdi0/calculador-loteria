import { describe, expect, it } from "vitest";
import type { Ticket, TicketInput } from "@/lib/domain/types";
import { migrateLocalTickets } from "./migrate";
import { StoreError, type BulkStore, type ClaimableStore } from "./store";

function ticket(n: number): Ticket {
  return {
    id: `id-${n}`,
    draw: "navidad",
    year: 2026,
    date: "2026-12-22",
    number: String(n).padStart(5, "0"),
    amountCents: 2000,
    note: "",
    createdAt: new Date(2026, 0, n).toISOString(),
  };
}

function fakeLocal(initial: Ticket[]): ClaimableStore {
  let items = [...initial];
  return {
    list: async () => items,
    add: async () => { throw new Error("unused"); },
    update: async () => { throw new Error("unused"); },
    remove: async () => { throw new Error("unused"); },
    claimAll: async () => {
      const taken = items;
      items = [];
      return taken;
    },
    restore: async (tickets) => {
      items = [...tickets, ...items];
    },
  };
}

function fakeCloud(fail = false) {
  const stored: TicketInput[] = [];
  const store: BulkStore = {
    list: async () => [],
    add: async () => { throw new Error("unused"); },
    update: async () => { throw new Error("unused"); },
    remove: async () => { throw new Error("unused"); },
    addMany: async (inputs) => {
      if (fail) throw new StoreError("Sin conexión");
      stored.push(...inputs);
      return [];
    },
  };
  return { store, stored };
}

describe("migrateLocalTickets", () => {
  it("copies device tickets to the cloud and empties the device", async () => {
    const local = fakeLocal([ticket(1), ticket(2)]);
    const cloud = fakeCloud();
    expect(await migrateLocalTickets(local, cloud.store)).toEqual({ ok: true, count: 2 });
    expect(cloud.stored.map((t) => t.number)).toEqual(["00001", "00002"]);
    expect(cloud.stored[0]).not.toHaveProperty("id");
    expect(await local.list()).toEqual([]);
  });

  it("does nothing when the device is empty", async () => {
    const cloud = fakeCloud();
    expect(await migrateLocalTickets(fakeLocal([]), cloud.store)).toEqual({ ok: true, count: 0 });
    expect(cloud.stored).toEqual([]);
  });

  it("does not duplicate when it runs twice, even concurrently", async () => {
    const local = fakeLocal([ticket(1), ticket(2)]);
    const cloud = fakeCloud();
    const [a, b] = await Promise.all([
      migrateLocalTickets(local, cloud.store),
      migrateLocalTickets(local, cloud.store),
    ]);
    expect(cloud.stored).toHaveLength(2);
    expect([a, b]).toContainEqual({ ok: true, count: 2 });
    expect([a, b]).toContainEqual({ ok: true, count: 0 });
  });

  it("restores the device tickets when the insert fails", async () => {
    const original = [ticket(1), ticket(2)];
    const local = fakeLocal(original);
    const result = await migrateLocalTickets(local, fakeCloud(true).store);
    expect(result).toEqual({ ok: false, message: "Sin conexión" });
    expect(await local.list()).toEqual(original);
  });

  it("never leaks raw errors", async () => {
    const local = fakeLocal([ticket(1)]);
    const cloud: BulkStore = {
      ...fakeCloud().store,
      addMany: async () => { throw new Error("pg: connection refused 10.0.0.1"); },
    };
    const result = await migrateLocalTickets(local, cloud);
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain("10.0.0.1");
  });
});
