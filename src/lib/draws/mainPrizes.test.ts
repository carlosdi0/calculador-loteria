import { describe, expect, it } from "vitest";

import { getDemoResults } from "./demo";
import { MAIN_PRIZE_TIERS, getMainPrizes } from "./mainPrizes";

describe("getMainPrizes", () => {
  it("returns nothing while no main prize has come out", () => {
    expect(getMainPrizes("navidad", {})).toEqual([]);
    expect(getMainPrizes("navidad", { "00012": 2_000, "79431": 200_000 })).toEqual([]);
  });

  it("sorts highest first and names the tier", () => {
    const prizes = { "11111": 600_000, "22222": 40_000_000, "33333": 2_000_000, "44444": 10_000 };
    expect(getMainPrizes("navidad", prizes)).toEqual([
      { number: "22222", perDecimoCents: 40_000_000, tierId: "gordo" },
      { number: "33333", perDecimoCents: 2_000_000, tierId: "cuarto" },
      { number: "11111", perDecimoCents: 600_000, tierId: "quinto" },
    ]);
  });

  it("keeps the tier when smaller prizes are added on top", () => {
    const [prize] = getMainPrizes("navidad", { "70048": 12_510_000 });
    expect(prize.tierId).toBe("segundo");
  });

  it("uses the tiers of El Niño", () => {
    const prizes = { "00001": 20_000_000, "00002": 7_500_000, "00003": 2_500_000, "00004": 600_000 };
    expect(getMainPrizes("nino", prizes).map((prize) => prize.tierId)).toEqual(["primero", "segundo", "tercero"]);
  });

  it("finds every main prize of Navidad 2025", () => {
    const found = getMainPrizes("navidad", getDemoResults("navidad").prizesPerDecimoCents);
    for (const tier of MAIN_PRIZE_TIERS.navidad) {
      expect(found.filter((prize) => prize.tierId === tier.id)).toHaveLength(tier.count);
    }
    expect(found[0].number).toBe("79432");
  });
});
