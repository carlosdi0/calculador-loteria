/**
 * What each kind of draw pays per décimo and how many prizes of each it has.
 * The page we read leaves out the hundreds, the neighbours and the endings of
 * the first prize, so they are worked out from here. Checked against real
 * draws: 7 Thursdays, 8 Saturdays and the three specials below.
 */
export interface PrizeTable {
  decimoCents: number;
  main: {
    tierId: string;
    cents: number;
    count: number;
    /** The numbers just before and after. */
    neighbourCents?: number;
    /** The other 99 numbers that share the first three digits. */
    hundredCents?: number;
  }[];
  /** Endings drawn on their own, by number of digits. One drawn twice counts twice. */
  drawn: Record<2 | 3 | 4, { cents: number; count: number }>;
  /** Last digits of the first prize, which that number does not collect. */
  firstEndings: Partial<Record<2 | 3 | 4, number>>;
}

/** Money back for the last digit: two drawn plus the one of the first prize, never repeated. */
export const REFUND_DIGITS = 3;

const euros = (amount: number) => Math.round(amount * 100);

export const THURSDAY_TABLE: PrizeTable = {
  decimoCents: euros(3),
  main: [
    { tierId: "primero", cents: euros(30_000), count: 1, neighbourCents: euros(1_200), hundredCents: euros(30) },
    { tierId: "segundo", cents: euros(6_000), count: 1, neighbourCents: euros(747), hundredCents: euros(15) },
  ],
  drawn: {
    4: { cents: euros(75), count: 4 },
    3: { cents: euros(15), count: 7 },
    2: { cents: euros(6), count: 9 },
  },
  firstEndings: { 4: euros(75), 3: euros(15), 2: euros(6) },
};

export const SATURDAY_TABLE: PrizeTable = {
  decimoCents: euros(6),
  main: [
    { tierId: "primero", cents: euros(60_000), count: 1, neighbourCents: euros(1_000), hundredCents: euros(30) },
    { tierId: "segundo", cents: euros(12_000), count: 1, neighbourCents: euros(554), hundredCents: euros(30) },
  ],
  drawn: {
    4: { cents: euros(150), count: 4 },
    3: { cents: euros(30), count: 10 },
    2: { cents: euros(12), count: 9 },
  },
  firstEndings: { 3: euros(30), 2: euros(12) },
};

/** Hispanidad and Constitución of 2026. */
export const SPECIAL_130_TABLE: PrizeTable = {
  decimoCents: euros(15),
  main: [
    { tierId: "primero", cents: euros(130_000), count: 1, neighbourCents: euros(2_400), hundredCents: euros(75) },
    { tierId: "segundo", cents: euros(25_000), count: 1, neighbourCents: euros(1_532.5), hundredCents: euros(75) },
  ],
  drawn: {
    4: { cents: euros(375), count: 5 },
    3: { cents: euros(75), count: 15 },
    2: { cents: euros(30), count: 2 },
  },
  firstEndings: { 3: euros(75), 2: euros(75) },
};

/** La Cultura of 2026. */
export const SPECIAL_150_TABLE: PrizeTable = {
  decimoCents: euros(15),
  main: [
    { tierId: "primero", cents: euros(150_000), count: 1, neighbourCents: euros(2_100), hundredCents: euros(75) },
    { tierId: "segundo", cents: euros(30_000), count: 1, neighbourCents: euros(1_200), hundredCents: euros(75) },
    { tierId: "tercero", cents: euros(15_000), count: 1, neighbourCents: euros(622.5), hundredCents: euros(75) },
    { tierId: "cinco", cents: euros(7_500), count: 12 },
  ],
  drawn: {
    4: { cents: euros(375), count: 4 },
    3: { cents: euros(75), count: 11 },
    2: { cents: euros(30), count: 5 },
  },
  firstEndings: { 3: euros(75), 2: euros(30) },
};
