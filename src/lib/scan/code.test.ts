import { describe, expect, it } from "vitest";

import { findDayBySequence } from "@/lib/draws/season";
import { isSameCode, readTicketCode } from "./code";

describe("readTicketCode", () => {
  it("reads the number and the draw", () => {
    expect(readTicketCode("5001703012>0123450000")).toEqual({ number: "12345", sequence: 1, yearDigit: 7 });
    expect(readTicketCode("5103602011>0000480000")).toEqual({ number: "00048", sequence: 103, yearDigit: 6 });
  });

  it("copes with spaces, other lines and the squares at the ends", () => {
    expect(readTicketCode("1 27\n20\n85001703012 > 09123400000 \n")?.number).toBe("91234");
  });

  it.each(["", "12345", "5001703012 0123450000", "500170301>0123450000", "5001703012>1123450000", "5001703012>012345"])(
    "does not guess from %j",
    (text) => {
      expect(readTicketCode(text)).toBeNull();
    },
  );

  it("tells two readings apart", () => {
    const code = readTicketCode("5001703012>0123450000");
    expect(isSameCode(code, { number: "12345", sequence: 1, yearDigit: 7 })).toBe(true);
    expect(isSameCode(code, { number: "12346", sequence: 1, yearDigit: 7 })).toBe(false);
    expect(isSameCode(null, null)).toBe(false);
  });
});

describe("findDayBySequence", () => {
  // Numbers of real draws, El Niño included.
  it.each([
    [79, 6, "2026-10-01"],
    [82, 6, "2026-10-12"],
    [90, 6, "2026-11-07"],
    [98, 6, "2026-12-06"],
    [102, 6, "2026-12-22"],
    [103, 6, "2026-12-24"],
    [104, 6, "2026-12-31"],
    [1, 7, "2027-01-06"],
    [2, 7, "2027-01-07"],
  ])("draw %i of the year ending in %i is on %s", (sequence, yearDigit, day) => {
    expect(findDayBySequence(sequence, yearDigit)).toBe(day);
  });

  it("knows nothing about draws out of the calendar", () => {
    expect(findDayBySequence(78, 6)).toBeNull();
    expect(findDayBySequence(90, 7)).toBeNull();
    expect(findDayBySequence(1, 8)).toBeNull();
    expect(findDayBySequence(0, 7)).toBeNull();
  });
});
