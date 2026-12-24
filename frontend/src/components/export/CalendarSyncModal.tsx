import {
  AlertCircle,
  Calendar,
  Download,
  ExternalLink,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import type { ExamEntry } from "@/types/exam";
import { useDeviceOs } from "@/hooks/useDeviceOs";
import { useTimetableStore } from "@/store/useTimetableStore";
import { buildExamIcs } from "@/lib/calendar/icsGenerator";
import { buildGoogleCalendarUrl } from "@/lib/calendar/googleLinks";
import { isInAppBrowser, triggerFileDownload } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";

interface CalendarSyncModalProps {
  open: boolean;
  onClose: () => void;
  onExportComplete: () => void;
  exams: ExamEntry[];
  scheduleTitle: string;
}

export function CalendarSyncModal({
  open,
  onClose,
  onExportComplete,
  exams,
  scheduleTitle,
}: CalendarSyncModalProps) {
  const os = useDeviceOs();
  const inApp = isInAppBrowser();
  const { pdfConfig, setPdfConfig } = useTimetableStore();
  const reminders = pdfConfig.icsReminders;

  const handleDownloadIcs = () => {
    const ics = buildExamIcs(exams, scheduleTitle, reminders);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    triggerFileDownload(blob, "ExamDrop_Timetable.ics");
    toast.success(
      os === "ios"
        ? 'Calendar file ready — tap "Add All" in Apple Calendar!'
        : "Downloaded .ics — open it to import all exams at once!",
    );
    onExportComplete();
  };

  const toggleReminder = (key: keyof typeof reminders) =>
    setPdfConfig({
      icsReminders: { ...reminders, [key]: !reminders[key] },
    });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add to Calendar (iOS & Android)"
      icon={<Calendar className="h-5 w-5 text-emerald-800" />}
      maxWidthClass="max-w-lg">
      {inApp && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            In-app browser detected (WhatsApp/Instagram). Tap the menu and
            choose <strong>Open in Safari / Chrome</strong> if calendar
            downloads don't trigger.
          </span>
        </div>
      )}

      {/* Option 1: Universal Bulk .ICS */}
      <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
            <Smartphone className="h-4 w-4 text-emerald-800" />
            1-Tap Bulk Import (.ics)
          </span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-900 uppercase">
            {os === "ios" ? "Best for iOS" : "iOS + Android + PC"}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          Imports all <strong>{exams.length} exams</strong> at once with Cairo
          timezone (including daylight saving), exact room locations,
          Engineering building tags, and your chosen reminders.
        </p>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-700">
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={reminders.dayBefore}
              onChange={() => toggleReminder("dayBefore")}
              className="h-3.5 w-3.5 accent-emerald-700"
            />
            Remind 24h before
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={reminders.hourBefore}
              onChange={() => toggleReminder("hourBefore")}
              className="h-3.5 w-3.5 accent-emerald-700"
            />
            Remind 1h before
          </label>
        </div>

        <button
          data-tour="calendar-import"
          onClick={handleDownloadIcs}
          className="primary-action mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-900">
          <Download className="h-4 w-4" />
          {os === "ios"
            ? "Add All to Apple Calendar (.ics)"
            : "Download All Exams (.ics)"}
        </button>
        {os === "android" && (
          <p className="mt-2 text-[11px] text-stone-500">
            Tip on Android: Tap the downloaded file in your notifications to
            import into Google or Samsung Calendar — or use the 1-tap Google
            links below.
          </p>
        )}
      </div>

      {/* Option 2: Direct Google Calendar Links */}
      <div className="mt-4 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Google Calendar Direct Links (Android / Web)
        </p>
        <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
          {exams.map((exam) => (
            <a
              key={exam.id}
              href={buildGoogleCalendarUrl(exam)}
              onClick={onExportComplete}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-xs transition hover:border-emerald-700 hover:bg-stone-50">
              <div className="min-w-0">
                <p className="truncate font-medium text-stone-800">
                  {exam.courseCode} — {exam.courseName}
                </p>
                <p className="text-[11px] text-stone-500">
                  {exam.dayLabel} · {exam.timeLabel12h}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900">
                Add <ExternalLink className="h-3 w-3" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </Modal>
  );
}
