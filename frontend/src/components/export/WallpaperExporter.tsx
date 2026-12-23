import { useRef, useState } from "react";
import { Download, Moon, Smartphone, Sun, X } from "lucide-react";
import { toast } from "sonner";
import type { ExamEntry } from "@/types/exam";

interface WallpaperExporterProps {
  open: boolean;
  onClose: () => void;
  onExportComplete: () => void;
  exams: ExamEntry[];
  semester: string;
}

export function WallpaperExporter({
  open,
  onClose,
  onExportComplete,
  exams,
  semester,
}: WallpaperExporterProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);
  const [wallpaperTheme, setWallpaperTheme] = useState<"light" | "dark">(
    "light",
  );

  if (!open) return null;

  const handleSave = async () => {
    if (!cardRef.current) return;
    setExporting(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 3,
        cacheBust: true,
      });
      const link = document.createElement("a");
      link.download = `ExamDrop_Lockscreen_${semester.replace(/\s+/g, "_")}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Lockscreen wallpaper saved as HD PNG!");
      onExportComplete();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Could not generate wallpaper PNG.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-md flex-col items-center overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl">
        <div className="flex w-full items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-emerald-800" />
            <h2 className="text-base font-semibold text-stone-900">
              Phone Lockscreen Wallpaper
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-3 w-full">
          <p className="mb-1.5 text-xs font-medium text-stone-600">
            Wallpaper appearance
          </p>
          <div
            className="grid grid-cols-2 gap-2"
            role="group"
            aria-label="Wallpaper appearance"
          >
            <button
              type="button"
              onClick={() => setWallpaperTheme("light")}
              aria-pressed={wallpaperTheme === "light"}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 ${
                wallpaperTheme === "light"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Sun className="h-4 w-4" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setWallpaperTheme("dark")}
              aria-pressed={wallpaperTheme === "dark"}
              className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 ${
                wallpaperTheme === "dark"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark
            </button>
          </div>
        </div>

        {/* 9:19.5 Lockscreen Preview Card */}
        <div
          ref={cardRef}
          data-wallpaper-theme={wallpaperTheme}
          className="relative flex w-75 flex-col justify-between overflow-hidden rounded-[28px] border border-stone-200 bg-stone-50 px-5 pb-6 pt-24 text-stone-800"
          style={{
            minHeight: "580px",
            backgroundImage:
              wallpaperTheme === "light"
                ? "linear-gradient(180deg, #eaf5fa 0%, #f8fafc 38%)"
                : "linear-gradient(180deg, #162d3c 0%, #101923 38%)",
          }}>
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-stone-300 pb-2">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-emerald-900">
                {semester} Finals
              </span>
              <span className="text-[10px] text-stone-500">
                {exams.length} Exams
              </span>
            </div>

            <div className="space-y-2">
              {exams.map((exam) => (
                <div
                  key={exam.id}
                  className="rounded-lg border border-stone-200 bg-white/90 px-3 py-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold text-emerald-800">
                      {exam.dayLabel}
                    </span>
                    <span className="text-stone-500">{exam.timeLabel12h}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs font-semibold text-stone-800">
                    {exam.courseCode} · {exam.courseName}
                  </p>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-stone-500">
                    <span className="truncate">
                      Rooms: {exam.rooms.slice(0, 5).join(", ")}
                    </span>
                    {exam.building !== "CCIT" && (
                      <span className="font-semibold text-amber-800">ENG</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-5 text-center text-[9px] tracking-widest text-stone-400 uppercase">
            ExamDrop · Developed by Zika
          </p>
        </div>

        <button
          data-tour="wallpaper-save"
          disabled={exporting}
          onClick={() => void handleSave()}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-50">
          <Download className="h-4 w-4" />
          {exporting ? "Rendering HD PNG…" : "Save Wallpaper PNG"}
        </button>
      </div>
    </div>
  );
}
