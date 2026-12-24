import { useMemo, useState } from "react";
import { CheckSquare, Filter, Square } from "lucide-react";
import { toast } from "sonner";
import { useTimetableStore } from "@/store/useTimetableStore";
import type { ConflictWarning } from "@/types/export";
import { cn } from "@/lib/utils";
import { SubjectCard } from "./SubjectCard";

interface CourseGridProps {
  conflicts: ConflictWarning[];
}

export function CourseGrid({ conflicts }: CourseGridProps) {
  const {
    schedule,
    activeTerm,
    searchQuery,
    selectedIds,
    toggleExam,
    selectMany,
    deselectMany,
    setSelectedIds,
  } = useTimetableStore();
  const [selectedOnly, setSelectedOnly] = useState(false);

  const clashIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of conflicts) {
      if (c.type === "hard-clash") c.examIds.forEach((id) => ids.add(id));
    }
    return ids;
  }, [conflicts]);

  const filtered = useMemo(() => {
    if (!schedule) return [];
    const q = searchQuery.trim().toLowerCase();
    return schedule.exams.filter((exam) => {
      if (activeTerm !== "ALL" && exam.term !== activeTerm) return false;
      if (!q) return true;
      return (
        exam.courseCode.toLowerCase().includes(q) ||
        (exam.equivalentCode?.toLowerCase().includes(q) ?? false) ||
        exam.courseName.toLowerCase().includes(q) ||
        exam.dayLabel.toLowerCase().includes(q) ||
        exam.rooms.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [schedule, activeTerm, searchQuery]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visible = selectedOnly
    ? filtered.filter((e) => selectedSet.has(e.id))
    : filtered;
  const shownIds = visible.map((e) => e.id);
  const allShownSelected =
    shownIds.length > 0 && shownIds.every((id) => selectedSet.has(id));

  if (!schedule) return null;

  const applyBulk = (ids: string[], select: boolean) => {
    const previous = [...useTimetableStore.getState().selectedIds];
    if (select) selectMany(ids);
    else deselectMany(ids);
    toast(`${select ? "Selected" : "Removed"} ${ids.length} subjects`, {
      action: { label: "Undo", onClick: () => setSelectedIds(previous) },
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-stone-600">
          <span className="font-medium text-stone-800">
            {visible.length} {visible.length === 1 ? "subject" : "subjects"}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            aria-pressed={selectedOnly}
            onClick={() => setSelectedOnly((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition",
              selectedOnly
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
            )}>
            <Filter className="h-3 w-3" /> Selected only
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTerm !== "ALL" && (
            <button
              type="button"
              onClick={() =>
                applyBulk(
                  schedule.exams
                    .filter((e) => e.term === activeTerm)
                    .map((e) => e.id),
                  true,
                )
              }
              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50">
              Select all in Term {activeTerm}
            </button>
          )}
          <button
            type="button"
            disabled={shownIds.length === 0}
            onClick={() => applyBulk(shownIds, !allShownSelected)}
            className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40">
            {allShownSelected ? (
              <Square className="h-3 w-3" />
            ) : (
              <CheckSquare className="h-3 w-3" />
            )}
            {allShownSelected ? "Deselect shown" : "Select all shown"}
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div
          data-tour="course-grid"
          className="rounded-xl border border-stone-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-stone-800">
            {selectedOnly && filtered.length > 0
              ? "No subjects selected in this view."
              : "No subjects match your filter."}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            Try switching to "All Terms", clearing your search, or turning off
            "Selected only".
          </p>
        </div>
      ) : (
        <div
          data-tour="course-grid"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((exam) => (
            <SubjectCard
              key={exam.id}
              exam={exam}
              selected={selectedSet.has(exam.id)}
              hasClash={clashIds.has(exam.id)}
              onToggle={() => toggleExam(exam.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
