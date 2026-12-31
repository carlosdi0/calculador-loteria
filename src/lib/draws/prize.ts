import { DECIMO_CENTS, type DrawResults, type TicketPrize } from "@/lib/domain/types";

const TAX_EXEMPT_PER_DECIMO_CENTS = 4_000_000;
const TAX_RATE_PERCENT = 20;

/** Integer division rounded half up, so cents never go through floats. */
function divideRounded(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** Prize for one full décimo of a number, in cents. 0 without prize. */
export function prizePerDecimo(
  results: Pick<DrawResults, "prizesPerDecimoCents" | "endings">,
  number: string,
): number {
  const listed = results.prizesPerDecimoCents[number];
  if (listed !== undefined) return listed;
  return results.endings.reduce(
    (sum, { digits, cents }) => (number.endsWith(digits) ? sum + cents : sum),
    0,
  );
}

export function calcTicketPrize(
  prizePerDecimoCents: number,
  amountCents: number,
  decimoCents: number = DECIMO_CENTS,
): TicketPrize {
  if (prizePerDecimoCents <= 0 || amountCents <= 0) {
    return { grossCents: 0, taxCents: 0, netCents: 0 };
  }
  const grossCents = divideRounded(
    prizePerDecimoCents * amountCents,
    decimoCents,
  );
  const taxablePerDecimo = Math.max(
    0,
    prizePerDecimoCents - TAX_EXEMPT_PER_DECIMO_CENTS,
  );
  const taxCents = divideRounded(
    taxablePerDecimo * TAX_RATE_PERCENT * amountCents,
    100 * decimoCents,
  );
  return { grossCents, taxCents, netCents: grossCents - taxCents };
}
