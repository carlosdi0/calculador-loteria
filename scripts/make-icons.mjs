// Usage: node scripts/make-icons.mjs
// Draws the PNG icons of the installable app from src/app/icon.svg. Needs Chrome installed.
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const source = await readFile("src/app/icon.svg", "utf8");
const [, background, drawing] = source.match(/(<rect[^>]*\/>)(.*)<\/svg>/s) ?? [];
if (!drawing) throw new Error("src/app/icon.svg no longer has the expected shape");

const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${inner}</svg>`;
const square = background.replace(/ rx="[^"]*"/, "");
/** Phones cut maskable icons into circles and squircles: the drawing stays inside the middle 80 %. */
const inSafeZone = `<g transform="translate(32 32) scale(0.78) translate(-32 -32)">${drawing}</g>`;

const ICONS = [
  { file: "public/icons/icon-192.png", size: 192, markup: svg(background + drawing), transparent: true },
  { file: "public/icons/icon-512.png", size: 512, markup: svg(background + drawing), transparent: true },
  { file: "public/icons/maskable-512.png", size: 512, markup: svg(square + inSafeZone) },
  // iOS rounds the corners itself and paints transparency black.
  { file: "src/app/apple-icon.png", size: 180, markup: svg(square + drawing) },
];

const browser = await chromium.launch({ channel: "chrome" });
for (const { file, size, markup, transparent } of ICONS) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${markup}`);
  await page.screenshot({ path: file, omitBackground: Boolean(transparent) });
  await page.close();
  console.log("saved", file);
}
await browser.close();
