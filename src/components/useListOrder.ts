"use client";

import { useSyncExternalStore } from "react";

export type ListOrder = "prize" | "added" | "ending";

const ORDERS: readonly ListOrder[] = ["prize", "added", "ending"];

// Kept apart so an order picked weeks before the draw does not hide the
// winners-first default on draw day.
const STORAGE_KEYS = { plain: "orden-lista", withPrizes: "orden-lista-premios" } as const;
type Slot = keyof typeof STORAGE_KEYS;

// Undefined until read from storage; null when nothing was picked yet.
const current: Record<Slot, ListOrder | null | undefined> = { plain: undefined, withPrizes: undefined };
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot(slot: Slot): ListOrder | null {
  if (current[slot] === undefined) {
    try {
      const value = localStorage.getItem(STORAGE_KEYS[slot]);
      current[slot] = ORDERS.includes(value as ListOrder) ? (value as ListOrder) : null;
    } catch {
      current[slot] = null;
    }
  }
  return current[slot];
}

function chooseOrder(slot: Slot, order: ListOrder): void {
  current[slot] = order;
  try {
    localStorage.setItem(STORAGE_KEYS[slot], order);
  } catch {
    // Private mode or blocked storage: the choice lasts until the page reloads.
  }
  for (const listener of listeners) listener();
}

/**
 * The order picked for the number lists, remembered on this device, one for
 * lists without prizes and one for lists with them. Null until one is picked.
 */
export function useListOrder(withPrizes: boolean): [ListOrder | null, (order: ListOrder) => void] {
  const slot: Slot = withPrizes ? "withPrizes" : "plain";
  const picked = useSyncExternalStore(subscribe, () => snapshot(slot), () => null);
  return [picked, (order) => chooseOrder(slot, order)];
}
