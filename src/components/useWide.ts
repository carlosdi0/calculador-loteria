"use client";

import { useSyncExternalStore } from "react";

/** Same breakpoint as the two-column layout in globals.css. */
const WIDE_QUERY = "(min-width: 1000px)";

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(WIDE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** True on screens wide enough for two columns. Use only in content rendered in the browser. */
export function useWide(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE_QUERY).matches,
    () => false,
  );
}
