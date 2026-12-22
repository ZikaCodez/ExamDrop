import { cn } from "@/lib/utils";

interface StudyGapIndicatorProps {
  label: string;
  tone: "danger" | "warn" | "good";
}

export function StudyGapIndicator({ label, tone }: StudyGapIndicatorProps) {
  return (
    <div className="flex items-center gap-2 py-1 pl-4">
      <div className="h-4 w-px bg-stone-200" />
      <span
        className={cn(
          "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
          tone === "danger" &&
            "border-rose-200 bg-rose-50 text-rose-800",
          tone === "warn" &&
            "border-amber-200 bg-amber-50 text-amber-800",
          tone === "good" &&
            "border-emerald-200 bg-emerald-50 text-emerald-800",
        )}>
        {label}
      </span>
    </div>
  );
}
