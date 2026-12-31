import { isSameCode, type TicketCode } from "./code";
import type { CodeReader } from "./reader";
import { toBlackAndWhite } from "./threshold";

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Taken in turns, so that two readings that match do not share the same flaw.
 * `side` is the room left on each side, as a part of the width.
 */
const STRIPS = [
  { width: 1200, side: 0 },
  { width: 1500, side: 0.04 },
];
/** The line sits close to the bottom edge. With room for a frame that is not quite right. */
const STRIP_TOP = 0.7;
const STRIP_BOTTOM = 1.06;

const PHOTO_SIZES = [1600, 2400, 2000];
const TURNS = [0, 90, 270, 180];

function newCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas");
  return [canvas, context];
}

/** Evens out shadows and the grey background of the décimo, or half of the readings fail. */
function clean(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D): HTMLCanvasElement {
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  toBlackAndWhite(image.data, canvas.width, canvas.height);
  context.putImageData(image, 0, 0);
  return canvas;
}

/** The part of the video behind `frame`, when the video fills its box and is cut to fit. */
function areaBehind(video: HTMLVideoElement, frame: Element): Area {
  const box = video.getBoundingClientRect();
  const target = frame.getBoundingClientRect();
  const scale = Math.max(box.width / video.videoWidth, box.height / video.videoHeight);
  return {
    x: (target.left - box.left - box.width / 2) / scale + video.videoWidth / 2,
    y: (target.top - box.top - box.height / 2) / scale + video.videoHeight / 2,
    width: target.width / scale,
    height: target.height / scale,
  };
}

/** The bottom strip of the décimo inside `frame`. */
export function grabStrip(video: HTMLVideoElement, frame: Element, attempt: number): HTMLCanvasElement {
  const area = areaBehind(video, frame);
  const strip = STRIPS[attempt % STRIPS.length];
  const x = area.x - area.width * strip.side;
  const width = area.width * (1 + 2 * strip.side);
  const height = area.height * (STRIP_BOTTOM - STRIP_TOP);
  const [canvas, context] = newCanvas(strip.width, (strip.width * height) / width);
  context.drawImage(video, x, area.y + area.height * STRIP_TOP, width, height, 0, 0, canvas.width, canvas.height);
  return clean(canvas, context);
}

function drawTurned(image: ImageBitmap, size: number, degrees: number): HTMLCanvasElement {
  const scale = size / Math.max(image.width, image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const onItsSide = degrees % 180 !== 0;
  const [canvas, context] = newCanvas(onItsSide ? height : width, onItsSide ? width : height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(image, -width / 2, -height / 2, width, height);
  return clean(canvas, context);
}

/** Looks for the code in a photo taken any way up. Two sizes must read the same. */
export async function readPhoto(file: Blob, reader: CodeReader): Promise<TicketCode | null> {
  const image = await createImageBitmap(file);
  try {
    for (const size of PHOTO_SIZES) {
      for (const degrees of TURNS) {
        const code = await reader.read(drawTurned(image, size, degrees));
        if (!code) continue;
        for (const other of PHOTO_SIZES.filter((value) => value !== size)) {
          if (isSameCode(code, await reader.read(drawTurned(image, other, degrees)))) return code;
        }
      }
    }
    return null;
  } finally {
    image.close();
  }
}
