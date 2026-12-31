import { createHash } from "node:crypto";

import { DECIMO_CENTS, type DrawId, type DrawResults } from "@/lib/domain/types";

import { getMainPrizes } from "./mainPrizes";
import demoFile from "../../../public/demo/navidad-2025.json";

const CENTS_PER_EURO = 100;
const DEMO_DRAWS: readonly DrawId[] = ["navidad"];

export const DEMO_YEAR = 2025;

export function hasDemo(draw: DrawId): boolean {
  return DEMO_DRAWS.includes(draw);
}

function buildNavidad2025(): DrawResults {
  const prizesPerDecimoCents: Record<string, number> = {};
  for (const [number, euros] of Object.entries(demoFile.premios)) {
    prizesPerDecimoCents[number] = euros * CENTS_PER_EURO;
  }
  const hash = createHash("sha1")
    .update(JSON.stringify(prizesPerDecimoCents))
    .digest("hex")
    .slice(0, 12);
  return {
    draw: "navidad",
    year: DEMO_YEAR,
    date: `${DEMO_YEAR}-12-22`,
    drawDate: "2025-12-22T09:00:00+01:00",
    label: "Lotería de Navidad",
    decimoCents: DECIMO_CENTS,
    phase: "finished",
    version: `demo-${hash}`,
    updatedAt: null,
    official: true,
    sourceOk: true,
    demo: true,
    prizesPerDecimoCents,
    endings: [],
    mainPrizes: getMainPrizes("navidad", prizesPerDecimoCents),
  };
}

let cached: DrawResults | null = null;

/** Bundled with the server code (static import), so it needs no network or file access. */
export function getDemoResults(draw: DrawId): DrawResults {
  if (!hasDemo(draw)) throw new Error(`No demo available for ${draw}`);
  cached ??= buildNavidad2025();
  return cached;
}
