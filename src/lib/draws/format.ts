const CENTS_PER_EURO = 100;

const euros = new Intl.NumberFormat("es-ES", {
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
  const formatter = isWhole ? euros : eurosAndCents;
  return `${formatter.format(cents / CENTS_PER_EURO)} €`;
}
