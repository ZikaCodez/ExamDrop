import { useState } from "react";
import { FileDown, Moon, Printer, X } from "lucide-react";
import { toast } from "sonner";
import type { ExamEntry } from "@/types/exam";
import { useTimetableStore } from "@/store/useTimetableStore";
import { triggerFileDownload, cn } from "@/lib/utils";

interface GenerateModalProps {
  open: boolean;
  onClose: () => void;
  exams: ExamEntry[];
  scheduleTitle: string;
}

export function GenerateModal({
  open,
  onClose,
  exams,
  scheduleTitle,
}: GenerateModalProps) {
  const { pdfConfig, setPdfConfig } = useTimetableStore();
  const [generating, setGenerating] = useState(false);

  if (!open) return null;

  const handleDownloadPdf = async () => {
    setGenerating(true);
    try {
      const [{ pdf }, { TimetablePdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./TimetablePdfDocument"),
      ]);

      const blob = await pdf(
        <TimetablePdfDocument
          exams={exams}
          scheduleTitle={scheduleTitle}
          config={pdfConfig}
        />,
      ).toBlob();

      const safeName = (pdfConfig.studentName || "My").replace(
        /[^a-z0-9]/gi,
        "_",
      );
      triggerFileDownload(blob, `ExamDrop_${safeName}_Timetable.pdf`);
      toast.success("Timetable PDF downloaded!");
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/35 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <h2 className="text-lg font-semibold text-stone-900">
            Customize & Download PDF
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              PDF Theme
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPdfConfig({ theme: "midnight" })}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-3 text-left transition",
                  pdfConfig.theme === "midnight"
                    ? "border-blue-700 bg-blue-950 text-blue-300"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
                )}>
                <Moon className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-xs font-bold">Midnight Cobalt</p>
                  <p className="text-[11px] opacity-75">Dark mode / Tablet</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPdfConfig({ theme: "print" })}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-3 text-left transition",
                  pdfConfig.theme === "print"
                    ? "border-blue-700 bg-blue-950 text-blue-300"
                    : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50",
                )}>
                <Printer className="h-5 w-5 text-blue-500" />
                <div>
                  <p className="text-xs font-bold">Clean Academic</p>
                  <p className="text-[11px] opacity-75">
                    Ink-saver white print
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-stone-600">
                Your Name (Optional)
              </label>
              <input
                value={pdfConfig.studentName}
                onChange={(e) => setPdfConfig({ studentName: e.target.value })}
                placeholder="e.g. Seif Wessam"
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/10"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-600">
                Registration ID (Optional)
              </label>
              <input
                value={pdfConfig.studentId}
                onChange={(e) => setPdfConfig({ studentId: e.target.value })}
                placeholder="e.g. 241003107"
                className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/10"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-stone-700">
                Include study-gap badges between exams
              </span>
              <input
                type="checkbox"
                checked={pdfConfig.showStudyGaps}
                onChange={(e) =>
                  setPdfConfig({ showStudyGaps: e.target.checked })
                }
                className="h-4 w-4 accent-indigo-500"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-stone-700">
                Add [ ] checkboxes next to room lists
              </span>
              <input
                type="checkbox"
                checked={pdfConfig.showRoomCheckboxes}
                onChange={(e) =>
                  setPdfConfig({ showRoomCheckboxes: e.target.checked })
                }
                className="h-4 w-4 accent-indigo-500"
              />
            </label>
          </div>

          <button
            data-tour="pdf-download"
            disabled={generating}
            onClick={() => void handleDownloadPdf()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:opacity-50">
            <FileDown className="h-4 w-4" />
            {generating
              ? "Rendering Vector PDF…"
              : `Download PDF (${exams.length} Exams)`}
          </button>
        </div>
      </div>
    </div>
  );
}
