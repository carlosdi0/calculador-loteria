import { describe, expect, it } from "vitest";

import { toBlackAndWhite } from "./threshold";

/** One row of paper that gets darker from left to right, with ink every tenth pixel. */
function shadedRow(width: number): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * 4).fill(255);
  for (let x = 0; x < width; x++) {
    const paper = 240 - (x / width) * 160;
    pixels.fill(x % 10 === 5 ? paper * 0.4 : paper, x * 4, x * 4 + 3);
  }
  return pixels;
}

describe("toBlackAndWhite", () => {
  it("finds the ink under a shadow darker than the ink in the light", () => {
    const width = 400;
    const pixels = shadedRow(width);
    toBlackAndWhite(pixels, width, 1);
    for (let x = 0; x < width; x++) expect(pixels[x * 4]).toBe(x % 10 === 5 ? 0 : 255);
  });

  it("leaves blank paper white", () => {
    const pixels = new Uint8ClampedArray(20 * 20 * 4).fill(130);
    toBlackAndWhite(pixels, 20, 20);
    expect(new Set(pixels)).toEqual(new Set([255]));
  });
});
