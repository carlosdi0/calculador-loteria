import { describe, expect, it } from "vitest";

import { compareByEnding, countByEnding } from "./endings";

describe("compareByEnding", () => {
  it("sorts by last digit, then by the ones before it", () => {
    const numbers = ["12345", "07720", "00045", "55551", "12340", "99935"];
    expect(numbers.sort(compareByEnding)).toEqual(["07720", "12340", "55551", "99935", "00045", "12345"]);
  });

  it("treats the same number as a tie", () => {
    expect(compareByEnding("00048", "00048")).toBe(0);
  });
});

describe("countByEnding", () => {
  it("counts different numbers per last digit", () => {
    expect(countByEnding(["12345", "00045", "07720", "12345"])).toEqual([1, 0, 0, 0, 0, 2, 0, 0, 0, 0]);
  });

  it("returns ten zeros with no numbers", () => {
    expect(countByEnding([])).toEqual(Array(10).fill(0));
  });
});
