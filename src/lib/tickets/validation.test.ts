import { describe, expect, it } from "vitest";
import { MAX_AMOUNT_CENTS, NOTE_MAX_LENGTH, type TicketInput } from "@/lib/domain/types";
import { isTicket, validateTicketInput, validateTicketPatch } from "./validation";

const valid: TicketInput = {
  draw: "navidad",
  year: 2026,
  number: "00048",
  amountCents: 2000,
  note: "  el del bar ",
};

describe("validateTicketInput", () => {
  it("accepts a valid ticket and trims the note", () => {
    const result = validateTicketInput(valid);
    expect(result).toEqual({ ok: true, value: { ...valid, note: "el del bar" } });
  });

  it.each(["1234", "123456", "abcde", "12 45", ""])("rejects number %j", (number) => {
    expect(validateTicketInput({ ...valid, number }).ok).toBe(false);
  });

  it.each([0, -5, 1.5, MAX_AMOUNT_CENTS + 1, Number.NaN])("rejects amount %j", (amountCents) => {
    expect(validateTicketInput({ ...valid, amountCents }).ok).toBe(false);
  });

  it("accepts the amount limits", () => {
    expect(validateTicketInput({ ...valid, amountCents: 1 }).ok).toBe(true);
    expect(validateTicketInput({ ...valid, amountCents: MAX_AMOUNT_CENTS }).ok).toBe(true);
  });

  it("limits the note after trimming", () => {
    const ok = validateTicketInput({ ...valid, note: ` ${"a".repeat(NOTE_MAX_LENGTH)} ` });
    expect(ok.ok).toBe(true);
    expect(validateTicketInput({ ...valid, note: "a".repeat(NOTE_MAX_LENGTH + 1) }).ok).toBe(false);
  });

  it("rejects an unknown draw and a silly year", () => {
    expect(validateTicketInput({ ...valid, draw: "gordo" as never }).ok).toBe(false);
    expect(validateTicketInput({ ...valid, year: 1900 }).ok).toBe(false);
    expect(validateTicketInput({ ...valid, year: 2026.5 }).ok).toBe(false);
  });

  it("returns Spanish messages", () => {
    const result = validateTicketInput({ ...valid, number: "1" });
    expect(result).toEqual({ ok: false, message: "El número debe tener 5 cifras." });
  });
});

describe("validateTicketPatch", () => {
  it("accepts a partial patch and ignores absent fields", () => {
    expect(validateTicketPatch({ note: " hola " })).toEqual({ ok: true, value: { note: "hola" } });
    expect(validateTicketPatch({})).toEqual({ ok: true, value: {} });
  });

  it("rejects invalid fields", () => {
    expect(validateTicketPatch({ number: "1" }).ok).toBe(false);
    expect(validateTicketPatch({ amountCents: 0 }).ok).toBe(false);
  });
});

describe("isTicket", () => {
  const ticket = { id: "a", ...valid, note: "", createdAt: "2026-01-01T00:00:00.000Z" };
  it("accepts a well formed ticket", () => expect(isTicket(ticket)).toBe(true));
  it("rejects junk", () => {
    expect(isTicket(null)).toBe(false);
    expect(isTicket({ ...ticket, number: "1" })).toBe(false);
    expect(isTicket({ ...ticket, createdAt: "nope" })).toBe(false);
    expect(isTicket({ ...ticket, id: "" })).toBe(false);
  });
});
