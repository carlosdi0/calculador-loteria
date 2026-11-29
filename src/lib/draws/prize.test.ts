import { describe, expect, it } from "vitest";

import { calcTicketPrize } from "./prize";

describe("calcTicketPrize", () => {
  it("pays the full prize for a full décimo", () => {
    expect(calcTicketPrize(2_000_000, 2000)).toEqual({
      grossCents: 2_000_000,
      taxCents: 0,
      netCents: 2_000_000,
    });
  });

  it("prorates a 5 € share", () => {
    expect(calcTicketPrize(2_000_000, 500)).toEqual({
      grossCents: 500_000,
      taxCents: 0,
      netCents: 500_000,
    });
  });

  it("taxes only what exceeds 40.000 € per décimo (the Gordo)", () => {
    expect(calcTicketPrize(40_000_000, 2000)).toEqual({
      grossCents: 40_000_000,
      taxCents: 7_200_000,
      netCents: 32_800_000,
    });
    expect(calcTicketPrize(40_000_000, 500)).toEqual({
      grossCents: 10_000_000,
      taxCents: 1_800_000,
      netCents: 8_200_000,
    });
  });

  it("does not tax exactly 40.000 €", () => {
    expect(calcTicketPrize(4_000_000, 2000).taxCents).toBe(0);
  });

  it("rounds to the cent, half up", () => {
    // 1200 * 1 / 2000 = 0.6 -> 1 ; 1200 * 833 / 2000 = 499.8 -> 500
    expect(calcTicketPrize(1200, 1).grossCents).toBe(1);
    expect(calcTicketPrize(1200, 833).grossCents).toBe(500);
    // 1000 * 1 / 2000 = 0.5 -> 1
    expect(calcTicketPrize(1000, 1).grossCents).toBe(1);
  });

  it("returns zeros when there is no prize", () => {
    expect(calcTicketPrize(0, 2000)).toEqual({ grossCents: 0, taxCents: 0, netCents: 0 });
  });
});
