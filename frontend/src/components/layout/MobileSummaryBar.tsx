import { AlertTriangle, Calendar, ChevronUp, FileDown } from "lucide-react";
import type { ConflictWarning } from "@/types/export";

interface MobileSummaryBarProps {
  selectedCount: number;
  conflicts: ConflictWarning[];
  onOpenDrawer: () => void;
  onGeneratePdf: () => void;
  onAddCalendar: () => void;
}

export function MobileSummaryBar({
  selectedCount,
  conflicts,
  onOpenDrawer,
  onGeneratePdf,
  onAddCalendar,
}: MobileSummaryBarProps) {
  const hardClashes = conflicts.filter((c) => c.type === "hard-clash").length;

  return (
    <div
      data-tour="mobile-guide-actions"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white/95 px-3 py-2.5 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
        <button
          onClick={onOpenDrawer}
          data-tour="mobile-summary"
          className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-left">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-900">
              <span>{selectedCount} selected</span>
              {hardClashes > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-800">
                  <AlertTriangle className="h-3 w-3" /> {hardClashes}
                </span>
              )}
            </div>
            <p className="text-[11px] text-stone-500">Tap to review timeline</p>
          </div>
          <ChevronUp className="h-4 w-4 text-indigo-300" />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            disabled={selectedCount === 0}
            onClick={onAddCalendar}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-stone-700 disabled:opacity-40">
            <Calendar className="h-4 w-4" />
            <span>Sync</span>
          </button>
          <button
            disabled={selectedCount === 0}
            onClick={onGeneratePdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2.5 text-xs font-medium text-white disabled:opacity-40">
            <FileDown className="h-4 w-4" />
            <span>PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
}
