import type { ExamEntry } from "@/types/exam";

function toGoogleStamp(dateIso: string, time24: string): string {
  return `${dateIso.replace(/-/g, "")}T${time24.replace(":", "")}00`;
}

/**
 * Builds a 1-tap Google Calendar event creation URL (great for Android & Web users).
 */
export function buildGoogleCalendarUrl(exam: ExamEntry): string {
  const start = toGoogleStamp(exam.dateIso, exam.startTime24);
  const end = toGoogleStamp(exam.dateIso, exam.endTime24);

  const buildingLabel =
    exam.building === "Engineering"
      ? "College of Engineering Building"
      : exam.building === "Mixed"
        ? "CCIT & College of Engineering Building"
        : "CCIT Building";

  const rooms = exam.rooms.length > 0 ? exam.rooms.join(", ") : "TBA";
  const location = `Rooms: ${rooms} (${buildingLabel})`;

  const details = [
    `Course: ${exam.courseCode}${exam.equivalentCode ? ` / ${exam.equivalentCode}` : ""} — ${exam.courseName}`,
    `Term: Term ${exam.term}`,
    `Rooms: ${rooms}`,
    `Building: ${buildingLabel}`,
    ...(exam.userNote ? [`Note: ${exam.userNote}`] : []),
    "Created with ExamDrop (Developed by Zika)",
  ].join("\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Exam: ${exam.courseCode} - ${exam.courseName}`,
    dates: `${start}/${end}`,
    ctz: "Africa/Cairo",
    location,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
