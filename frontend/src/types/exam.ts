export type TermNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type BuildingType = "CCIT" | "Engineering" | "Mixed";

export interface ExamEntry {
  id: string;
  term: TermNumber;
  courseCode: string;
  equivalentCode?: string;
  courseName: string;
  dateIso: string; // YYYY-MM-DD
  dayLabel: string; // e.g. "Sat 2/1"
  startTime24: string; // "09:00" | "11:30" | "14:00"
  endTime24: string; // "11:00" | "13:30" | "16:00"
  timeLabel12h: string; // "9:00 AM – 11:00 AM"
  rooms: string[];
  building: BuildingType;
  confidence: "high" | "review";
  userNote?: string;
}

export interface ParsedSchedule {
  title: string;
  semester: string;
  durationMinutes: number;
  timezone: string;
  engineeringRooms: string[];
  exams: ExamEntry[];
  parsedAt: string;
}
