import type { ExamEntry, TermNumber } from "@/types/exam";
import type { SlotTimeInfo } from "./dateResolver";
import { classifyBuilding } from "@/lib/utils";

export interface CellContext {
  term: TermNumber;
  dateIso: string;
  dayLabel: string;
  slotInfo: SlotTimeInfo;
  engineeringRooms: string[];
}

interface RawCourseDraft {
  courseCode: string;
  courseName: string;
  rooms: string[];
  healed: boolean;
}

// Matches university course codes like CCS2401, EBA1203, CS212, IS471, GM111, CAI 3401, UNR1403
const COURSE_CODE_REGEX = /\b([A-Z]{2,3})\s?(\d{3,4})\b/;
// Matches room tokens like 201, 404A, 304B, 249-251"
const ROOM_TOKEN_REGEX = /\b([1-5]\d{2}[A-C]?)\b/g;

/**
 * Auto-repairs common OCR confusions seen on stamped/signed exam PDFs
 * (e.g. 15471 -> IS471, C5366 -> CS366, CA14106 -> CAI4106, 3048 -> 304B).
 */
export function healOcrLine(raw: string): { text: string; healed: boolean } {
  let text = raw
    .replace(/[“”"`*•|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const before = text;

  // Fix course-code OCR typos
  text = text
    .replace(/\b15(\d{3})\b/g, "IS$1")
    .replace(/\bC5(\d{3})\b/g, "CS$1")
    .replace(/\bCA1\s?(\d{3,4})\b/g, "CAI$1")
    .replace(/\bSE39I\b/g, "SE391")
    .replace(/\b3048\b/g, "304B")
    .replace(/\b15\s+Security\b/gi, "IS Security")
    .replace(/\bfor\s+Al\b/g, "for AI")
    .replace(/\bAl\s+enabled\b/g, "AI-Enabled")
    .replace(/\band\s+Al\b/g, "and AI");

  return { text, healed: text !== before };
}

function isLikelyRoomLine(line: string): boolean {
  if (COURSE_CODE_REGEX.test(line)) return false;
  const stripped = line.replace(/[\dA-C\s,\-–—/]/gi, "");
  return stripped.length === 0 && /\d{3}/.test(line);
}

function extractRoomsFromLine(line: string): string[] {
  const matches = line.match(ROOM_TOKEN_REGEX) ?? [];
  return Array.from(new Set(matches.map((m) => m.toUpperCase())));
}

function normalizeTitleForMerge(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(intro|introduction|to|and|of|for|the)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function shouldMergeEquivalent(a: RawCourseDraft, b: RawCourseDraft): boolean {
  if (a.courseCode === b.courseCode) return true;
  const na = normalizeTitleForMerge(a.courseName);
  const nb = normalizeTitleForMerge(b.courseName);
  if (!na || !nb) return false;
  if (na === nb) return true;

  const wordsA = new Set(na.split(" ").filter((w) => w.length > 2));
  const wordsB = new Set(nb.split(" ").filter((w) => w.length > 2));
  if (wordsA.size === 0 || wordsB.size === 0) return false;

  let overlap = 0;
  for (const w of wordsA) {
    if (wordsB.has(w)) overlap++;
  }
  const ratio = overlap / Math.max(wordsA.size, wordsB.size);
  return ratio >= 0.7;
}

function cleanCourseTitle(raw: string): string {
  return raw
    .replace(/^[-–—:\s]+/, "")
    .replace(/[-–—:\s]+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Parses lines belonging to a single (Day, Slot, Term) cell into structured ExamEntry objects.
 */
export function parseCellLines(
  rawLines: string[],
  ctx: CellContext,
): ExamEntry[] {
  const drafts: RawCourseDraft[] = [];
  let current: RawCourseDraft | null = null;

  for (const rawLine of rawLines) {
    const { text, healed } = healOcrLine(rawLine);
    if (!text) continue;

    // Ignore footer/signature artifacts if they bleed into bottom cells
    if (/College of Eng|Exam Duration|AASTMT|Abu Kir/i.test(text)) continue;

    // Split a line if two course codes sit side-by-side (e.g. "CCS2305-Web Programming CS333-Web Programming")
    const codeMatches = Array.from(
      text.matchAll(/\b([A-Z]{2,3})\s?(\d{3,4})\b/g),
    );

    if (codeMatches.length > 0) {
      for (let i = 0; i < codeMatches.length; i++) {
        const m = codeMatches[i];
        const startIdx = m.index ?? 0;
        const endIdx =
          i + 1 < codeMatches.length
            ? (codeMatches[i + 1].index ?? text.length)
            : text.length;
        const segment = text.slice(startIdx, endIdx).trim();

        const courseCode = `${m[1]}${m[2]}`.toUpperCase();
        const afterCode = segment.slice(m[0].length);

        // Separate any trailing room numbers that ended up on the same line
        const roomSuffixMatch = afterCode.match(
          /((?:\s*-?\s*[1-5]\d{2}[A-C]?)+)$/,
        );
        const titlePart = roomSuffixMatch
          ? afterCode.slice(0, roomSuffixMatch.index)
          : afterCode;
        const inlineRooms = roomSuffixMatch
          ? extractRoomsFromLine(roomSuffixMatch[1])
          : [];

        current = {
          courseCode,
          courseName: cleanCourseTitle(titlePart),
          rooms: inlineRooms,
          healed,
        };
        drafts.push(current);
      }
      continue;
    }

    if (!current) continue;

    if (isLikelyRoomLine(text)) {
      const rooms = extractRoomsFromLine(text);
      current.rooms = Array.from(new Set([...current.rooms, ...rooms]));
      if (healed) current.healed = true;
    } else {
      // Continuation line of a wrapped course title (unless it ends with room numbers)
      const trailingRooms = extractRoomsFromLine(text);
      const textWithoutRooms = text
        .replace(ROOM_TOKEN_REGEX, "")
        .replace(/[-–—,\s]+/g, " ")
        .trim();
      if (textWithoutRooms.length > 1) {
        current.courseName = cleanCourseTitle(
          `${current.courseName} ${textWithoutRooms}`,
        );
      }
      if (trailingRooms.length > 0) {
        current.rooms = Array.from(
          new Set([...current.rooms, ...trailingRooms]),
        );
      }
      if (healed) current.healed = true;
    }
  }

  // Merge new-bylaw + old-bylaw equivalent course pairs in the same cell
  const merged: Array<RawCourseDraft & { equivalentCode?: string }> = [];
  for (const draft of drafts) {
    if (!draft.courseName) draft.courseName = draft.courseCode;

    const existing = merged.find((item) => shouldMergeEquivalent(item, draft));
    if (existing) {
      // Prefer the 4-digit new-bylaw code as primary courseCode
      const existingIsNew = /\d{4}$/.test(existing.courseCode);
      const draftIsNew = /\d{4}$/.test(draft.courseCode);

      if (!existingIsNew && draftIsNew) {
        existing.equivalentCode = existing.courseCode;
        existing.courseCode = draft.courseCode;
        if (draft.courseName.length > existing.courseName.length) {
          existing.courseName = draft.courseName;
        }
      } else if (existing.courseCode !== draft.courseCode) {
        existing.equivalentCode = draft.courseCode;
      }

      existing.rooms = Array.from(new Set([...existing.rooms, ...draft.rooms]));
      existing.healed = existing.healed || draft.healed;
    } else {
      merged.push({ ...draft });
    }
  }

  return merged.map((item) => ({
    id: `${ctx.dateIso}_${ctx.slotInfo.startTime24.replace(":", "")}_${item.courseCode}`,
    term: ctx.term,
    courseCode: item.courseCode,
    ...(item.equivalentCode ? { equivalentCode: item.equivalentCode } : {}),
    courseName: item.courseName,
    dateIso: ctx.dateIso,
    dayLabel: ctx.dayLabel,
    ...ctx.slotInfo,
    rooms: item.rooms,
    building: classifyBuilding(item.rooms, ctx.engineeringRooms),
    confidence: item.healed || item.rooms.length === 0 ? "review" : "high",
  }));
}
