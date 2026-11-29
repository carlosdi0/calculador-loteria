"use client";

import type { ReactNode } from "react";
import { useNow } from "./useNow";

/** Renders its content only in the browser, where the current time is known. */
export function Ready({ children }: { children: (now: number) => ReactNode }) {
  const now = useNow();
  if (now === null) {
    return (
      <p className="tarjeta cargando" aria-live="polite">
        Cargando…
      </p>
    );
  }
  return <>{children(now)}</>;
}
