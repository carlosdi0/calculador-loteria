"use client";

import { useState, type ReactNode } from "react";
import { ScreenSkeleton } from "./Skeleton";
import { useNow } from "./useNow";

interface Props {
  children: (now: number) => ReactNode;
  /** The screen starts with the draw tabs. */
  tabs?: boolean;
}

/** Renders its content only in the browser, where the current time is known. */
export function Ready({ children, tabs }: Props) {
  const now = useNow();
  // Next hides a left screen instead of removing it, and showing it again would replay
  // the animation: it is dropped once it has run.
  const [animate, setAnimate] = useState(now === null);

  if (now === null) return <ScreenSkeleton tabs={tabs} />;
  return (
    <div className={animate ? "pantalla entrada" : "pantalla"} onAnimationEnd={() => setAnimate(false)}>
      {children(now)}
    </div>
  );
}
