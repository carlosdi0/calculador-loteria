import type { MetadataRoute } from "next";

const BRAND = "#0e3a2d";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Calculador de Lotería",
    short_name: "Lotería",
    description: "Apunta tus décimos de Navidad, El Niño y Lotería Nacional y mira cuánto has ganado el día del sorteo.",
    lang: "es",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    // Same green as the header, so the launch screen blends into the app.
    background_color: BRAND,
    theme_color: BRAND,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
