import { describe, expect, it } from "vitest";

import { getDemoResults, hasDemo } from "./demo";

describe("demo results", () => {
  it("serves Navidad 2025 in cents per décimo", () => {
    const demo = getDemoResults("navidad");
    expect(demo).toMatchObject({
      year: 2025,
      drawDate: "2025-12-22T09:00:00+01:00",
      phase: "finished",
      official: true,
      demo: true,
      sourceOk: true,
    });
    expect(demo.prizesPerDecimoCents["79432"]).toBe(40_000_000);
    expect(demo.prizesPerDecimoCents["00048"]).toBe(10_000);
    expect(getDemoResults("navidad").version).toBe(demo.version);
  });

  it("has no demo for El Niño", () => {
    expect(hasDemo("nino")).toBe(false);
    expect(() => getDemoResults("nino")).toThrow();
  });
});
