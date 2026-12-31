import { describe, expect, it } from "vitest";
import { friendlyDatabaseError } from "@/lib/cloud/errors";
import { StoreError } from "./store";
import { rowToTicket, type TicketRow } from "./rows";

const row: TicketRow = {
  id: "1",
  draw: "nino",
  year: 2027,
  draw_date: null,
  number: "00007",
  amount_cents: 500,
  note: "n",
  created_at: "2027-01-01T10:00:00+00:00",
};

describe("rowToTicket", () => {
  it("maps snake_case to camelCase", () => {
    expect(rowToTicket(row)).toEqual({
      id: "1",
      draw: "nino",
      year: 2027,
      date: "2027-01-06",
      number: "00007",
      amountCents: 500,
      note: "n",
      createdAt: "2027-01-01T10:00:00+00:00",
    });
  });

  it("keeps the day of an ordinary draw and refuses one without it", () => {
    const national = { ...row, draw: "nacional", draw_date: "2027-01-14" };
    expect(rowToTicket(national).date).toBe("2027-01-14");
    expect(() => rowToTicket({ ...national, draw_date: null })).toThrow(StoreError);
  });

  it("rejects an unknown draw", () => {
    expect(() => rowToTicket({ ...row, draw: "x" })).toThrow(StoreError);
  });
});

describe("friendlyDatabaseError", () => {
  it("never exposes raw text", () => {
    const msg = friendlyDatabaseError({ message: 'relation "x" does not exist', code: "42P01" });
    expect(msg).not.toContain("relation");
  });
  it("recognises the ticket limit trigger and network failures", () => {
    expect(friendlyDatabaseError({ message: "ticket_limit_reached" })).toContain("máximo");
    expect(friendlyDatabaseError(new TypeError("Failed to fetch"))).toContain("conexión");
  });
});
