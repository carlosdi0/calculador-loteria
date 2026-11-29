import { describe, expect, it } from "vitest";

import { getDrawInfo, getSeasonDraws, isDrawId } from "./season";

describe("getDrawInfo", () => {
  it("uses the previous season on 31 January", () => {
    const now = new Date("2027-01-31T12:00:00+01:00");
    expect(getDrawInfo("navidad", now)).toMatchObject({
      year: 2026,
      drawDate: "2026-12-22T09:00:00+01:00",
    });
    expect(getDrawInfo("nino", now)).toMatchObject({
      year: 2027,
      drawDate: "2027-01-06T12:00:00+01:00",
    });
  });

  it("switches to the new season on 1 February (Madrid)", () => {
    const now = new Date("2027-02-01T00:00:00+01:00");
    expect(getDrawInfo("navidad", now).year).toBe(2027);
    expect(getDrawInfo("nino", now).year).toBe(2028);
  });

  it("uses the Madrid calendar date, not UTC", () => {
    // 31 Jan 23:30 UTC is already 1 Feb in Madrid.
    expect(getDrawInfo("navidad", new Date("2027-01-31T23:30:00Z")).year).toBe(2027);
    // 31 Dec 23:30 UTC is already 1 Jan in Madrid: still the same season.
    const lateDecember = new Date("2026-12-31T23:30:00Z");
    expect(getDrawInfo("navidad", lateDecember).year).toBe(2026);
    expect(getDrawInfo("nino", lateDecember).year).toBe(2027);
  });

  it("returns Spanish labels", () => {
    const [navidad, nino] = getSeasonDraws(new Date("2026-11-29T10:00:00Z"));
    expect(navidad.label).toBe("Lotería de Navidad");
    expect(nino.label).toBe("Sorteo de El Niño");
  });
});

describe("isDrawId", () => {
  it("accepts only known draws", () => {
    expect(isDrawId("navidad")).toBe(true);
    expect(isDrawId("nino")).toBe(true);
    expect(isDrawId("Navidad")).toBe(false);
    expect(isDrawId("constructor")).toBe(false);
  });
});
