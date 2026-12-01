"use client";

import { useSyncExternalStore } from "react";

export type ListOrder = "prize" | "added" | "ending";
export type SortDirection = "asc" | "desc";

export interface ListSort {
  order: ListOrder;
  direction: SortDirection;
}

const ORDERS: readonly ListOrder[] = ["prize", "added", "ending"];

/** Biggest prizes first; the rest from first to last. */
export function defaultDirection(order: ListOrder): SortDirection {
  return order === "prize" ? "desc" : "asc";
}

// Kept apart so an order picked weeks before the draw does not hide the
// winners-first default on draw day.
const STORAGE_KEYS = { plain: "orden-lista", withPrizes: "orden-lista-premios" } as const;
type Slot = keyof typeof STORAGE_KEYS;

// Undefined until read from storage; null when nothing was picked yet.
const current: Record<Slot, ListSort | null | undefined> = { plain: undefined, withPrizes: undefined };
const listeners = new Set<() => void>();

/** Stored as "order:direction"; a bare "order" comes from before directions existed. */
function parse(value: string | null): ListSort | null {
  const [order, direction] = (value ?? "").split(":");
  if (!ORDERS.includes(order as ListOrder)) return null;
  return {
    order: order as ListOrder,
    direction: direction === "asc" || direction === "desc" ? direction : defaultDirection(order as ListOrder),
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot(slot: Slot): ListSort | null {
  if (current[slot] === undefined) {
    try {
      current[slot] = parse(localStorage.getItem(STORAGE_KEYS[slot]));
    } catch {
      current[slot] = null;
    }
  }
  return current[slot];
}

function choose(slot: Slot, sort: ListSort): void {
  current[slot] = sort;
  try {
    localStorage.setItem(STORAGE_KEYS[slot], `${sort.order}:${sort.direction}`);
  } catch {
    // Private mode or blocked storage: the choice lasts until the page reloads.
  }
  for (const listener of listeners) listener();
}

/**
 * The order picked for the number lists, remembered on this device, one for
 * lists without prizes and one for lists with them. Null until one is picked.
 */
export function useListSort(withPrizes: boolean): [ListSort | null, (sort: ListSort) => void] {
  const slot: Slot = withPrizes ? "withPrizes" : "plain";
  const picked = useSyncExternalStore(subscribe, () => snapshot(slot), () => null);
  return [picked, (sort) => choose(slot, sort)];
}
