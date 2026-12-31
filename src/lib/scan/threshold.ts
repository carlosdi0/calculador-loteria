/** Half the side of the square each pixel is compared with, as a part of the longest side. */
const REACH = 1 / 45;
/** A pixel is ink when it is this much darker than what surrounds it. */
const DARKER = 0.85;

/**
 * Turns RGBA pixels into pure black and white in place, comparing each one with
 * its surroundings, so a shadow over half of the paper makes no difference.
 */
export function toBlackAndWhite(pixels: Uint8ClampedArray, width: number, height: number): void {
  const reach = Math.max(1, Math.round(Math.max(width, height) * REACH));
  const grey = new Uint8Array(width * height);
  // Sum of everything above and to the left: any square is then four lookups.
  const stride = width + 1;
  const sums = new Float64Array(stride * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      grey[i] = 0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2];
      row += grey[i];
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1] + row;
    }
  }
  for (let y = 0; y < height; y++) {
    const top = Math.max(0, y - reach) * stride;
    const bottom = Math.min(height, y + reach + 1) * stride;
    const rows = (bottom - top) / stride;
    for (let x = 0; x < width; x++) {
      const left = Math.max(0, x - reach);
      const right = Math.min(width, x + reach + 1);
      const sum = sums[bottom + right] - sums[top + right] - sums[bottom + left] + sums[top + left];
      const i = y * width + x;
      const value = grey[i] < (sum / (rows * (right - left))) * DARKER ? 0 : 255;
      pixels.fill(value, i * 4, i * 4 + 3);
      pixels[i * 4 + 3] = 255;
    }
  }
}
