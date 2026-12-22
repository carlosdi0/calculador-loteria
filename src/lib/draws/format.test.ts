import { describe, expect, it } from "vitest";

import { formatCount, formatEuros } from "./format";

const nbsp = (text: string) => text.replace(" ", " ");

describe("formatEuros", () => {
  it("omits decimals for whole euros", () => {
    expect(formatEuros(2000)).toBe(nbsp("20 €"));
    expect(formatEuros(0)).toBe(nbsp("0 €"));
  });

  it("shows cents otherwise", () => {
    expect(formatEuros(1250)).toBe(nbsp("12,50 €"));
  });

  it("always groups thousands, even with four digits", () => {
    expect(formatEuros(100_000)).toBe(nbsp("1.000 €"));
    expect(formatEuros(40_000_000)).toBe(nbsp("400.000 €"));
    expect(formatEuros(123_456)).toBe(nbsp("1.234,56 €"));
  });
});

describe("formatCount", () => {
  it("groups thousands from four digits", () => {
    expect(formatCount(8)).toBe("8");
    expect(formatCount(1_794)).toBe("1.794");
  });
});
