"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ScreenSkeleton } from "./Skeleton";

/** After this long, show what there is: each part has its own loading state. */
const MAX_WAIT_MS = 4_000;

interface Props {
  /** Everything the screen needs has arrived. Going back to false does not hide it again. */
  ready: boolean;
  screen: "home" | "numbers";
  children: ReactNode;
}

/** Goes from the skeleton to the finished screen in a single step. */
export function Reveal({ ready, screen, children }: Props) {
  const [revealed, setRevealed] = useState(ready);
  // Next hides a left screen instead of removing it, and showing it again would replay
  // the animation: it is dropped once it has run.
  const [animate, setAnimate] = useState(!ready);

  if (ready && !revealed) setRevealed(true);

  useEffect(() => {
    if (revealed) return;
    const timer = setTimeout(() => setRevealed(true), MAX_WAIT_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  if (!revealed) return <ScreenSkeleton screen={screen} />;
  return (
    <div className={animate ? "pantalla entrada" : "pantalla"} onAnimationEnd={() => setAnimate(false)}>
      {children}
    </div>
  );
}
