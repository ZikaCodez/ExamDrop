import { AlertTriangle, Building2, Check, Clock, MapPin } from "lucide-react";
import type { ExamEntry } from "@/types/exam";
import { cn, TERM_COLORS } from "@/lib/utils";

interface SubjectCardProps {
  exam: ExamEntry;
  selected: boolean;
  hasClash: boolean;
  tourTarget?: boolean;
  onToggle: () => void;
}

export function SubjectCard({
  exam,
  selected,
  hasClash,
  tourTarget = false,
  onToggle,
}: SubjectCardProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      data-tour={tourTarget ? "first-course" : undefined}
      className={cn(
        "group relative flex min-h-40 flex-col justify-between rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40",
        selected
          ? hasClash
            ? "border-rose-300 bg-rose-50"
            : "border-emerald-700 bg-emerald-50/70"
          : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50",
      )}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={cn(
                "rounded-md border px-2 py-0.5 text-[10px] font-bold",
                TERM_COLORS[exam.term],
              )}>
              T{exam.term}
            </span>
            <span className="font-mono text-xs font-semibold text-stone-800">
              {exam.courseCode}
            </span>
            {exam.equivalentCode && (
              <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-500">
                / {exam.equivalentCode}
              </span>
            )}
          </div>

          <div
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
              selected
                ? hasClash
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-emerald-800 bg-emerald-800 text-white"
                : "border-stone-300 bg-white group-hover:border-emerald-700",
            )}>
            {selected && <Check className="h-3.5 w-3.5 stroke-3" />}
          </div>
        </div>

        <h3 className="mt-2 line-clamp-2 text-sm font-medium leading-snug text-stone-800">
          {exam.courseName}
        </h3>
      </div>

      <div className="mt-3.5 space-y-1.5 border-t border-stone-100 pt-2.5 text-xs">
        <div className="flex items-center justify-between gap-2 text-stone-600">
          <span className="font-semibold text-stone-800">{exam.dayLabel}</span>
          <span className="inline-flex items-center gap-1 text-[11px]">
            <Clock className="h-3 w-3 text-stone-400" />
            {exam.timeLabel12h}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1 truncate text-[11px] text-stone-500">
            <MapPin className="h-3 w-3 shrink-0 text-stone-400" />
            <span className="truncate">
              {exam.rooms.length > 0 ? exam.rooms.join(", ") : "TBA"}
            </span>
          </span>

          {exam.building !== "CCIT" && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
              <Building2 className="h-2.5 w-2.5" />
              {exam.building === "Engineering" ? "Eng Bldg" : "CCIT + Eng"}
            </span>
          )}
        </div>

        {selected && hasClash && (
          <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
            <AlertTriangle className="h-3 w-3" /> Time Clash Detected
          </div>
        )}
      </div>
    </button>
  );
}
