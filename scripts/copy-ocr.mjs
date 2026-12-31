// Puts the files of the text reader in public/ocr, so the scanner loads them
// from our own domain and no photo or request goes to anyone else.
// Runs by itself before `npm run dev` and `npm run build`.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const OUT = "public/ocr";
const CORE = "node_modules/tesseract.js-core";
const files = [
  ["node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  // The browser picks one of the three, depending on what it supports.
  ...["lstm", "simd-lstm", "relaxedsimd-lstm"].map((kind) => [
    `${CORE}/tesseract-core-${kind}.wasm.js`,
    `tesseract-core-${kind}.wasm.js`,
  ]),
  ["node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz", "eng.traineddata.gz"],
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const [from, to] of files) cpSync(from, `${OUT}/${to}`);
