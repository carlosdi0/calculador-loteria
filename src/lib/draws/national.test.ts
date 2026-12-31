import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { mergeNational, parseComprobarLoteria, parsePlayLoterias, type CheckList, type FullList } from "./national";
import { prizePerDecimo } from "./prize";
import { buildNationalResults } from "./results";
import { findDraw } from "./season";

const read = (site: string, date: string) => readFileSync(new URL(`./fixtures/${site}-${date}.html`, import.meta.url), "utf8");

function load(date: string): { full: FullList; check: CheckList } {
  const full = parsePlayLoterias(read("playloterias", date), date);
  const check = parseComprobarLoteria(read("comprobarloteria", date), date);
  if (!full || !check) throw new Error("fixture not understood");
  return { full, check };
}

function merge(date: string) {
  const { full, check } = load(date);
  const prizes = mergeNational(full, check);
  if (!prizes) throw new Error("fixtures disagree");
  return prizes;
}

describe("a Thursday draw", () => {
  const prizes = merge("2026-12-24");

  // Totals given by a third site for the same draw.
  it.each([
    ["38985", 123_000, "next to the first prize, same hundred"],
    ["05573", 2_700, "hundred of the second plus an ending drawn twice"],
    ["11873", 1_200, "ending drawn twice"],
    ["12386", 900, "last two digits of the first prize and reintegro"],
    ["05499", 74_700, "just before the second prize"],
    ["38986", 3_000_000, "first prize"],
    ["12341", 0, "nothing"],
  ])("%s collects %i cents (%s)", (number, cents) => {
    expect(prizePerDecimo(prizes, number)).toBe(cents);
  });

  it("has as many winning numbers as that third site", () => {
    const winners = Array.from({ length: 100_000 }, (_, i) => String(i).padStart(5, "0")).filter(
      (number) => prizePerDecimo(prizes, number) > 0,
    );
    expect(winners).toHaveLength(37_567);
  });
});

describe("a special draw", () => {
  const prizes = merge("2026-11-07");

  it("reads the third prize and those to five digits", () => {
    expect(prizes.decimoCents).toBe(1500);
    expect(prizes.mainPrizes.map(({ tierId }) => tierId).slice(0, 4)).toEqual(["primero", "segundo", "tercero", "cinco"]);
    expect(prizes.mainPrizes).toHaveLength(15);
    // 7.500 plus the last three, two and one digits of the first prize.
    expect(prizePerDecimo(prizes, "10438")).toBe(762_000);
  });
});

describe("when something is off", () => {
  const date = "2026-12-24";

  it("does not take the page of another day", () => {
    expect(parsePlayLoterias(read("playloterias", date), "2026-12-17")).toBeNull();
    expect(parseComprobarLoteria(read("comprobarloteria", date), "2026-12-17")).toBeNull();
  });

  it("does not guess a row it does not know", () => {
    const html = read("playloterias", date).replace("acaban en 986", "empiezan por 986");
    expect(parsePlayLoterias(html, date)).toBeNull();
  });

  it("refuses lists that differ in an ending or in a total", () => {
    const { full, check } = load(date);
    expect(mergeNational(full, { ...check, endings: check.endings.slice(1) })).toBeNull();
    expect(mergeNational(full, { ...check, totals: { ...check.totals, "05500": 1 } })).toBeNull();
  });
});

describe("buildNationalResults", () => {
  const info = findDraw("2026-12-24");
  if (!info) throw new Error("missing draw");
  const before = new Date("2026-12-24T10:00:00Z");
  const after = new Date("2026-12-24T22:00:00Z");

  it("goes from upcoming to waiting to finished", () => {
    expect(buildNationalResults(info, null, before).phase).toBe("upcoming");
    expect(buildNationalResults(info, { state: "not_published" }, after)).toMatchObject({ phase: "awaiting_data", sourceOk: true });
    const done = buildNationalResults(info, { state: "found", prizes: merge("2026-12-24") }, after);
    expect(done).toMatchObject({ phase: "finished", sourceOk: true, decimoCents: 300 });
  });

  it("never says there is no prize when the results cannot be trusted", () => {
    expect(buildNationalResults(info, { state: "failed" }, after)).toMatchObject({ phase: "awaiting_data", sourceOk: false });
    const wrongPrice = { state: "found" as const, prizes: { ...merge("2026-12-24"), decimoCents: 600 } };
    expect(buildNationalResults(info, wrongPrice, after)).toMatchObject({ phase: "awaiting_data", sourceOk: false });
  });
});
