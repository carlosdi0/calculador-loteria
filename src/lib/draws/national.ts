import type { MainPrize, PrizeEnding } from "@/lib/domain/types";

/**
 * Prizes of the ordinary draws, read from two public pages. PlayLoterías has
 * every category but lists an ending drawn twice (which pays twice) only once;
 * Comprobar Lotería repeats it and gives the total of the big numbers, but
 * leaves out part of the categories. Results are used only if both agree.
 */

/** The digits a rule pays to, "del 38900 al 38999" included. */
interface Range {
  from: string;
  to: string;
  cents: number;
  /** The winning number of the range does not collect it. */
  except: string | null;
}

export interface FullList {
  decimoCents: number;
  main: MainPrize[];
  neighbours: { number: string; cents: number }[];
  ranges: Range[];
  /** Drawn on their own. Each one appears once even if it was drawn twice. */
  drawn: PrizeEnding[];
  /** Last digits of a main prize, which that number does not collect. */
  derived: (PrizeEnding & { except: string })[];
}

export interface CheckList {
  /** Everything each big number collects. */
  totals: Record<string, number>;
  /** Drawn endings, repeated when drawn twice, plus every reintegro. */
  endings: PrizeEnding[];
}

export interface NationalPrizes {
  decimoCents: number;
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

/** "1.532,50 €" -> 153250. Null for anything else. */
function toCents(text: string): number | null {
  const match = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))? €$/.exec(text);
  if (!match) return null;
  const cents = Number(match[1].replace(/\./g, "")) * 100 + Number(match[2] ?? 0);
  return cents > 0 ? cents : null;
}

function tableRows(html: string): string[][] {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(([, cell]) => cell),
  );
}

/** Null when the page is not the expected one or has a row we do not understand. */
export function parsePlayLoterias(html: string, date: string): FullList | null {
  const [year, month, day] = date.split("-");
  if (!html.includes(`/loteria-nacional-resultados/dia-${day}-${month}-${year}/" />`)) return null;
  const price = /décimo a ([\d.,]+\s€)/.exec(html);
  const decimoCents = price && toCents(toText(price[1]));
  const table = /<table class="pl-tabla pl-tabla--ln">([\s\S]*?)<\/table>/.exec(html);
  if (!decimoCents || !table) return null;

  const list: FullList = { decimoCents, main: [], neighbours: [], ranges: [], drawn: [], derived: [] };

  for (const cells of tableRows(table[1])) {
    if (cells[0] && toText(cells[0]) === "Categoría") continue;
    if (cells.length !== 3) return null;
    const category = toText(cells[0].replace(/<span class="pl-ln-explica">[\s\S]*?<\/span>/, ""));
    const cents = toCents(toText(cells[2]));
    const patterns = [...cells[1].matchAll(/<span class="pl-ln-patron">([\s\S]*?)<\/span>/g)].map(([, text]) => toText(text));
    if (cents === null || patterns.length === 0) return null;
    // "Centena del 1.er premio (38986)": the number the rule comes from.
    const origin = /\((\d{5})\)$/.exec(category)?.[1] ?? null;

    for (const pattern of patterns) {
      const range = /^del (\d{5}) al (\d{5})$/.exec(pattern);
      const derived = /^acaban en (\d{1,4})$/.exec(pattern);
      if (range) list.ranges.push({ from: range[1], to: range[2], cents, except: origin });
      else if (derived && origin) list.derived.push({ digits: derived[1], cents, except: origin });
      else if (/^\d{5}$/.test(pattern) && TIERS[category]) {
        list.main.push({ number: pattern, perDecimoCents: cents, tierId: TIERS[category] });
      } else if (/^\d{5}$/.test(pattern) && category.startsWith("Aproximaciones")) {
        list.neighbours.push({ number: pattern, cents });
      } else if (/^\d{1,4}$/.test(pattern) && /extracción de [1-4] cifras?/i.test(category)) {
        list.drawn.push({ digits: pattern, cents });
      } else return null;
    }
  }
  const has = (tierId: string) => list.main.some((prize) => prize.tierId === tierId);
  return has("primero") && has("segundo") && list.drawn.length > 0 ? list : null;
}

