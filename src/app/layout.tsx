import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

// Self-hosted at build time: the browser makes no request to Google.
const appFont = Figtree({ subsets: ["latin"], variable: "--fuente-app", display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "Calculador de Lotería",
    template: "%s · Calculador de Lotería",
  },
  description:
    "Apunta tus décimos y participaciones de la Lotería de Navidad y de El Niño. El día del sorteo te decimos cuánto has ganado.",
  // Name under the icon on an iPhone home screen.
  appleWebApp: { capable: true, title: "Lotería", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the bottom menu reach under the home indicator of an iPhone.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0e3a2d" },
    { media: "(prefers-color-scheme: dark)", color: "#0c2f25" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={appFont.variable}>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
