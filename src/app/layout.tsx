import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { APP_NAME, SITE_URL } from "@/lib/site";
import { AppProviders } from "@/providers/AppProviders";
import "./globals.css";

// Self-hosted at build time: the browser makes no request to Google.
const appFont = Figtree({ subsets: ["latin"], variable: "--fuente-app", display: "swap" });

const DESCRIPTION =
  "Apunta tus décimos y participaciones de Navidad, El Niño y los sorteos de Lotería Nacional de jueves y sábado. El día del sorteo te decimos cuánto has ganado y lo que se queda Hacienda. Gratis y sin registrarte.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${APP_NAME} Nacional, Navidad y El Niño`,
    template: `%s · ${APP_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: APP_NAME,
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: APP_NAME,
    title: `${APP_NAME} Nacional, Navidad y El Niño`,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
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
