import { describe, expect, it } from "vitest";

import { buildDrawResults, loadSnapshot, type SourceSnapshot } from "./results";
import type { ResultsSource } from "./source";

const BEFORE = new Date("2026-11-29T10:00:00Z");
const AFTER = new Date("2026-12-22T09:30:00+01:00");
const PRIZES = { "79432": 40_000_000 };

function snapshot(overrides: Partial<SourceSnapshot> = {}): SourceSnapshot {
  return {
    status: { year: 2026, status: 1 },
    numbers: { year: 2026, prizesPerDecimoCents: PRIZES },
    updatedAt: "2026-12-22T08:30:00.000Z",
    prizesHash: "abc",
    ...overrides,
  };
}

describe("buildDrawResults", () => {
  it("is upcoming before the draw when the source has no data yet", () => {
    const result = buildDrawResults(
      "navidad",
      snapshot({ status: { year: 2026, status: 0 }, numbers: null }),
      BEFORE,
    );
    expect(result).toMatchObject({ phase: "upcoming", sourceOk: true, official: false });
    expect(result.prizesPerDecimoCents).toEqual({});
  });

  it("is awaiting_data once the draw time has passed without data", () => {
    const result = buildDrawResults(
      "navidad",
      snapshot({ status: { year: 2026, status: 0 }, numbers: null }),
      AFTER,
    );
    expect(result.phase).toBe("awaiting_data");
  });

  it("does not trust last season's numbers file (no year)", () => {
    const result = buildDrawResults(
      "navidad",
      snapshot({ numbers: { year: null, prizesPerDecimoCents: PRIZES } }),
      AFTER,
    );
    expect(result.phase).toBe("awaiting_data");
    expect(result.prizesPerDecimoCents).toEqual({});
  });

  it("does not trust a status of another year", () => {
    const result = buildDrawResults(
      "navidad",
      snapshot({ status: { year: 2025, status: 4 } }),
      AFTER,
    );
    expect(result.phase).toBe("awaiting_data");
    expect(result.prizesPerDecimoCents).toEqual({});
  });

  it("is in_progress for status 1", () => {
    const result = buildDrawResults("navidad", snapshot(), AFTER);
    expect(result).toMatchObject({ phase: "in_progress", official: false });
    expect(result.prizesPerDecimoCents).toEqual(PRIZES);
    expect(result.updatedAt).toBe("2026-12-22T08:30:00.000Z");
  });

  it("is finished for status 2 and 3, official only for 4", () => {
    for (const [status, official] of [[2, false], [3, false], [4, true]] as const) {
      const result = buildDrawResults(
        "navidad",
        snapshot({ status: { year: 2026, status } }),
        AFTER,
      );
      expect(result).toMatchObject({ phase: "finished", official });
    }
  });

  it("falls back to the clock when the source is unreachable", () => {
    const down = snapshot({ status: null, numbers: null });
    expect(buildDrawResults("navidad", down, BEFORE)).toMatchObject({
      phase: "upcoming",
      sourceOk: false,
    });
    expect(buildDrawResults("navidad", down, AFTER)).toMatchObject({
      phase: "awaiting_data",
      sourceOk: false,
      prizesPerDecimoCents: {},
    });
  });

  it("is not trusted when status says started but numbers failed", () => {
    const result = buildDrawResults("navidad", snapshot({ numbers: null }), AFTER);
    expect(result.phase).toBe("awaiting_data");
    expect(result.sourceOk).toBe(false);
    expect(result.prizesPerDecimoCents).toEqual({});
  });

  it("treats a numbers file modified long before the draw as last season's", () => {
    const stale = buildDrawResults(
      "navidad",
      snapshot({ updatedAt: "2026-12-21T23:00:00+01:00" }),
      AFTER,
    );
    expect(stale.phase).toBe("awaiting_data");
    expect(stale.prizesPerDecimoCents).toEqual({});
    const fresh = buildDrawResults(
      "navidad",
      snapshot({ updatedAt: "2026-12-22T00:30:00+01:00" }),
      AFTER,
    );
    expect(fresh.phase).toBe("in_progress");
  });

  it("relies on the year checks when Last-Modified is missing", () => {
    const result = buildDrawResults("navidad", snapshot({ updatedAt: null }), AFTER);
    expect(result.phase).toBe("in_progress");
  });

  it("changes version when status or prizes change", () => {
    const a = buildDrawResults("navidad", snapshot(), AFTER).version;
    const b = buildDrawResults("navidad", snapshot({ prizesHash: "def" }), AFTER).version;
    const c = buildDrawResults(
      "navidad",
      snapshot({ status: { year: 2026, status: 2 } }),
      AFTER,
    ).version;
    expect(new Set([a, b, c]).size).toBe(3);
  });
});

describe("loadSnapshot", () => {
  function fakeSource(calls: string[], statusCode: number | null): ResultsSource {
    return {
      async fetchStatus() {
        calls.push("status");
        return statusCode === null ? null : { year: 2026, status: statusCode };
      },
      async fetchNumbers() {
        calls.push("numbers");
        return {
          numbers: { year: 2026, prizesPerDecimoCents: PRIZES },
          updatedAt: null,
        };
      },
    };
  }

  it("skips the big numbers file until the draw has started", async () => {
    const calls: string[] = [];
    const result = await loadSnapshot(fakeSource(calls, 0), "navidad");
    expect(calls).toEqual(["status"]);
    expect(result.numbers).toBeNull();
  });

  it("fetches numbers once started and hashes them", async () => {
    const calls: string[] = [];
    const result = await loadSnapshot(fakeSource(calls, 1), "navidad");
    expect(calls).toEqual(["status", "numbers"]);
    expect(result.prizesHash).toMatch(/^[0-9a-f]{12}$/);
  });

});
