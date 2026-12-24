import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  Copy,
  FileDown,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { ExamEntry } from "@/types/exam";
import type { ConflictWarning } from "@/types/export";
import {
  computeStudyGap,
  summarizeSchedule,
} from "@/lib/conflictEngine";
import { useTimetableStore } from "@/store/useTimetableStore";
import { TERM_COLORS, cn } from "@/lib/utils";
import { ConflictBanner } from "./ConflictBanner";
import { StudyGapIndicator } from "./StudyGapIndicator";
import { getExamDaysLeft } from "@/lib/calendar/cairoTime";
import { CountdownWidget } from "./CountdownWidget";

interface SelectedDockProps {
  tourScope: "desktop" | "mobile";
  selectedExams: ExamEntry[];
  conflicts: ConflictWarning[];
  onGeneratePdf: () => void;
  onAddCalendar: () => void;
  onExportWallpaper: () => void;
  onCopyText: () => void;
}

export function SelectedDock({
  tourScope,
  selectedExams,
  conflicts,
  onGeneratePdf,
  onAddCalendar,
  onExportWallpaper,
  onCopyText,
}: SelectedDockProps) {
  const { toggleExam, clearSelected, setSelectedIds, updateExam } =
    useTimetableStore();
  const [now, setNow] = useState(() => Date.now());
  const summary = summarizeSchedule(selectedExams);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const handleClear = () => {
    const previous = [...useTimetableStore.getState().selectedIds];
    clearSelected();
    toast(`Cleared ${previous.length} subjects`, {
      action: { label: "Undo", onClick: () => setSelectedIds(previous) },
    });
  };

  return (
    <aside className="flex flex-col gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <div
        data-tour={`${tourScope}-selected-timetable`}
        className="flex items-center justify-between border-b border-stone-100 pb-3"
      >
        <div>
          <h2 className="text-base font-semibold text-stone-900">My timetable</h2>
          <p className="text-xs text-stone-500">
            {selectedExams.length}{" "}
            {selectedExams.length === 1 ? "subject" : "subjects"} selected
          </p>
        </div>
        {selectedExams.length > 0 && (
          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-stone-500 hover:bg-rose-50 hover:text-rose-700">
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>

      <CountdownWidget exams={selectedExams} />
      <div data-tour={`${tourScope}-conflict-review`}>
        <ConflictBanner conflicts={conflicts} />
      </div>

      {selectedExams.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-10 text-center">
          <p className="text-sm font-medium text-stone-800">
            No subjects selected yet
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Pick subjects from any term on the left to build your chronological
            exam plan.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5">
              <p className="text-sm font-semibold text-stone-900">
                {summary.dayCount}
              </p>
              <p className="text-[10px] text-stone-500">exam days</p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5">
              <p className="truncate text-sm font-semibold text-stone-900">
                {summary.busiestDay?.count ?? 0}
              </p>
              <p className="text-[10px] text-stone-500">max / day</p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1.5">
              <p className="truncate text-xs font-semibold text-stone-900">
                {summary.tightestGap ?? "—"}
              </p>
              <p className="text-[10px] text-stone-500">tightest gap</p>
            </div>
          </div>

          <div className="max-h-105 space-y-1 overflow-y-auto pr-1">
            {selectedExams.map((exam, index) => {
              const gap =
                index > 0
                  ? computeStudyGap(selectedExams[index - 1], exam)
                  : null;
              const daysLeft = getExamDaysLeft(
                exam.dateIso,
                exam.startTime24,
                now,
              );
              return (
                <div key={exam.id}>
                  {gap && <StudyGapIndicator label={gap.label} tone={gap.tone} />}
                  <div className="rounded-lg border border-stone-200 bg-white p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded border px-1.5 py-0.5 text-[10px] font-bold",
                              TERM_COLORS[exam.term],
                            )}>
                            T{exam.term}
                          </span>
                          <span className="font-mono text-xs font-semibold text-stone-800">
                            {exam.courseCode}
                          </span>
                          {exam.building !== "CCIT" && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                              <Building2 className="h-2.5 w-2.5" /> Eng
                            </span>
                          )}
                          {daysLeft !== null && (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-900">
                              in {daysLeft}d
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs font-medium text-stone-700">
                          {exam.courseName}
                        </p>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {exam.dayLabel} · {exam.timeLabel12h}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-stone-500">
                          Rooms: {exam.rooms.join(", ") || "TBA"}
                        </p>
                      </div>
                      <button
                        onClick={() => toggleExam(exam.id)}
                        className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-800"
                        title="Remove"
                        aria-label={`Remove ${exam.courseCode}`}>
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      value={exam.userNote ?? ""}
                      onChange={(e) =>
                        updateExam(exam.id, { userNote: e.target.value })
                      }
                      placeholder="Add seat / room note (optional)…"
                      aria-label={`Note for ${exam.courseCode}`}
                      className="mt-2 w-full rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] text-stone-800 placeholder-stone-400 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div
        data-tour={`${tourScope}-selected-exports`}
        className="space-y-2 border-t border-stone-100 pt-3">
        <button
          disabled={selectedExams.length === 0}
          onClick={onGeneratePdf}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40">
          <FileDown className="h-4 w-4" />
          Generate Timetable PDF
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            disabled={selectedExams.length === 0}
            onClick={onAddCalendar}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40">
            <Calendar className="h-4 w-4" />
            Add to Calendar
          </button>

          <button
            disabled={selectedExams.length === 0}
            onClick={onExportWallpaper}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40">
            <Smartphone className="h-4 w-4 text-stone-500" />
            Wallpaper PNG
          </button>
        </div>

        <button
          disabled={selectedExams.length === 0}
          onClick={onCopyText}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40">
          <Copy className="h-3.5 w-3.5 text-stone-500" />
          Copy text timetable
        </button>
      </div>
    </aside>
  );
}
