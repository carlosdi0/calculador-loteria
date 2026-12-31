import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { getPrizeTable } from "./calendar";
import { buildNational, parseComprobarLoteria } from "./national";
import { prizePerDecimo } from "./prize";
import { SATURDAY_TABLE } from "./prizeTables";
import { buildNationalResults } from "./results";
import { findDraw } from "./season";

const read = (date: string) => readFileSync(new URL(`./fixtures/comprobarloteria-${date}.html`, import.meta.url), "utf8");

function load(date: string) {
  const list = parseComprobarLoteria(read(date), date);
  const table = getPrizeTable(date);
  if (!list || !table) throw new Error("fixture not understood");
  return { list, table };
}

function build(date: string) {
  const { list, table } = load(date);
  const prizes = buildNational(list, table);
  if (!prizes) throw new Error("fixture does not fit its table");
  return prizes;
}

describe("a Thursday draw", () => {
  const prizes = build("2026-12-24");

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
  const prizes = build("2026-11-07");

  it("reads the third prize and those to five digits", () => {
    expect(prizes.mainPrizes.map(({ tierId }) => tierId).slice(0, 4)).toEqual(["primero", "segundo", "tercero", "cinco"]);
    expect(prizes.mainPrizes).toHaveLength(15);
    // 7.500 plus the last three, two and one digits of the first prize.
    expect(prizePerDecimo(prizes, "10438")).toBe(762_000);
  });
});

describe("when something is off", () => {
  const date = "2026-12-24";
  const { list, table } = load(date);

  it("does not take the page of another day", () => {
    expect(parseComprobarLoteria(read(date), "2026-12-17")).toBeNull();
  });

  it("does not guess a row it does not know", () => {
    expect(parseComprobarLoteria(read(date).replace("Segundo premio", "Otro premio"), date)).toBeNull();
  });

  it("refuses a list that is missing a prize or has one too many", () => {
    expect(buildNational({ ...list, endings: list.endings.slice(1) }, table)).toBeNull();
    expect(buildNational({ ...list, endings: [...list.endings, list.endings[0]] }, table)).toBeNull();
    expect(buildNational({ ...list, main: list.main.slice(1) }, table)).toBeNull();
  });

  it("refuses amounts and totals that are not those of the table", () => {
    expect(buildNational(list, SATURDAY_TABLE)).toBeNull();
    const main = list.main.map((prize) => ({ ...prize, totalCents: prize.totalCents + 1 }));
    expect(buildNational({ ...list, main }, table)).toBeNull();
  });

  it("refuses refunds that leave out the last digit of the first prize", () => {
    const endings = list.endings.map((ending) => (ending.digits === "6" ? { ...ending, digits: "1" } : ending));
    expect(buildNational({ ...list, endings }, table)).toBeNull();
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
    const done = buildNationalResults(info, { state: "found", prizes: build("2026-12-24") }, after);
    expect(done).toMatchObject({ phase: "finished", sourceOk: true, decimoCents: 300 });
  });

  it("never says there is no prize when the results cannot be trusted", () => {
    expect(buildNationalResults(info, { state: "failed" }, after)).toMatchObject({ phase: "awaiting_data", sourceOk: false });
  });
});
