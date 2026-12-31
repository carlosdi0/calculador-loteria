import type { NextRequest } from "next/server";

import { getDrawResults, toDrawStatus } from "@/lib/draws/results";
import { hasDemo } from "@/lib/draws/demo";
import { findDraw } from "@/lib/draws/season";

const LIVE_CACHE_CONTROL = "public, s-maxage=60, stale-while-revalidate=30";
const NO_CACHE = "no-store";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/sorteo/[draw]/estado">,
) {
  const { draw } = await ctx.params;
  const info = findDraw(draw);
  if (!info) {
    return Response.json(
      { error: "Sorteo desconocido" },
      { status: 404, headers: { "Cache-Control": LIVE_CACHE_CONTROL } },
    );
  }
  const demo = request.nextUrl.searchParams.get("ejemplo") === "1";
  if (demo && !hasDemo(info.draw)) {
    return Response.json(
      { error: "Este sorteo no tiene ejemplo" },
      { status: 404, headers: { "Cache-Control": LIVE_CACHE_CONTROL } },
    );
  }
  const results = await getDrawResults(info, { demo });
  return Response.json(toDrawStatus(results), {
    headers: {
      "Cache-Control": results.sourceOk ? LIVE_CACHE_CONTROL : NO_CACHE,
    },
  });
}
