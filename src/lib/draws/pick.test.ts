import { describe, expect, it } from "vitest";

import { pickDefaultDraw, pickTabs } from "./pick";
import { getDraws } from "./season";

const NOW = Date.parse("2026-12-31T10:00:00Z");
const draws = getDraws(new Date(NOW));
const counts = (...dates: string[]) => new Map(dates.map((date) => [date, 1]));
const open = (now: number, ...dates: string[]) => pickDefaultDraw(draws, counts(...dates), now).date;

describe("pickDefaultDraw", () => {
  it("opens with El Niño around Christmas when nothing is written down", () => {
    expect(open(NOW)).toBe("2027-01-06");
  });

  it("opens with the next draw the rest of the year", () => {
    expect(open(Date.parse("2027-02-01T10:00:00Z"))).toBe("2027-02-04");
  });

  it("prefers the next draw with numbers", () => {
    expect(open(NOW, "2026-12-31", "2027-01-06")).toBe("2026-12-31");
    expect(open(NOW, "2027-01-14")).toBe("2027-01-14");
  });

  it("stays on a draw with numbers for two days after it", () => {
    expect(open(Date.parse("2027-01-01T10:00:00Z"), "2026-12-31", "2027-01-06")).toBe("2026-12-31");
    expect(open(Date.parse("2027-01-03T10:00:00Z"), "2026-12-31", "2027-01-06")).toBe("2027-01-06");
  });
});

describe("pickTabs", () => {
  const tabs = (now: number, ...dates: string[]) => pickTabs(draws, counts(...dates), now).map(({ date }) => date);

  it("shows the last one, the next one and the special that is near", () => {
    expect(tabs(NOW)).toEqual(["2026-12-24", "2026-12-31", "2027-01-06"]);
  });

  it("keeps at hand the draws with numbers", () => {
    expect(tabs(NOW, "2026-12-22", "2027-01-14")).toEqual(["2026-12-22", "2026-12-31", "2027-01-14"]);
  });

  it("does without what there is not at the end of the calendar", () => {
    expect(tabs(Date.parse("2027-04-01T00:00:00Z"))).toHaveLength(1);
  });
});
