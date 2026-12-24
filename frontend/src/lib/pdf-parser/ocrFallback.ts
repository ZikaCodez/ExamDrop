import type { PDFPageProxy } from "pdfjs-dist";

export interface PositionedToken {
  text: string;
  x: number; // left X in page viewport coordinates
  y: number; // top Y in page viewport coordinates (top-down)
  width: number;
  height: number;
}

interface TesseractWordLike {
  text: string;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

export class ExtractionCancelled extends Error {
  constructor() {
    super("Extraction cancelled");
    this.name = "ExtractionCancelled";
  }
}

export function throwIfCancelled(signal?: AbortSignal): void {
  if (signal?.aborted) throw new ExtractionCancelled();
}

/**
 * Cheap ink-density check at low resolution so blank cover / spacer pages
 * never trigger a slow Tesseract OCR pass.
 */
export async function pageHasInk(page: PDFPageProxy): Promise<boolean> {
  const viewport = page.getViewport({ scale: 0.25 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return true;

  const task = page.render({ canvasContext: ctx, viewport, canvas });
  await task.promise;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  let darkPixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < 210 && data[i + 1] < 210 && data[i + 2] < 210) {
      darkPixels++;
    }
  }
  return darkPixels / (canvas.width * canvas.height) > 0.001;
}

/**
 * Lazy-loaded Tesseract.js fallback used only when a PDF page is a scanned image
 * with no embedded selectable text layer.
 */
export async function extractPageTokensWithOcr(
  page: PDFPageProxy,
  pageNumber: number,
  onProgress?: (detail: string, pct: number) => void,
  signal?: AbortSignal,
): Promise<{
  tokens: PositionedToken[];
  pageWidth: number;
  pageHeight: number;
}> {
  throwIfCancelled(signal);
  if (!(await pageHasInk(page))) {
    return {
      tokens: [],
      pageWidth: page.getViewport({ scale: 1 }).width,
      pageHeight: page.getViewport({ scale: 1 }).height,
    };
  }
  throwIfCancelled(signal);

  const scale = 2.2;
  const viewport = page.getViewport({ scale });
  const baseViewport = page.getViewport({ scale: 1 });

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return {
      tokens: [],
      pageWidth: baseViewport.width,
      pageHeight: baseViewport.height,
    };
  }

  await page.render({ canvasContext: ctx, viewport, canvas }).promise;

  onProgress?.(`Running OCR on scanned page ${pageNumber}…`, 35);

  const Tesseract = await import("tesseract.js");
  throwIfCancelled(signal);
  const result = await Tesseract.recognize(canvas, "eng", {
    logger: (info) => {
      if (signal?.aborted) return;
      if (
        info.status === "recognizing text" &&
        typeof info.progress === "number"
      ) {
        const pct = Math.round(35 + info.progress * 50);
        onProgress?.(
          `OCR Page ${pageNumber} (${Math.round(info.progress * 100)}%)…`,
          pct,
        );
      }
    },
  });
  throwIfCancelled(signal);

  const rawData = result.data as unknown as {
    words?: TesseractWordLike[];
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: Array<{ words?: TesseractWordLike[] }>;
      }>;
    }>;
  };

  const words: TesseractWordLike[] = [...(rawData.words ?? [])];
  if (words.length === 0 && rawData.blocks) {
    for (const block of rawData.blocks) {
      for (const p of block.paragraphs ?? []) {
        for (const l of p.lines ?? []) {
          if (l.words) words.push(...l.words);
        }
      }
    }
  }

  const tokens: PositionedToken[] = words
    .filter((w) => w.text && w.text.trim().length > 0)
    .map((w) => ({
      text: w.text.trim(),
      x: w.bbox.x0 / scale,
      y: w.bbox.y0 / scale,
      width: (w.bbox.x1 - w.bbox.x0) / scale,
      height: (w.bbox.y1 - w.bbox.y0) / scale,
    }));

  return {
    tokens,
    pageWidth: baseViewport.width,
    pageHeight: baseViewport.height,
  };
}
