import { readTicketCode, type TicketCode } from "./code";

/** Filled by scripts/copy-ocr.mjs. */
const FILES = "/ocr";

export interface CodeReader {
  read(image: HTMLCanvasElement): Promise<TicketCode | null>;
  close(): void;
}

/** Reads on the device itself. The first time it downloads about 4 MB, which the browser keeps. */
export async function createCodeReader(): Promise<CodeReader> {
  const { createWorker, OEM, PSM } = await import("tesseract.js");
  const worker = await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: `${FILES}/worker.min.js`,
    corePath: FILES,
    langPath: FILES,
    workerBlobURL: false,
  });
  await worker.setParameters({
    tessedit_char_whitelist: "0123456789>",
    tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
  });
  return {
    async read(image) {
      const { data } = await worker.recognize(image);
      return readTicketCode(data.text);
    },
    close: () => void worker.terminate(),
  };
}
