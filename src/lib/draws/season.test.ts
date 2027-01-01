import { describe, expect, it } from "vitest";
import { getDrawKind } from "./calendar";

import { getDrawInfo, findDraw, getDraws, isSeasonDrawId } from "./season";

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
    const draws = getDraws(new Date("2026-11-29T10:00:00Z"));
    const [navidad, nino] = ["navidad", "nino"].map((id) => draws.find(({ draw }) => draw === id));
    expect(navidad?.label).toBe("Lotería de Navidad");
    expect(nino?.label).toBe("Sorteo de El Niño");
  });
});

describe("getDraws", () => {
  const draws = getDraws(new Date("2026-12-31T10:00:00Z"));
  const dates = draws.map(({ date }) => date);

  it("puts every draw in order, one per day", () => {
    expect(dates).toEqual([...new Set(dates)].sort());
    expect(dates).toContain("2026-12-22");
    expect(dates).toContain("2027-01-06");
  });

  it("skips the Saturdays without a draw and has the specials that are not on one", () => {
    expect(dates).not.toContain("2027-01-02");
    expect(dates).not.toContain("2027-02-13");
    expect(draws.find(({ date }) => date === "2027-02-14")).toMatchObject({ decimoCents: 1500 });
  });

  it("knows the price and the hour of each one", () => {
    expect(draws.find(({ date }) => date === "2026-12-31")).toMatchObject({
      decimoCents: 300,
      drawDate: "2026-12-31T19:00:00+01:00",
    });
    expect(draws.find(({ date }) => date === "2027-01-30")?.decimoCents).toBe(600);
  });

  it("uses summer time when it applies", () => {
    expect(findDraw("2026-10-08")?.drawDate).toBe("2026-10-08T21:00:00+02:00");
  });

  it("only finds draws that exist", () => {
    expect(findDraw("2027-01-02")).toBeNull();
    expect(findDraw("nacional")).toBeNull();
  });
});

describe("getDrawKind", () => {
  it.each([
    ["2027-01-07", "thursday"],
    ["2027-01-30", "saturday"],
    ["2027-01-16", "special"],
    ["2027-02-14", "special"],
    ["2027-01-06", "special"],
    ["2026-12-22", "special"],
  ])("%s is a %s draw", (date, kind) => {
    const draw = getDraws(new Date("2026-12-31T10:00:00Z")).find((candidate) => candidate.date === date);
    expect(draw && getDrawKind(draw)).toBe(kind);
  });
});

describe("isSeasonDrawId", () => {
  it("accepts only known draws", () => {
    expect(isSeasonDrawId("navidad")).toBe(true);
    expect(isSeasonDrawId("nino")).toBe(true);
    expect(isSeasonDrawId("Navidad")).toBe(false);
    expect(isSeasonDrawId("constructor")).toBe(false);
  });
});
