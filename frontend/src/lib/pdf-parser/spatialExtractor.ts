import type { TextItem } from "pdfjs-dist/types/src/display/api";
import type { ExamEntry, ParsedSchedule, TermNumber } from "@/types/exam";
import { getPdfJs } from "./worker";
import {
  ExtractionCancelled,
  extractPageTokensWithOcr,
  throwIfCancelled,
  type PositionedToken,
} from "./ocrFallback";
import {
  extractScheduleMetadata,
  normalizeSlotTime,
  resolveExamDate,
  type ScheduleMetadata,
} from "./dateResolver";
import { parseCellLines } from "./normalizer";
import { sortExamsChronologically } from "@/lib/conflictEngine";

interface ColumnBand {
  term: TermNumber;
  minX: number;
  maxX: number;
}

interface DayAnchor {
  dayName: string;
  dayNum: number;
  monthNum: number;
  y: number;
}

interface SlotBand {
  rawSlot: string;
  minY: number;
  maxY: number;
}

function isTextItem(item: unknown): item is TextItem {
  return (
    typeof item === "object" &&
    item !== null &&
    "str" in item &&
    "transform" in item
  );
}

/**
 * Groups positioned tokens into visual lines based on vertical proximity,
 * then sorts left-to-right within each line.
 */
function tokensToLines(tokens: PositionedToken[], yTolerance = 4.5): string[] {
  if (tokens.length === 0) return [];
  const sorted = [...tokens].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: PositionedToken[][] = [];

  for (const tok of sorted) {
    const lastRow = rows[rows.length - 1];
    if (lastRow && Math.abs(lastRow[0].y - tok.y) <= yTolerance) {
      lastRow.push(tok);
    } else {
      rows.push([tok]);
    }
  }

  return rows.map((row) =>
    row
      .sort((a, b) => a.x - b.x)
      .map((t) => t.text)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Calibrates the 8 Term column boundaries using "Term 1".."Term 8" header tokens.
 * Interpolates missing columns cleanly if OCR misses a header.
 */
function detectTermColumns(
  tokens: PositionedToken[],
  pageWidth: number,
  pageHeight: number,
): { columns: ColumnBand[]; headerBottomY: number; leftMarginX: number } {
  const headerTokens = tokens.filter((t) => t.y < pageHeight * 0.22);
  const foundCenters = new Map<TermNumber, { x: number; y: number }>();

  const sortedHeader = [...headerTokens].sort((a, b) => a.y - b.y || a.x - b.x);

  for (let i = 0; i < sortedHeader.length; i++) {
    const tok = sortedHeader[i];
    const directMatch = tok.text.match(/^Term\s*([1-8])$/i);
    if (directMatch) {
      const term = Number(directMatch[1]) as TermNumber;
      foundCenters.set(term, {
        x: tok.x + tok.width / 2,
        y: tok.y + tok.height,
      });
      continue;
    }

    // Handle split tokens: "Term" followed horizontally by "1".."8"
    if (/^Term$/i.test(tok.text)) {
      const neighbor = sortedHeader.find(
        (other, j) =>
          j !== i &&
          Math.abs(other.y - tok.y) < 10 &&
          other.x >= tok.x &&
          other.x - (tok.x + tok.width) < 25 &&
          /^[1-8]$/.test(other.text),
      );
      if (neighbor) {
        const term = Number(neighbor.text) as TermNumber;
        const centerX = (tok.x + neighbor.x + neighbor.width) / 2;
        foundCenters.set(term, {
          x: centerX,
          y: Math.max(tok.y + tok.height, neighbor.y + neighbor.height),
        });
      }
    }
  }

  const detectedTerms = Array.from(foundCenters.keys()).sort((a, b) => a - b);
  let headerBottomY = pageHeight * 0.12;
  if (detectedTerms.length > 0) {
    headerBottomY =
      Math.max(...Array.from(foundCenters.values()).map((v) => v.y)) + 4;
  }

  // Fallback or interpolate missing term centers evenly across table width
  const centers: number[] = [];
  if (detectedTerms.length >= 2) {
    const firstTerm = detectedTerms[0];
    const lastTerm = detectedTerms[detectedTerms.length - 1];
    const firstX = foundCenters.get(firstTerm)!.x;
    const lastX = foundCenters.get(lastTerm)!.x;
    const avgColWidth = (lastX - firstX) / Math.max(1, lastTerm - firstTerm);

    for (let t = 1; t <= 8; t++) {
      const exact = foundCenters.get(t as TermNumber);
      centers.push(exact ? exact.x : firstX + (t - firstTerm) * avgColWidth);
    }
  } else {
    // Generic fallback proportions for landscape 10-column schedule (Day + Time + 8 Terms)
    const tableStart = pageWidth * 0.11;
    const colW = (pageWidth * 0.87) / 8;
    for (let t = 0; t < 8; t++) {
      centers.push(tableStart + colW * (t + 0.5));
    }
  }

  const colGap = centers.length > 1 ? centers[1] - centers[0] : pageWidth * 0.1;
  const leftMarginX = Math.max(0, centers[0] - colGap * 0.5);

  const columns: ColumnBand[] = [];
  for (let i = 0; i < 8; i++) {
    const minX = i === 0 ? leftMarginX : (centers[i - 1] + centers[i]) / 2;
    const maxX = i === 7 ? pageWidth : (centers[i] + centers[i + 1]) / 2;
    columns.push({ term: (i + 1) as TermNumber, minX, maxX });
  }

  return { columns, headerBottomY, leftMarginX };
}

/**
 * Locates Day rows ("Sat 2/1", "Mon" + "4/1") in the leftmost Day column.
 */
function detectDayAnchors(
  leftTokens: PositionedToken[],
  headerBottomY: number,
): DayAnchor[] {
  const bodyTokens = leftTokens.filter((t) => t.y >= headerBottomY - 6);
  const dateTokens = bodyTokens.filter((t) =>
    /\b\d{1,2}\/\d{1,2}\b/.test(t.text),
  );
  const weekdayTokens = bodyTokens.filter((t) =>
    /\b(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\b/i.test(t.text),
  );

  const anchors: DayAnchor[] = [];

  for (const dt of dateTokens) {
    const match = dt.text.match(/(\d{1,2})\/(\d{1,2})/);
    if (!match) continue;
    const dayNum = parseInt(match[1], 10);
    const monthNum = parseInt(match[2], 10);
    if (dayNum < 1 || dayNum > 31 || monthNum < 1 || monthNum > 12) continue;

    // Check if weekday is in the same token or nearby above/left
    const inlineDay = dt.text.match(/\b(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\b/i);
    let dayName = inlineDay?.[1] ?? "";

    if (!dayName) {
      const closestWeekday = weekdayTokens
        .filter((w) => Math.abs(w.y - dt.y) < 32)
        .sort((a, b) => Math.abs(a.y - dt.y) - Math.abs(b.y - dt.y))[0];
      if (closestWeekday) {
        dayName =
          closestWeekday.text.match(
            /\b(Sat|Sun|Mon|Tue|Wed|Thu|Fri)\b/i,
          )?.[1] ?? "";
      }
    }

    anchors.push({ dayName, dayNum, monthNum, y: dt.y });
  }

  // Sort top-to-bottom and deduplicate near-identical Y hits
  anchors.sort((a, b) => a.y - b.y);
  const deduped: DayAnchor[] = [];
  for (const a of anchors) {
    const prev = deduped[deduped.length - 1];
    if (prev && prev.dayNum === a.dayNum && prev.monthNum === a.monthNum)
      continue;
    deduped.push(a);
  }
  return deduped;
}

/**
 * Extracts time slot Y-bands (09:00, 11:30, 02:00) within a single day band.
 */
function detectSlotBands(
  leftTokens: PositionedToken[],
  dayMinY: number,
  dayMaxY: number,
): SlotBand[] {
  const slotTokens = leftTokens
    .filter(
      (t) =>
        t.y >= dayMinY - 8 &&
        t.y <= dayMaxY + 4 &&
        /\b(0?9:00|0?9:0|11:30|11:3|0?2:00|14:00)\b/.test(t.text),
    )
    .sort((a, b) => a.y - b.y);

  // Deduplicate slots with same normalized start time inside the same day
  const uniqueSlots: Array<{ rawSlot: string; y: number }> = [];
  for (const tok of slotTokens) {
    const m = tok.text.match(/\b(0?9:00|0?9:0|11:30|11:3|0?2:00|14:00)\b/);
    if (!m) continue;
    const normalized = normalizeSlotTime(m[1]).startTime24;
    if (
      !uniqueSlots.some(
        (u) => normalizeSlotTime(u.rawSlot).startTime24 === normalized,
      )
    ) {
      uniqueSlots.push({ rawSlot: m[1], y: tok.y });
    }
  }

  if (uniqueSlots.length === 0) {
    // Fallback: divide the day band evenly into 3 standard slots
    const step = (dayMaxY - dayMinY) / 3;
    return [
      { rawSlot: "09:00", minY: dayMinY, maxY: dayMinY + step },
      { rawSlot: "11:30", minY: dayMinY + step, maxY: dayMinY + step * 2 },
      { rawSlot: "02:00", minY: dayMinY + step * 2, maxY: dayMaxY },
    ];
  }

  const bands: SlotBand[] = [];
  for (let i = 0; i < uniqueSlots.length; i++) {
    const curr = uniqueSlots[i];
    const minY = i === 0 ? dayMinY : (uniqueSlots[i - 1].y + curr.y) / 2;
    const maxY =
      i === uniqueSlots.length - 1
        ? dayMaxY
        : (curr.y + uniqueSlots[i + 1].y) / 2;
    bands.push({ rawSlot: curr.rawSlot, minY, maxY });
  }

  return bands;
}

function extractPageExams(
  tokens: PositionedToken[],
  pageWidth: number,
  pageHeight: number,
  meta: ScheduleMetadata,
): ExamEntry[] {
  const { columns, headerBottomY, leftMarginX } = detectTermColumns(
    tokens,
    pageWidth,
    pageHeight,
  );

  // Footer cutoff (ignore bottom engineering footnote / signature line)
  const footerToken = tokens.find(
    (t) => t.y > pageHeight * 0.85 && /College of Eng|الدعس/i.test(t.text),
  );
  const bodyBottomY = footerToken ? footerToken.y - 4 : pageHeight * 0.96;

  // Leftmost Day + Time tokens sit to the left of Term 1
  const leftTokens = tokens.filter(
    (t) =>
      t.x < leftMarginX + 12 && t.y >= headerBottomY - 6 && t.y < bodyBottomY,
  );
  const dayAnchors = detectDayAnchors(leftTokens, headerBottomY);
  if (dayAnchors.length === 0) return [];

  const exams: ExamEntry[] = [];

  for (let dIdx = 0; dIdx < dayAnchors.length; dIdx++) {
    const anchor = dayAnchors[dIdx];
    const dayMinY =
      dIdx === 0 ? headerBottomY : (dayAnchors[dIdx - 1].y + anchor.y) / 2;
    const dayMaxY =
      dIdx === dayAnchors.length - 1
        ? bodyBottomY
        : (anchor.y + dayAnchors[dIdx + 1].y) / 2;

    const { dateIso, dayLabel } = resolveExamDate(
      anchor.dayName,
      anchor.dayNum,
      anchor.monthNum,
      meta.semesterYear,
      meta.semesterSeason,
    );

    const slotBands = detectSlotBands(leftTokens, dayMinY, dayMaxY);

    for (const slot of slotBands) {
      const slotInfo = normalizeSlotTime(slot.rawSlot, meta.durationMinutes);

      for (const col of columns) {
        const cellTokens = tokens.filter((t) => {
          const cx = t.x + t.width / 2;
          const cy = t.y + t.height / 2;
          return (
            cx >= col.minX &&
            cx < col.maxX &&
            cy >= slot.minY &&
            cy < slot.maxY &&
            cy < bodyBottomY
          );
        });

        if (cellTokens.length === 0) continue;

        const lines = tokensToLines(cellTokens);
        const parsed = parseCellLines(lines, {
          term: col.term,
          dateIso,
          dayLabel,
          slotInfo,
          engineeringRooms: meta.engineeringRooms,
        });

        exams.push(...parsed);
      }
    }
  }

  return exams;
}

/**
 * Main client-side PDF timetable extractor.
 * Reads text-layer coordinates via pdfjs-dist and falls back to Tesseract.js OCR
 * automatically if a page has no embedded text layer.
 */
export async function parseSchedulePdf(
  file: File,
  onProgress?: (detail: string, pct: number) => void,
  signal?: AbortSignal,
): Promise<ParsedSchedule> {
  throwIfCancelled(signal);
  const pdfjs = getPdfJs();
  const buffer = await file.arrayBuffer();
  throwIfCancelled(signal);

  onProgress?.("Loading PDF document…", 15);
  const pdfDoc = await pdfjs.getDocument({ data: buffer }).promise;
  throwIfCancelled(signal);

  const pagesData: Array<{
    tokens: PositionedToken[];
    pageWidth: number;
    pageHeight: number;
  }> = [];

  try {
    for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
      throwIfCancelled(signal);
      const basePct = 15 + Math.round(((pageNum - 1) / pdfDoc.numPages) * 65);
      onProgress?.(`Analyzing page ${pageNum} of ${pdfDoc.numPages}…`, basePct);

      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const textContent = await page.getTextContent();

      const textTokens: PositionedToken[] = [];
      for (const item of textContent.items) {
        if (!isTextItem(item)) continue;
        const str = item.str.trim();
        if (!str) continue;

        // Convert PDF bottom-left origin to top-down viewport coordinates
        const tx = pdfjs.Util.transform(viewport.transform, item.transform);
        const fontHeight =
          Math.hypot(tx[2], tx[3]) || Math.abs(item.height) || 10;
        const x = tx[4];
        const y = tx[5] - fontHeight;

        textTokens.push({
          text: str,
          x,
          y,
          width: item.width || str.length * (fontHeight * 0.5),
          height: fontHeight,
        });
      }

      if (textTokens.length >= 20) {
        pagesData.push({
          tokens: textTokens,
          pageWidth: viewport.width,
          pageHeight: viewport.height,
        });
      } else {
        const ocrResult = await extractPageTokensWithOcr(
          page,
          pageNum,
          onProgress,
          signal,
        );
        pagesData.push(ocrResult);
      }
      page.cleanup();
    }
  } catch (err) {
    if (err instanceof ExtractionCancelled) {
      await pdfDoc.cleanup();
    }
    throw err;
  }

  onProgress?.("Structuring subjects, rooms & dates…", 88);

  const combinedText = pagesData
    .flatMap((p) => p.tokens.map((t) => t.text))
    .join(" ");
  const meta = extractScheduleMetadata(combinedText, file.name);

  const allExams: ExamEntry[] = [];
  for (const pageData of pagesData) {
    allExams.push(
      ...extractPageExams(
        pageData.tokens,
        pageData.pageWidth,
        pageData.pageHeight,
        meta,
      ),
    );
  }

  // Deduplicate by ID (merging rooms if a course appears twice across page splits)
  const byId = new Map<string, ExamEntry>();
  for (const exam of allExams) {
    const existing = byId.get(exam.id);
    if (existing) {
      existing.rooms = Array.from(new Set([...existing.rooms, ...exam.rooms]));
    } else {
      byId.set(exam.id, exam);
    }
  }

  onProgress?.("Finalizing timetable…", 98);

  return {
    title: meta.title,
    semester: meta.semester,
    durationMinutes: meta.durationMinutes,
    timezone: "Africa/Cairo",
    engineeringRooms: meta.engineeringRooms,
    exams: sortExamsChronologically(Array.from(byId.values())),
    parsedAt: new Date().toISOString(),
  };
}
