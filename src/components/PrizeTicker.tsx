"use client";

import { useState } from "react";
import type { DrawResultsState } from "@/lib/contracts";
import type { DrawInfo } from "@/lib/domain/types";
import { formatEuros } from "@/lib/draws/format";
import { getTiers } from "@/lib/draws/mainPrizes";
import { getPlaces } from "@/lib/draws/places";

const SECONDS_PER_PRIZE = 9;
const MIN_SECONDS = 24;

interface Props {
  info: DrawInfo;
  results: DrawResultsState;
}

/** A line at the very top with the main prizes passing by, once there are any. */
export function PrizeTicker({ info, results }: Props) {
  const [paused, setPaused] = useState(false);
  if (results.mainPrizes.length === 0) return null;

  const tiers = getTiers(info, results.mainPrizes);
  const items = results.mainPrizes.map(({ number, tierId }) => {
    const tier = tiers.find(({ id }) => id === tierId);
    const places = getPlaces(info.draw, info.year, number);
    return (
      <li key={number}>
        {tier?.singular ?? tier?.label} <strong>{number}</strong>
        {tier && ` · ${formatEuros(tier.perDecimoCents)} al décimo`}
        {places && ` · Ha tocado en ${places}`}
      </li>
    );
  });
  const seconds = Math.max(MIN_SECONDS, items.length * SECONDS_PER_PRIZE);

  return (
    <section className={`rotulo${paused ? " parado" : ""}`} aria-label="Últimos premios">
      <div className="rotulo-ventana">
        <div className="rotulo-cinta" style={{ animationDuration: `${seconds}s` }}>
          <ul>{items}</ul>
          {/* Second copy, so the line never ends */}
          <ul aria-hidden="true">{items}</ul>
        </div>
      </div>
      <button type="button" aria-label={paused ? "Mover el rótulo" : "Parar el rótulo"} onClick={() => setPaused(!paused)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d={paused ? "M4 2.5v11l9-5.5z" : "M4 3h3v10H4zM9 3h3v10H9z"} />
        </svg>
      </button>
    </section>
  );
}
