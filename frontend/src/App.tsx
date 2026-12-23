import { useCallback, useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import { X } from "lucide-react";
import { useTimetableStore } from "@/store/useTimetableStore";
import {
  detectConflicts,
  sortExamsChronologically,
} from "@/lib/conflictEngine";
import { decodeSelectedIds } from "@/lib/shareCodec";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileSummaryBar } from "@/components/layout/MobileSummaryBar";
import { UserGuideTour } from "@/components/layout/UserGuideTour";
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

  const [pendingSharedIds, setPendingSharedIds] = useState<string[] | null>(
    null,
  );
  const [reviewOpen, setReviewOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [wallpaperOpen, setWallpaperOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const closeGuide = useCallback(() => setGuideOpen(false), []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem("examdrop-theme", theme);
    document
      .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#101923" : "#f7f8f6");
  }, [theme]);

  // Capture shared URL hash (#s=...) and apply immediately or right after PDF upload
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.includes("s=")) return;
    const decoded = decodeSelectedIds(hash);
    if (!decoded || decoded.length === 0) return;

    setPendingSharedIds(decoded);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  useEffect(() => {
    if (!schedule || !pendingSharedIds) return;
    const validIds = new Set(schedule.exams.map((e) => e.id));
    const matched = pendingSharedIds.filter((id) => validIds.has(id));
    if (matched.length > 0) {
      setSelectedIds(matched);
      toast.success(
        `Auto-selected ${matched.length} subjects from shared link!`,
      );
    }
    setPendingSharedIds(null);
  }, [schedule, pendingSharedIds, setSelectedIds]);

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

  return (
    <div className="flex min-h-screen flex-col">
      <Toaster theme={theme} position="top-center" richColors />
      <Header
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === "light" ? "dark" : "light"))
        }
        onOpenReview={() => setReviewOpen(true)}
        onOpenGuide={() => setGuideOpen(true)}
      />

      <main className="mx-auto w-full max-w-360 flex-1 px-4 py-6 sm:px-6">
        {!schedule ? (
          <PdfDropzone
            hasPendingShare={Boolean(pendingSharedIds?.length)}
            onUploadSuccess={() => setGuideOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <SubjectSearchBar />
              <TermTabs />
              <CourseGrid conflicts={conflicts} />
            </div>

            <div className="hidden lg:col-span-4 lg:block">
              <div className="sticky top-20">
                <SelectedDock
                  selectedExams={selectedExams}
                  conflicts={conflicts}
                  onGeneratePdf={() => setPdfModalOpen(true)}
                  onAddCalendar={() => setCalendarOpen(true)}
                  onExportWallpaper={() => setWallpaperOpen(true)}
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
          onGeneratePdf={() => setPdfModalOpen(true)}
          onAddCalendar={() => setCalendarOpen(true)}
        />
      )}

      {mobileDrawerOpen && schedule && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-stone-950/30 backdrop-blur-sm lg:hidden">
          <div className="max-h-[85vh] overflow-y-auto rounded-t-2xl border-t border-stone-200 bg-white p-4">
            <div className="mb-2 flex justify-end">
              <button
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SelectedDock
              selectedExams={selectedExams}
              conflicts={conflicts}
              onGeneratePdf={() => {
                setMobileDrawerOpen(false);
                setPdfModalOpen(true);
              }}
              onAddCalendar={() => {
                setMobileDrawerOpen(false);
                setCalendarOpen(true);
              }}
              onExportWallpaper={() => {
                setMobileDrawerOpen(false);
                setWallpaperOpen(true);
              }}
            />
          </div>
        </div>
      )}

      <ParseReviewModal
        open={reviewOpen}
        onClose={() => setReviewOpen(false)}
      />
      <UserGuideTour
        open={Boolean(schedule && guideOpen)}
        onClose={closeGuide}
      />
      {schedule && (
        <>
          <GenerateModal
            open={pdfModalOpen}
            onClose={() => setPdfModalOpen(false)}
            exams={selectedExams}
            scheduleTitle={schedule.title}
          />
          <WallpaperExporter
            open={wallpaperOpen}
            onClose={() => setWallpaperOpen(false)}
            exams={selectedExams}
            semester={schedule.semester}
          />
          <CalendarSyncModal
            open={calendarOpen}
            onClose={() => setCalendarOpen(false)}
            exams={selectedExams}
            scheduleTitle={schedule.title}
          />
        </>
      )}
    </div>
  );
}
