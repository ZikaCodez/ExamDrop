import type { TermNumber } from "@/types/exam";
import { useTimetableStore } from "@/store/useTimetableStore";
import { cn } from "@/lib/utils";

const TERMS: Array<TermNumber | "ALL"> = ["ALL", 1, 2, 3, 4, 5, 6, 7, 8];

export function TermTabs() {
  const { schedule, activeTerm, selectedIds, setActiveTerm } =
    useTimetableStore();
  if (!schedule) return null;

  const selectedSet = new Set(selectedIds);

  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1">
      {TERMS.map((term) => {
        const countSelected =
          term === "ALL"
            ? selectedIds.length
            : schedule.exams.filter(
                (e) => e.term === term && selectedSet.has(e.id),
              ).length;

        const isActive = activeTerm === term;
        return (
          <button
            key={String(term)}
            onClick={() => setActiveTerm(term)}
            aria-pressed={isActive}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40",
              isActive
                ? "border-emerald-800 bg-emerald-800 text-white"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:bg-stone-50 hover:text-stone-900",
            )}>
            <span>{term === "ALL" ? "All Terms" : `Term ${term}`}</span>
            {countSelected > 0 && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-stone-100 text-stone-600",
                )}>
                {countSelected}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
