import type { Metadata, Viewport } from "next";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
