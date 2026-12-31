import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { APP_NAME } from "@/lib/site";

export const alt = `${APP_NAME}: apunta tus décimos de Navidad, El Niño y Lotería Nacional`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BRAND = "#0e3a2d";
const BRAND_TEXT = "#f6f0e2";
const BRAND_SOFT = "#bdcfc3";
const GOLD = "#f2cf6b";

const fontPath = (weight: number) => join(process.cwd(), `src/app/_fonts/Figtree-${weight}.ttf`);
const [medium, extraBold] = await Promise.all([readFile(fontPath(500)), readFile(fontPath(800))]);

// Shared preview for every page (WhatsApp, X, Telegram...), rendered once at build time.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 96px",
          background: `radial-gradient(circle at 90% 0%, rgba(242, 207, 107, 0.22), transparent 55%), ${BRAND}`,
          color: BRAND_TEXT,
          fontFamily: "Figtree",
        }}
      >
        <svg width="120" height="84" viewBox="0 0 40 28">
          <path
            fill={GOLD}
            d="M4 0h32a4 4 0 0 1 4 4v6a4 4 0 0 0 0 8v6a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4v-6a4 4 0 0 0 0-8V4a4 4 0 0 1 4-4Z"
          />
          <path d="M27 4v20" fill="none" stroke={BRAND} strokeWidth="2" strokeDasharray="3 3" />
        </svg>
        <div style={{ marginTop: 40, fontSize: 92, fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1.05 }}>
          {APP_NAME}
        </div>
        <div style={{ marginTop: 28, maxWidth: 900, fontSize: 40, fontWeight: 500, lineHeight: 1.3, color: BRAND_SOFT }}>
          Apunta tus décimos de Navidad, El Niño y cada semana. El día del sorteo te decimos cuánto has ganado.
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Figtree", data: medium, weight: 500, style: "normal" },
        { name: "Figtree", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}
