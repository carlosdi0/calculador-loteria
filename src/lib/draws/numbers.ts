const TICKET_NUMBER_LENGTH = 5;
const DIGITS_1_TO_5 = /^\d{1,5}$/;

export function normalizeTicketNumber(raw: string): string | null {
  const compact = raw.replace(/\s+/g, "");
  if (!DIGITS_1_TO_5.test(compact)) return null;
  return compact.padStart(TICKET_NUMBER_LENGTH, "0");
}
