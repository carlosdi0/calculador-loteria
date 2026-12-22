import { describe, expect, it } from "vitest";

import { getPlaces } from "./places";

describe("getPlaces", () => {
  it("finds the places of a number in its own draw only", () => {
    expect(getPlaces("navidad", 2026, "46081")).toContain("Madrid");
    expect(getPlaces("navidad", 2025, "46081")).toBeNull();
    expect(getPlaces("nino", 2026, "46081")).toBeNull();
  });

  it("returns null for a number without known places", () => {
    expect(getPlaces("navidad", 2026, "00000")).toBeNull();
  });
});
