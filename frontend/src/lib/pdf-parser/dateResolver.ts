export interface SlotTimeInfo {
  startTime24: string;
  endTime24: string;
  timeLabel12h: string;
}

export interface ScheduleMetadata {
  title: string;
  semester: string;
  semesterYear: number;
  semesterSeason: "fall" | "spring" | "summer";
  durationMinutes: number;
  engineeringRooms: string[];
}

function format12Hour(hours24: number, minutes: number): string {
  const period = hours24 >= 12 ? "PM" : "AM";
  const h12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${h12}:${String(minutes).padStart(2, "0")} ${period}`;
}

/**
 * Converts university exam slot times ("09:00", "11:30", "02:00", OCR "09:0")
 * into 24h start/end strings and clean 12-hour labels.
 */
export function normalizeSlotTime(
  rawSlot: string,
  durationMinutes = 120,
): SlotTimeInfo {
  const cleaned = rawSlot.replace(/\s+/g, "").replace(/^0?9:0$/, "09:00");
  const match = cleaned.match(/(\d{1,2}):(\d{1,2})/);

  let startH = match ? parseInt(match[1], 10) : 9;
  let startM = match ? parseInt(match[2], 10) : 0;

  // Handle single-digit OCR minute truncation like "09:0" or "11:3"
  if (match && match[2].length === 1) {
    startM = startM * 10;
  }

  // Exam slots between 1:00 and 6:59 are afternoon PM slots (e.g. 02:00 -> 14:00)
  if (startH >= 1 && startH <= 6) {
    startH += 12;
  }

  const totalEnd = startH * 60 + startM + durationMinutes;
  const endH = Math.floor(totalEnd / 60) % 24;
  const endM = totalEnd % 60;

  const startTime24 = `${String(startH).padStart(2, "0")}:${String(startM).padStart(2, "0")}`;
  const endTime24 = `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
  const timeLabel12h = `${format12Hour(startH, startM)} – ${format12Hour(endH, endM)}`;

  return { startTime24, endTime24, timeLabel12h };
}

/**
 * Resolves "Sat 2/1" + "Fall 2026" -> "2027-01-02"
 * Fall exams held in Jan/Feb occur in semesterYear + 1.
 */
export function resolveExamDate(
  dayName: string,
  dayNum: number,
  monthNum: number,
  semesterYear: number,
  semesterSeason: "fall" | "spring" | "summer",
): { dateIso: string; dayLabel: string } {
  const year =
    semesterSeason === "fall" && monthNum <= 3
      ? semesterYear + 1
      : semesterYear;

  const dateIso = `${year}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
  const prettyDay = dayName
    ? dayName.charAt(0).toUpperCase() + dayName.slice(1, 3).toLowerCase()
    : new Date(`${dateIso}T12:00:00`).toLocaleDateString("en-US", {
        weekday: "short",
      });

  return {
    dateIso,
    dayLabel: `${prettyDay} ${dayNum}/${monthNum}`,
  };
}

/**
 * Extracts title, semester, exam duration, and Engineering Building rooms
 * from the combined PDF text.
 */
export function extractScheduleMetadata(
  fullText: string,
  fallbackFileName: string,
): ScheduleMetadata {
  const seasonMatch = fullText.match(/\b(Fall|Spring|Summer)\s+(20\d{2})\b/i);
  const semesterSeason = (seasonMatch?.[1]?.toLowerCase() ?? "fall") as
    | "fall"
    | "spring"
    | "summer";
  const semesterYear = seasonMatch
    ? parseInt(seasonMatch[2], 10)
    : new Date().getFullYear();
  const semester = seasonMatch
    ? `${seasonMatch[1].charAt(0).toUpperCase()}${seasonMatch[1].slice(1).toLowerCase()} ${semesterYear}`
    : `Fall ${semesterYear}`;

  const durationMatch = fullText.match(
    /Duration\s*\[?\s*(\d+(?:\.\d+)?)\s*Hours?/i,
  );
  const durationMinutes = durationMatch
    ? Math.round(parseFloat(durationMatch[1]) * 60)
    : 120;

  // Detect Engineering rooms footnote e.g. "Rooms [249, 251, 337, 439] are in College of Engineering"
  const engRoomsMatch = fullText.match(
    /\[([\d,\sA-Za-z]+)\]\s*are\s+in\s+College\s+of\s+Eng/i,
  );
  const engineeringRooms = engRoomsMatch
    ? engRoomsMatch[1]
        .split(/[\s,]+/)
        .map((r) => r.trim().toUpperCase())
        .filter(Boolean)
    : ["249", "251", "337", "439"];

  const isAastmt = /AASTMT|Computing\s*&\s*Information|Abu\s*Kir/i.test(
    fullText,
  );
  const title = isAastmt
    ? `AASTMT CCIT Abu Qir — ${semester} Final Exams`
    : fallbackFileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ");

  return {
    title,
    semester,
    semesterYear,
    semesterSeason,
    durationMinutes,
    engineeringRooms,
  };
}
