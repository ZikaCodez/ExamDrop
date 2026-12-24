import { AlertTriangle, Flame } from "lucide-react";
import type { ConflictWarning } from "@/types/export";

export function ConflictBanner({
  conflicts,
}: {
  conflicts: ConflictWarning[];
}) {
  if (conflicts.length === 0) return null;

  return (
    <div className="space-y-2">
      {conflicts.map((w, idx) => {
        const isHard = w.type === "hard-clash";
        const isTight = w.type === "tight-turnaround";
        return (
          <div
            key={`${w.dateIso}-${idx}`}
            role="alert"
            className={
              isHard
                ? "flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
                : isTight
                  ? "flex items-start gap-2 rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-orange-900 dark:border-[#71343d] dark:bg-[#351f24] dark:text-[#ffc0c4]"
                  : "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-[#6a5029] dark:bg-[#372b1c] dark:text-[#f8d49f]"
            }>
            {isHard ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
            ) : (
              <Flame className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            )}
            <span className="font-medium leading-relaxed">{w.message}</span>
          </div>
        );
      })}
    </div>
  );
}
