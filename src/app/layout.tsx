import type { Metadata, Viewport } from "next";
import { Fraunces } from "next/font/google";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

// Self-hosted at build time: the browser makes no request to Google.
const display = Fraunces({ subsets: ["latin"], variable: "--fuente-titulo", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Calculador de Lotería",
    template: "%s · Calculador de Lotería",
  },
  description:
    "Apunta tus décimos y participaciones de la Lotería de Navidad y de El Niño. El día del sorteo te decimos cuánto has ganado.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0e3a2d" },
    { media: "(prefers-color-scheme: dark)", color: "#0c2f25" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={display.variable}>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
