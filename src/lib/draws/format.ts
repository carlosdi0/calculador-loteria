const CENTS_PER_EURO = 100;

const integer = new Intl.NumberFormat("es-ES", {
  useGrouping: "always",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const eurosAndCents = new Intl.NumberFormat("es-ES", {
  useGrouping: "always",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEuros(cents: number): string {
  const isWhole = cents % CENTS_PER_EURO === 0;
  const formatter = isWhole ? integer : eurosAndCents;
  return `${formatter.format(cents / CENTS_PER_EURO)} €`;
}

/** 1794 -> "1.794". Spanish leaves four digits ungrouped unless told otherwise. */
export function formatCount(count: number): string {
  return integer.format(count);
}
