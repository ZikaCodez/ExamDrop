import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import type { ExamEntry } from "@/types/exam";

export function CountdownWidget({ exams }: { exams: ExamEntry[] }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const upcoming = exams.find((e) => {
    const dt = new Date(`${e.dateIso}T${e.startTime24}:00+02:00`).getTime();
    return dt > now;
  });

  if (!upcoming) return null;

  const target = new Date(
    `${upcoming.dateIso}T${upcoming.startTime24}:00+02:00`,
  ).getTime();
  const diffMs = Math.max(0, target - now);
  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);

  return (
    <div className="rounded-lg border border-emerald-100 bg-emerald-50/70 p-3">
      <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-emerald-900">
        <span className="inline-flex items-center gap-1">
          <Timer className="h-3.5 w-3.5" /> Next exam
        </span>
        <span className="text-emerald-800">
          {days}d {hours}h left
        </span>
      </div>
      <p className="mt-1 truncate text-xs font-semibold text-stone-800">
        {upcoming.courseCode} — {upcoming.courseName}
      </p>
      <p className="text-[11px] text-stone-600">
        {upcoming.dayLabel} · {upcoming.timeLabel12h}
      </p>
    </div>
  );
}
