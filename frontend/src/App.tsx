import { useCallback, useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import { X } from "lucide-react";
import { useTimetableStore } from "@/store/useTimetableStore";
import {
  detectConflicts,
  sortExamsChronologically,
} from "@/lib/conflictEngine";
import { decodeSharedSelection, type SharedSelection } from "@/lib/shareCodec";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileSummaryBar } from "@/components/layout/MobileSummaryBar";
import {
  UserGuideTour,
  type UserGuideStage,
} from "@/components/layout/UserGuideTour";
import { PdfDropzone } from "@/components/upload/PdfDropzone";
import { ParseReviewModal } from "@/components/upload/ParseReviewModal";
import { TermTabs } from "@/components/selector/TermTabs";
import { SubjectSearchBar } from "@/components/selector/SubjectSearchBar";
import { CourseGrid } from "@/components/selector/CourseGrid";
import { SelectedDock } from "@/components/timetable/SelectedDock";
import { GenerateModal } from "@/components/export/GenerateModal";
import { WallpaperExporter } from "@/components/export/WallpaperExporter";
import { CalendarSyncModal } from "@/components/export/CalendarSyncModal";

type Theme = "light" | "dark";

export default function App() {
  const { schedule, selectedIds, setSelectedIds } = useTimetableStore();
  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = window.localStorage.getItem("examdrop-theme");
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  const [pendingShare, setPendingShare] = useState<SharedSelection | null>(() =>
    decodeSharedSelection(window.location.hash),
  );
  const [reviewOpen, setReviewOpen] = useState(false);
  const [guideStage, setGuideStage] = useState<UserGuideStage | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const closeGuideTour = useCallback(() => setGuideStage(null), []);
  const startGuide = useCallback(() => {
    setGuideStage(
      useTimetableStore.getState().selectedIds.length > 0
        ? "choose-more"
        : "select-first",
    );
  }, []);
  const requestGuideReview = useCallback(() => {
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      setMobileDrawerOpen(true);
    }
    setGuideStage("review");
  }, []);
  const openPdfExport = useCallback(() => {
    setMobileDrawerOpen(false);
    setPdfModalOpen(true);
    setGuideStage((stage) =>
      stage === "review" ? "pdf-options" : stage,
    );
  }, []);
  const closePdfExport = useCallback(() => {
    setPdfModalOpen(false);
    setGuideStage((stage) =>
      stage === "pdf-options" ? null : stage,
    );
  }, []);
  const openCalendarExport = useCallback(() => {
    setMobileDrawerOpen(false);
    setCalendarOpen(true);
    setGuideStage((stage) =>
      stage === "review" ? "calendar-options" : stage,
    );
  }, []);
  const closeCalendarExport = useCallback(() => {
    setCalendarOpen(false);
    setGuideStage((stage) =>
      stage === "calendar-options" ? null : stage,
    );
  }, []);
  const openWallpaperExport = useCallback(() => {
    setMobileDrawerOpen(false);
    setWallpaperOpen(true);
    setGuideStage((stage) =>
      stage === "review" ? "wallpaper-options" : stage,
    );
  }, []);
  const closeWallpaperExport = useCallback(() => {
    setWallpaperOpen(false);
    setGuideStage((stage) =>
      stage === "wallpaper-options" ? null : stage,
    );
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("examdrop-theme", theme);
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#101923" : "#f7f8f6");
  }, [theme]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const syncReviewDrawer = () => {
      if (guideStage === "review") {
        setMobileDrawerOpen(!desktopQuery.matches);
      }
    };
    desktopQuery.addEventListener("change", syncReviewDrawer);
    return () => desktopQuery.removeEventListener("change", syncReviewDrawer);
  }, [guideStage]);

  // Strip the share hash from the address bar without a cascading state update.
  useEffect(() => {
    if (window.location.hash.includes("s=")) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen]);

  const selectedExams = useMemo(() => {
    if (!schedule) return [];
    const set = new Set(selectedIds);
    return sortExamsChronologically(
      schedule.exams.filter((e) => set.has(e.id)),
    );
  }, [schedule, selectedIds]);

  const conflicts = useMemo(
    () => detectConflicts(selectedExams),
    [selectedExams],
  );

  const handleUploadSuccess = useCallback(
    (parsedSchedule: NonNullable<typeof schedule>) => {
      const share = pendingShare;
      setPendingShare(null);
      if (!share || share.ids.length === 0) {
        setGuideStage("select-first");
        return;
      }
      const validIds = new Set(parsedSchedule.exams.map((e) => e.id));
      const matched = share.ids.filter((id) => validIds.has(id));
      if (matched.length > 0) {
        setSelectedIds(matched);
        toast.success(
          `Auto-selected ${matched.length} of ${share.ids.length} subjects from shared link!`,
        );
      } else {
        toast.warning(
          `None of the ${share.ids.length} shared subjects matched this PDF. Upload the same schedule to restore them.`,
        );
      }
      setGuideStage("choose-more");
    },
    [pendingShare, setSelectedIds],
  );

  const handleCopyText = useCallback(async () => {
    if (selectedExams.length === 0) return;
    const lines = [
      `ExamDrop Timetable — ${schedule?.title ?? ""}`,
      ...selectedExams.map(
        (e) =>
          `${e.dayLabel} · ${e.timeLabel12h} — ${e.courseCode} ${e.courseName} (Rooms: ${e.rooms.join(", ") || "TBA"})`,
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success("Timetable copied as text — ready to paste in your group chat.");
    } catch {
      toast.error("Couldn't copy to clipboard. Please try again.");
    }
  }, [schedule?.title, selectedExams]);

  return (
    <div className="flex min-h-screen flex-col">
      <Toaster theme={theme} position="top-center" richColors />
      <Header
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === "light" ? "dark" : "light"))
        }
        onOpenReview={() => setReviewOpen(true)}
        onOpenGuide={startGuide}
        onCopyText={() => void handleCopyText()}
      />

      <main className="mx-auto w-full max-w-360 flex-1 px-4 py-6 sm:px-6">
        {!schedule ? (
          <PdfDropzone
            hasPendingShare={Boolean(pendingShare?.ids.length)}
            sharedTitle={pendingShare?.title}
            onUploadSuccess={handleUploadSuccess}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div
              data-tour="course-browser"
              className="space-y-4 lg:col-span-8"
            >
              <SubjectSearchBar />
              <TermTabs />
              <CourseGrid conflicts={conflicts} />
            </div>

            <div className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-20">
                <SelectedDock
                  tourScope="desktop"
                  selectedExams={selectedExams}
                  conflicts={conflicts}
                  onGeneratePdf={openPdfExport}
                  onAddCalendar={openCalendarExport}
                  onExportWallpaper={openWallpaperExport}
                  onCopyText={() => void handleCopyText()}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />

      {schedule && (
        <MobileSummaryBar
          selectedCount={selectedExams.length}
          conflicts={conflicts}
          onOpenDrawer={() => setMobileDrawerOpen(true)}
          onGeneratePdf={openPdfExport}
          onAddCalendar={openCalendarExport}
        />
      )}

      {mobileDrawerOpen && schedule && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My timetable"
          className="fixed inset-0 z-50 flex flex-col justify-end bg-stone-950/30 backdrop-blur-sm lg:hidden"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setMobileDrawerOpen(false);
          }}>
          <div className="max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-stone-200 bg-white p-4">
            <div className="mb-2 flex justify-end">
              <button
                autoFocus
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close timetable"
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SelectedDock
              tourScope="mobile"
              selectedExams={selectedExams}
              conflicts={conflicts}
              onGeneratePdf={openPdfExport}
              onAddCalendar={openCalendarExport}
              onExportWallpaper={openWallpaperExport}
              onCopyText={() => void handleCopyText()}
            />
          </div>
        </div>
      )}

      <ParseReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
      />
      <UserGuideTour
        stage={schedule ? guideStage : null}
        conflictCount={conflicts.length}
        onClose={closeGuideTour}
        onRequestReview={requestGuideReview}
      />
      {schedule && (
        <>
          <GenerateModal
            open={pdfModalOpen}
            onClose={closePdfExport}
            exams={selectedExams}
            scheduleTitle={schedule.title}
            engineeringRooms={schedule.engineeringRooms}
          />
          <WallpaperExporter
            open={wallpaperOpen}
            onClose={closeWallpaperExport}
            onExportComplete={closeGuideTour}
            exams={selectedExams}
            semester={schedule.semester}
          />
          <CalendarSyncModal
            open={calendarOpen}
            onClose={closeCalendarExport}
            onExportComplete={closeGuideTour}
            exams={selectedExams}
            scheduleTitle={schedule.title}
          />
        </>
      )}
    </div>
  );
}
