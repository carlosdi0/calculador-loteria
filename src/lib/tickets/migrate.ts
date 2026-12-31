import type { TicketInput } from "@/lib/domain/types";
import { StoreError, toUserMessage, type BulkStore, type ClaimableStore } from "./store";

export type MigrationResult =
  | { ok: true; count: number }
  | { ok: false; message: string };

/**
 * Moves device tickets into the account. The device tickets are claimed
 * (removed from storage) BEFORE inserting, so a second run (strict mode,
 * another tab) finds nothing and cannot duplicate them. If the insert fails
 * they are put back.
 */
export async function migrateLocalTickets(
  local: ClaimableStore,
  cloud: BulkStore,
): Promise<MigrationResult> {
  let claimed;
  try {
    claimed = await local.claimAll();
  } catch (error) {
    return { ok: false, message: toUserMessage(error) };
  }
  if (claimed.length === 0) return { ok: true, count: 0 };

  const inputs: TicketInput[] = claimed.map(
    ({ draw, year, date, number, amountCents, note }) => ({ draw, year, date, number, amountCents, note }),
  );

  try {
    await cloud.addMany(inputs);
  } catch (error) {
    try {
      await local.restore(claimed);
    } catch {
      return {
        ok: false,
        message: new StoreError(
          "No hemos podido copiar tus décimos a la cuenta y tampoco conservarlos en este dispositivo.",
        ).message,
      };
    }
    return { ok: false, message: toUserMessage(error) };
  }
  return { ok: true, count: claimed.length };
}
