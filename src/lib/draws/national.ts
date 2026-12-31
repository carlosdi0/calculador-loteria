import type { MainPrize, PrizeEnding } from "@/lib/domain/types";

import { REFUND_DIGITS, type PrizeTable } from "./prizeTables";

/**
 * Prizes of the ordinary draws. Comprobar Lotería gives the big numbers and the
 * drawn endings; the rest comes from the prize table of that kind of draw. With
 * a single source, the page is only used if it fits the table to the cent.
 */

export interface PublishedList {
  /** With everything each number collects, not only its main prize. */
  main: { tierId: string; number: string; totalCents: number }[];
  /** Repeated when drawn twice, plus every refund digit. */
  endings: PrizeEnding[];
}

export interface NationalPrizes {
  prizesPerDecimoCents: Record<string, number>;
  endings: PrizeEnding[];
  mainPrizes: MainPrize[];
}

const TIERS: Record<string, string> = {
  "Primer premio": "primero",
  "Segundo premio": "segundo",
  "Tercer premio": "tercero",
  "Extracción de 5 cifras": "cinco",
};

function toText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&euro;/g, "€")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/\s+/g, " ")
    .trim();
}

/** "1.532,50 €" and "6000,00 €" -> cents. Null for anything else. */
function toCents(text: string): number | null {
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))? €$/.exec(text);
  if (!match) return null;
  const cents = Number(match[1].replace(/\./g, "")) * 100 + Number(match[2] ?? 0);
  return cents > 0 ? cents : null;
}

function tableRows(html: string): string[][] {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(([, cell]) => toText(cell)),
  );
}

/** Null when the page is not the expected one or has a row we do not understand. */
export function parseComprobarLoteria(html: string, date: string): PublishedList | null {
  if (!html.includes(`<time datetime="${date}">`)) return null;
  const list: PublishedList = { main: [], endings: [] };

  for (const cells of tableRows(html)) {
    if (cells[0] === "Categoría" || cells[0] === "Terminación") continue;
    const cents = toCents(cells.at(-1) ?? "");
    if (cents === null) return null;
    const big = cells.length === 2 && /^(.+) · (\d{5})$/.exec(cells[0]);
    if (big && TIERS[big[1]]) list.main.push({ tierId: TIERS[big[1]], number: big[2], totalCents: cents });
    else if (cells.length === 3 && /^\d{1,4}$/.test(cells[0])) list.endings.push({ digits: cells[0], cents });
    else return null;
  }
  return list;
}

/** Whether it has every prize of the table, no more and no less, at its amount. */
function isComplete({ main, endings }: PublishedList, table: PrizeTable): boolean {
  const ofLength = (length: number) => endings.filter(({ digits }) => digits.length === length);
  const refunds = ofLength(1);
  const first = main.find(({ tierId }) => tierId === "primero");
  return (
    first !== undefined &&
    main.length === table.main.reduce((sum, { count }) => sum + count, 0) &&
    table.main.every((tier) => main.filter(({ tierId }) => tierId === tier.tierId).length === tier.count) &&
    ([2, 3, 4] as const).every((length) => {
      const found = ofLength(length);
      return found.length === table.drawn[length].count && found.every(({ cents }) => cents === table.drawn[length].cents);
    }) &&
    refunds.length === REFUND_DIGITS &&
    new Set(refunds.map(({ digits }) => digits)).size === REFUND_DIGITS &&
    refunds.every(({ cents }) => cents === table.decimoCents) &&
    refunds.some(({ digits }) => first.number.endsWith(digits))
  );
}

function neighboursOf(number: string): string[] {
  return [Number(number) - 1, Number(number) + 1].map((n) => String((n + 100_000) % 100_000).padStart(5, "0"));
}

function hundredOf(number: string): string[] {
  return Array.from({ length: 100 }, (_, i) => number.slice(0, 3) + String(i).padStart(2, "0"));
}

/** Null when the published list does not fit the table. */
export function buildNational(list: PublishedList, table: PrizeTable): NationalPrizes | null {
  if (!isComplete(list, table)) return null;
  const { main } = list;
  const first = main.find(({ tierId }) => tierId === "primero")!.number;

  const firstEndings: PrizeEnding[] = Object.entries(table.firstEndings).map(([length, cents]) => ({
    digits: first.slice(-Number(length)),
    cents,
  }));
  const endings = [...list.endings, ...firstEndings];

  const prizesPerDecimoCents: Record<string, number> = {};
  const pay = (number: string, cents: number) => {
    prizesPerDecimoCents[number] = (prizesPerDecimoCents[number] ?? 0) + cents;
  };
  for (const tier of table.main) {
    for (const { number } of main.filter(({ tierId }) => tierId === tier.tierId)) {
      pay(number, tier.cents);
      if (tier.neighbourCents) for (const near of neighboursOf(number)) pay(near, tier.neighbourCents);
      if (tier.hundredCents) for (const near of hundredOf(number)) if (near !== number) pay(near, tier.hundredCents);
    }
  }
  for (const number of Object.keys(prizesPerDecimoCents)) {
    // The first prize does not collect its own endings, its refund included.
    const applies = ({ digits }: PrizeEnding) => number.endsWith(digits) && !(number === first && digits.length === 1);
    for (const { cents } of (number === first ? list.endings : endings).filter(applies)) pay(number, cents);
  }

  // The page adds up what each big number collects: our sums must give the same.
  if (main.some(({ number, totalCents }) => prizesPerDecimoCents[number] !== totalCents)) return null;

  const centsOf = new Map(table.main.map(({ tierId, cents }) => [tierId, cents]));
  return {
    prizesPerDecimoCents,
    endings,
    mainPrizes: main
      .map(({ tierId, number }) => ({ tierId, number, perDecimoCents: centsOf.get(tierId)! }))
      .sort((a, b) => b.perDecimoCents - a.perDecimoCents || a.number.localeCompare(b.number)),
  };
}
