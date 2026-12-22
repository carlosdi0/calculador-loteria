"use client";

import type { ReactNode } from "react";
import { ScreenSkeleton } from "./Skeleton";
import { useNow } from "./useNow";

interface Props {
  children: (now: number) => ReactNode;
  screen: "home" | "numbers" | "account";
}

/** Renders its content only in the browser, where the current time is known. */
export function Ready({ children, screen }: Props) {
  const now = useNow();
  return now === null ? <ScreenSkeleton screen={screen} /> : <>{children(now)}</>;
}
