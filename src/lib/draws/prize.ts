import { DECIMO_CENTS, type TicketPrize } from "@/lib/domain/types";

const TAX_EXEMPT_PER_DECIMO_CENTS = 4_000_000;
const TAX_RATE_PERCENT = 20;

/** Integer division rounded half up, so cents never go through floats. */
function divideRounded(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

export function calcTicketPrize(
  prizePerDecimoCents: number,
  amountCents: number,
): TicketPrize {
  if (prizePerDecimoCents <= 0 || amountCents <= 0) {
    return { grossCents: 0, taxCents: 0, netCents: 0 };
  }
  const grossCents = divideRounded(
    prizePerDecimoCents * amountCents,
    DECIMO_CENTS,
  );
  const taxablePerDecimo = Math.max(
    0,
    prizePerDecimoCents - TAX_EXEMPT_PER_DECIMO_CENTS,
  );
  const taxCents = divideRounded(
    taxablePerDecimo * TAX_RATE_PERCENT * amountCents,
    100 * DECIMO_CENTS,
  );
  return { grossCents, taxCents, netCents: grossCents - taxCents };
}
