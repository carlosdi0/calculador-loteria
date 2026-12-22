import type { DrawId } from "@/lib/domain/types";

export interface PrizeTier {
  id: string;
  /** Name people use: "El Gordo", "Quinto premio"... */
  label: string;
  /** Name of one prize, when `label` is plural. */
  singular?: string;
  /** Prize for one full décimo, in cents. */
  perDecimoCents: number;
  /** How many numbers get this prize in one draw. */
  count: number;
}

export interface MainPrize {
  number: string;
  perDecimoCents: number;
  tierId: string;
}

const euros = (amount: number) => amount * 100;

/** Highest first. Amounts per décimo as set by the official prize programme. */
export const MAIN_PRIZE_TIERS: Record<DrawId, readonly PrizeTier[]> = {
  navidad: [
    { id: "gordo", label: "El Gordo", perDecimoCents: euros(400_000), count: 1 },
    { id: "segundo", label: "Segundo premio", perDecimoCents: euros(125_000), count: 1 },
    { id: "tercero", label: "Tercer premio", perDecimoCents: euros(50_000), count: 1 },
    { id: "cuarto", label: "Cuartos premios", singular: "Cuarto premio", perDecimoCents: euros(20_000), count: 2 },
    { id: "quinto", label: "Quintos premios", singular: "Quinto premio", perDecimoCents: euros(6_000), count: 8 },
  ],
  nino: [
    { id: "primero", label: "Primer premio", perDecimoCents: euros(200_000), count: 1 },
    { id: "segundo", label: "Segundo premio", perDecimoCents: euros(75_000), count: 1 },
    { id: "tercero", label: "Tercer premio", perDecimoCents: euros(25_000), count: 1 },
  ],
};

/**
 * Small prizes with too many numbers to list. Kept apart from the main tiers
 * because its amount is shared with other prizes, so its numbers can't be told
 * apart in the results.
 */
export const SMALL_PRIZE_TIERS: Record<DrawId, readonly PrizeTier[]> = {
  navidad: [{ id: "pedrea", label: "La pedrea", perDecimoCents: euros(100), count: 1_794 }],
  nino: [],
};

/**
 * Numbers that got one of the main prizes, highest first. A number can add
 * smaller prizes on top (an ending, a hundred), so each one goes to the
 * highest tier its total reaches rather than to an exact amount.
 */
export function getMainPrizes(draw: DrawId, prizesPerDecimoCents: Record<string, number>): MainPrize[] {
  const tiers = MAIN_PRIZE_TIERS[draw];
  const lowest = tiers[tiers.length - 1].perDecimoCents;
  const found: MainPrize[] = [];

  for (const [number, perDecimoCents] of Object.entries(prizesPerDecimoCents)) {
    if (perDecimoCents < lowest) continue;
    const tier = tiers.find((candidate) => perDecimoCents >= candidate.perDecimoCents);
    if (tier) found.push({ number, perDecimoCents, tierId: tier.id });
  }

  return found.sort((a, b) => b.perDecimoCents - a.perDecimoCents || a.number.localeCompare(b.number));
}
