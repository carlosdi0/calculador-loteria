/**
 * Orders ticket numbers by their ending: last digit first, then the one
 * before it, so 12345 and 00045 end up next to each other.
 */
export function compareByEnding(a: string, b: string): number {
  for (let i = 1; i <= Math.max(a.length, b.length); i++) {
    const diff = (a.at(-i) ?? "").localeCompare(b.at(-i) ?? "");
    if (diff !== 0) return diff;
  }
  return 0;
}

/** How many different numbers end in each digit: index 0 is the count for 0, and so on. */
export function countByEnding(numbers: Iterable<string>): number[] {
  const counts = Array<number>(10).fill(0);
  for (const number of new Set(numbers)) {
    const digit = Number(number.at(-1));
    if (Number.isInteger(digit)) counts[digit]++;
  }
  return counts;
}
