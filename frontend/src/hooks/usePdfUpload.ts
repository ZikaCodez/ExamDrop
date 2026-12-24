import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { ParsedSchedule } from "@/types/exam";
import { parseSchedulePdf } from "@/lib/pdf-parser/spatialExtractor";
import { ExtractionCancelled } from "@/lib/pdf-parser/ocrFallback";
import { useTimetableStore } from "@/store/useTimetableStore";

export function usePdfUpload() {
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [detail, setDetail] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const setSchedule = useTimetableStore((s) => s.setSchedule);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const cancel = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  const uploadPdf = useCallback(
    async (file: File): Promise<ParsedSchedule | null> => {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        toast.error("Please upload a valid .pdf exam schedule file.");
        return null;
      }

      const controller = new AbortController();
      controllerRef.current = controller;
      setIsExtracting(true);
      setProgress(8);
      setDetail(`Reading ${file.name}…`);

      const hadSchedule = Boolean(useTimetableStore.getState().schedule);
      const previousSelectionCount =
        useTimetableStore.getState().selectedIds.length;

      try {
        const parsed = await parseSchedulePdf(
          file,
          (nextDetail, pct) => {
            setDetail(nextDetail);
            setProgress(pct);
          },
          controller.signal,
        );

        if (parsed.exams.length === 0) {
          toast.warning(
            "Could not detect exam rows in this PDF. Make sure it is a valid exam schedule table.",
          );
          return null;
        }

        setProgress(100);
        setSchedule(parsed, { preserveSelections: hadSchedule });
        const validIds = new Set(parsed.exams.map((e) => e.id));
        const keptCount = hadSchedule
          ? useTimetableStore
              .getState()
              .selectedIds.filter((id) => validIds.has(id)).length
          : 0;
        toast.success(
          `Extracted ${parsed.exams.length} subjects from ${file.name}` +
            (keptCount > 0
              ? ` · kept ${keptCount} of ${previousSelectionCount} selections`
              : ""),
        );
        return parsed;
      } catch (err) {
        if (err instanceof ExtractionCancelled) {
          toast.info("PDF extraction cancelled.");
        } else {
          console.error(err);
          toast.error(
            "Failed to extract timetable from this PDF. Please verify the file and try again.",
          );
        }
        return null;
      } finally {
        controllerRef.current = null;
        setIsExtracting(false);
      }
    },
    [setSchedule],
  );

  return { isExtracting, progress, detail, uploadPdf, cancel };
}
