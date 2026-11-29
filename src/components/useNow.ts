"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 30_000;

let current: number | null = null;

function subscribe(onChange: () => void): () => void {
  current = Date.now();
  const timer = setInterval(() => {
    current = Date.now();
    onChange();
  }, TICK_MS);
  return () => clearInterval(timer);
}

const getSnapshot = () => current;
const getServerSnapshot = () => null;

/** Current time in ms, or null during server render and hydration (hydration-safe). */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
