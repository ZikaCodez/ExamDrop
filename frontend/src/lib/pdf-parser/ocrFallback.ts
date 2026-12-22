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

/**
 * Lazy-loaded Tesseract.js fallback used only when a PDF page is a scanned image
 * with no embedded selectable text layer.
 */
export async function extractPageTokensWithOcr(
  page: PDFPageProxy,
  pageNumber: number,
  onProgress?: (detail: string, pct: number) => void,
): Promise<{
  tokens: PositionedToken[];
  pageWidth: number;
  pageHeight: number;
}> {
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
  const result = await Tesseract.recognize(canvas, "eng", {
    logger: (info) => {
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

  const rawData = result.data as unknown as {
    words?: TesseractWordLike[];
    blocks?: Array<{
      paragraphs?: Array<{
        lines?: Array<{ words?: TesseractWordLike[] }>;
      }>;
    }>;
  };

  let words: TesseractWordLike[] = rawData.words ?? [];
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
