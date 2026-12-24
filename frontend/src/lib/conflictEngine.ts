import { differenceInCalendarDays, parseISO } from "date-fns";
import type { ExamEntry } from "@/types/exam";
import type { ConflictWarning, StudyGap } from "@/types/export";

export function sortExamsChronologically(exams: ExamEntry[]): ExamEntry[] {
  return [...exams].sort((a, b) => {
    const dateCompare = a.dateIso.localeCompare(b.dateIso);
    if (dateCompare !== 0) return dateCompare;
    const timeCompare = a.startTime24.localeCompare(b.startTime24);
    if (timeCompare !== 0) return timeCompare;
    return a.courseCode.localeCompare(b.courseCode);
  });
}

function toMinutes(time24: string): number {
  const [h, m] = time24.split(":").map(Number);
  return h * 60 + m;
}

function formatMinutes(mins: number): string {
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return `${rem}m`;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

function buildingName(exam: ExamEntry): string {
  return exam.building === "Engineering"
    ? "Engineering Building"
    : exam.building === "Mixed"
      ? "CCIT + Engineering"
      : "CCIT";
}

function crossesBuildings(a: ExamEntry, b: ExamEntry): boolean {
  return a.building !== "CCIT" || b.building !== "CCIT"
    ? a.building !== b.building
    : false;
}

export function detectConflicts(exams: ExamEntry[]): ConflictWarning[] {
  const warnings: ConflictWarning[] = [];
  const ordered = sortExamsChronologically(exams);
  const byDate = new Map<string, ExamEntry[]>();

  for (const exam of ordered) {
    const dayList = byDate.get(exam.dateIso) ?? [];
    dayList.push(exam);
    byDate.set(exam.dateIso, dayList);
  }

  // 1. Overlapping time ranges (including partial overlaps, not just identical slots)
  // 2. Tight same-day turnarounds, with extra travel buffer between buildings
  for (const [dateIso, list] of byDate.entries()) {
    for (let i = 0; i < list.length - 1; i++) {
      const prev = list[i];
      const next = list[i + 1];
      const breakMins =
        toMinutes(next.startTime24) - toMinutes(prev.endTime24);

      if (breakMins < 0) {
        warnings.push({
          type: "hard-clash",
          dateIso,
          slot: prev.startTime24,
          examIds: [prev.id, next.id],
          message: `Time Clash on ${prev.dayLabel}: ${prev.courseCode} and ${next.courseCode} overlap by ${formatMinutes(-breakMins)}.`,
        });
      } else {
        const crossBuilding = crossesBuildings(prev, next);
        const minimumBreak = crossBuilding ? 90 : 60;
        if (breakMins < minimumBreak) {
          const travelNote = crossBuilding
            ? ` across ${buildingName(prev)} → ${buildingName(next)}`
            : "";
          warnings.push({
            type: "tight-turnaround",
            dateIso,
            examIds: [prev.id, next.id],
            message: `Tight turnaround on ${prev.dayLabel}: only ${formatMinutes(breakMins)} between ${prev.courseCode} and ${next.courseCode}${travelNote}.`,
          });
        }
      }
    }

    // 3. Heavy day: 2+ exams on the same day in different slots
    const uniqueSlots = new Set(list.map((e) => e.startTime24));
    if (uniqueSlots.size > 1) {
      const codes = list.map((e) => e.courseCode).join(", ");
      warnings.push({
        type: "same-day-double",
        dateIso,
        examIds: list.map((e) => e.id),
        message: `Heavy Day on ${list[0].dayLabel}: ${list.length} exams scheduled (${codes}).`,
      });
    }
  }

  return warnings;
}

export function computeStudyGap(prev: ExamEntry, next: ExamEntry): StudyGap {
  const daysDiff = differenceInCalendarDays(
    parseISO(next.dateIso),
    parseISO(prev.dateIso),
  );

  if (daysDiff <= 0) {
    const breakMins = toMinutes(next.startTime24) - toMinutes(prev.endTime24);
    if (breakMins < 0) {
      return { days: 0, label: "Direct time clash!", tone: "danger" };
    }
    const crossBuilding = crossesBuildings(prev, next);
    const travelTag = crossBuilding ? " · change building" : "";
    if (breakMins < 60 || (crossBuilding && breakMins < 90)) {
      return {
        days: 0,
        label: `Same day · ${formatMinutes(breakMins)} break${travelTag}`,
        tone: "danger",
      };
    }
    return {
      days: 0,
      label: `Same day · ${formatMinutes(breakMins)} break`,
      tone: "warn",
    };
  }

  if (daysDiff === 1) {
    return { days: 1, label: "Next day (back-to-back)", tone: "warn" };
  }

  const freeDays = daysDiff - 1;
  return {
    days: freeDays,
    label: `${freeDays} full ${freeDays === 1 ? "day" : "days"} to study`,
    tone: "good",
  };
}

export interface ScheduleSummary {
  examCount: number;
  dayCount: number;
  busiestDay: { dayLabel: string; count: number } | null;
  tightestGap: string | null;
}

export function summarizeSchedule(exams: ExamEntry[]): ScheduleSummary {
  const ordered = sortExamsChronologically(exams);
  const byDate = new Map<string, ExamEntry[]>();
  for (const exam of ordered) {
    const list = byDate.get(exam.dateIso) ?? [];
    list.push(exam);
    byDate.set(exam.dateIso, list);
  }

  let busiestDay: { dayLabel: string; count: number } | null = null;
  for (const list of byDate.values()) {
    if (!busiestDay || list.length > busiestDay.count) {
      busiestDay = { dayLabel: list[0].dayLabel, count: list.length };
    }
  }

  let tightestGap: string | null = null;
  let tightestMins = Number.POSITIVE_INFINITY;
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1];
    const next = ordered[i];
    if (prev.dateIso !== next.dateIso) continue;
    const mins = toMinutes(next.startTime24) - toMinutes(prev.endTime24);
    if (mins < tightestMins) {
      tightestMins = mins;
      tightestGap =
        mins < 0
          ? `${formatMinutes(-mins)} overlap`
          : `${formatMinutes(mins)} break`;
    }
  }

  return {
    examCount: ordered.length,
    dayCount: byDate.size,
    busiestDay,
    tightestGap,
  };
}
