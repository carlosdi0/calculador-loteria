/**
 * The line of digits at the bottom of a décimo, "5001703012>0123450000". Its
 * print is plain, unlike the big number, which has lines drawn over it.
 * There is no public description of it; worked out from a real décimo:
 *   5 | 001 draw of the year | 7 last digit of the year | 03 fraction | 012 series
 *   0 | 12345 number | 0000 unknown
 */
export interface TicketCode {
  number: string;
  /** Position of the draw within its year. */
  sequence: number;
  yearDigit: number;
}

// Not anchored: the black squares at both ends are often read as one more digit.
const CODE = /\d(\d{3})(\d)\d{5}>0(\d{5})\d{4}/;

/** Null when the text has no line like that. */
export function readTicketCode(text: string): TicketCode | null {
  for (const line of text.split("\n")) {
    const match = CODE.exec(line.replace(/\s/g, ""));
    if (match) return { sequence: Number(match[1]), yearDigit: Number(match[2]), number: match[3] };
  }
  return null;
}

export function isSameCode(a: TicketCode | null, b: TicketCode | null): boolean {
  return a !== null && b !== null && a.number === b.number && a.sequence === b.sequence && a.yearDigit === b.yearDigit;
}
