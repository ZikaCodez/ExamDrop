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
        return (
          <div
            key={`${w.dateIso}-${idx}`}
            className={
              isHard
                ? "flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900"
                : "flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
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