/** Null when the page is not the expected one or has a row we do not understand. */
export function parseComprobarLoteria(html: string, date: string): CheckList | null {
  if (!html.includes(`<time datetime="${date}">`)) return null;
  const list: CheckList = { totals: {}, endings: [] };

  for (const cells of tableRows(html).map((row) => row.map(toText))) {
    if (cells[0] === "Categoría" || cells[0] === "Terminación") continue;
    const cents = toCents((cells.at(-1) ?? "").replace(/^(\d+)(,\d{2} €)$/, "$1$2"));
    if (cents === null) return null;
    const big = cells.length === 2 && /· (\d{5})$/.exec(cells[0]);
    if (big) list.totals[big[1]] = cents;
    else if (cells.length === 3 && /^\d{1,4}$/.test(cells[0])) list.endings.push({ digits: cells[0], cents });
    else return null;
  }
  return Object.keys(list.totals).length > 0 && list.endings.length > 0 ? list : null;
}

const key = ({ digits, cents }: PrizeEnding) => `${digits}:${cents}`;

function numbersIn({ from, to }: Range): string[] {
  const start = Number(from);
  return Array.from({ length: Math.max(0, Number(to) - start + 1) }, (_, i) => String(start + i).padStart(5, "0"));
}

/** Null when the two lists contradict each other. */
export function mergeNational(full: FullList, check: CheckList): NationalPrizes | null {
  // Every reintegro is on the check list; only the one of the first prize is a derived ending.
  const isReintegro = ({ digits }: PrizeEnding) => digits.length === 1;
  const expected = new Set([...full.drawn, ...full.derived.filter(isReintegro)].map(key));
  const seen = new Set(check.endings.map(key));
  if (expected.size !== seen.size || [...expected].some((item) => !seen.has(item))) return null;

  const derivedReintegros = new Set(full.derived.filter(isReintegro).map(key));
  const drawn = check.endings.filter((ending) => !derivedReintegros.has(key(ending)));
  const endings: PrizeEnding[] = [...drawn, ...full.derived.map(({ digits, cents }) => ({ digits, cents }))];

  const listed = new Set([
    ...full.main.map(({ number }) => number),
    ...full.neighbours.map(({ number }) => number),
    ...full.ranges.flatMap(numbersIn),
  ]);

  const totalOf = (number: string): number => {
    const add = <T extends { cents: number }>(items: T[], applies: (item: T) => boolean) =>
      items.reduce((sum, item) => (applies(item) ? sum + item.cents : sum), 0);
    return (
      add(full.main.map((prize) => ({ ...prize, cents: prize.perDecimoCents })), (prize) => prize.number === number) +
      add(full.neighbours, (neighbour) => neighbour.number === number) +
      add(full.ranges, (range) => range.except !== number && number >= range.from && number <= range.to) +
      add(drawn, ({ digits }) => number.endsWith(digits)) +
      add(full.derived, ({ digits, except }) => except !== number && number.endsWith(digits))
    );
  };

  const prizesPerDecimoCents: Record<string, number> = {};
  for (const number of listed) prizesPerDecimoCents[number] = totalOf(number);

  // The other site publishes what each big number collects in all: our sums must give the same.
  const main = full.main.map(({ number }) => number);
  const agree =
    main.length === Object.keys(check.totals).length &&
    main.every((number) => check.totals[number] === prizesPerDecimoCents[number]);
  if (!agree) return null;

  return {
    decimoCents: full.decimoCents,
    prizesPerDecimoCents,
    endings,
    mainPrizes: [...full.main].sort((a, b) => b.perDecimoCents - a.perDecimoCents || a.number.localeCompare(b.number)),
  };
}
