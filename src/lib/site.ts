export const APP_NAME = "Calculador de Lotería";

// Vercel sets the production domain on every deployment, previews included, so
// canonical links and the sitemap always point at the public site.
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = productionHost ? `https://${productionHost}` : "http://localhost:3000";
