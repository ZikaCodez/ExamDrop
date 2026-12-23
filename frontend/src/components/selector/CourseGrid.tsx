import { useMemo } from "react";
import { useTimetableStore } from "@/store/useTimetableStore";
import type { ConflictWarning } from "@/types/export";
import { SubjectCard } from "./SubjectCard";

interface CourseGridProps {
  conflicts: ConflictWarning[];
}

export function CourseGrid({ conflicts }: CourseGridProps) {
  const { schedule, activeTerm, searchQuery, selectedIds, toggleExam } =
    useTimetableStore();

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

  if (!schedule) return null;

  if (filtered.length === 0) {
    return (
      <div
        data-tour="course-grid"
        className="rounded-xl border border-stone-200 bg-white p-10 text-center"
      >
        <p className="text-sm font-medium text-stone-800">
          No subjects match your filter.
        </p>
        <p className="mt-1 text-xs text-stone-500">
          Try switching to "All Terms" or clearing your search.
        </p>
      </div>
    );
  }

  const selectedSet = new Set(selectedIds);

  return (
    <div
      data-tour="course-grid"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {filtered.map((exam) => (
        <SubjectCard
          key={exam.id}
          exam={exam}
          selected={selectedSet.has(exam.id)}
          hasClash={clashIds.has(exam.id)}
          onToggle={() => toggleExam(exam.id)}
        />
      ))}
    </div>
  );
}
