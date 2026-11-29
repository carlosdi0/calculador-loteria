import { describe, expect, it } from "vitest";

import { parseNumbersFile, parseStatusFile } from "./source";

describe("parseNumbersFile", () => {
  it("converts euros per billete to cents per décimo, keyed by 5 digits", () => {
    const parsed = parseNumbersFile({
      status: "4",
      "2": "200",
      "79432": "4000000",
      "00048": "200",
    });
    expect(parsed).toEqual({
      year: null,
      prizesPerDecimoCents: { "00002": 2000, "79432": 40_000_000, "00048": 2000 },
    });
  });

  it("reads the year when present", () => {
    expect(parseNumbersFile({ year: "2026", "1": "200" })?.year).toBe(2026);
  });

  it("ignores junk keys and amounts without throwing", () => {
    const parsed = parseNumbersFile({
      status: "4",
      "123456": "200",
      abc: "200",
      "-1": "200",
      "1.5": "200",
      "7": "abc",
      "8": "1.5",
      "9": "-200",
      "10": "",
      "11": null,
      "12": {},
      "13": "0",
      "14": Infinity,
      "15": "99999999999999999999999",
      "16": "400",
    });
    expect(parsed?.prizesPerDecimoCents).toEqual({ "00016": 4000 });
  });

  it("returns null for non-objects", () => {
    for (const bad of [null, undefined, 3, "x", [], [1, 2]]) {
      expect(parseNumbersFile(bad)).toBeNull();
    }
  });
});

describe("parseStatusFile", () => {
  it("reads year and status", () => {
    expect(parseStatusFile({ year: 2026, status: 0, state: "not_started" })).toEqual({
      year: 2026,
      status: 0,
    });
    expect(parseStatusFile({ year: "2026", status: "4" })).toEqual({
      year: 2026,
      status: 4,
    });
  });

  it("returns null for a bad shape", () => {
    for (const bad of [null, {}, { year: 2026 }, { year: "x", status: 1 }, [], "x"]) {
      expect(parseStatusFile(bad)).toBeNull();
    }
  });
});
