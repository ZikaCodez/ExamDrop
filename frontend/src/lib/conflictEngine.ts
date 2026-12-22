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

export function detectConflicts(exams: ExamEntry[]): ConflictWarning[] {
  const warnings: ConflictWarning[] = [];
  const bySlot = new Map<string, ExamEntry[]>();
  const byDate = new Map<string, ExamEntry[]>();

  for (const exam of exams) {
    const slotKey = `${exam.dateIso}_${exam.startTime24}`;
    const slotList = bySlot.get(slotKey) ?? [];
    slotList.push(exam);
    bySlot.set(slotKey, slotList);

    const dayList = byDate.get(exam.dateIso) ?? [];
    dayList.push(exam);
    byDate.set(exam.dateIso, dayList);
  }

  // 1. Hard clashes: 2+ exams at the exact same date & time slot
  for (const [, list] of bySlot.entries()) {
    if (list.length > 1) {
      const codes = list.map((e) => e.courseCode).join(" & ");
      warnings.push({
        type: "hard-clash",
        dateIso: list[0].dateIso,
        slot: list[0].startTime24,
        examIds: list.map((e) => e.id),
        message: `Time Clash on ${list[0].dayLabel} (${list[0].timeLabel12h}): ${codes} overlap.`,
      });
    }
  }

  // 2. Heavy day warnings: 2+ exams on the same day in different time slots
  for (const [dateIso, list] of byDate.entries()) {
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

function toMinutes(time24: string): number {
  const [h, m] = time24.split(":").map(Number);
  return h * 60 + m;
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
    if (breakMins < 60) {
      return {
        days: 0,
        label: `Same day · ${breakMins} min break`,
        tone: "danger",
      };
    }
    const hrs = Math.floor(breakMins / 60);
    const rem = breakMins % 60;
    const breakStr = rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
    return { days: 0, label: `Same day · ${breakStr} break`, tone: "warn" };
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
