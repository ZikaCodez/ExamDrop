import { useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import {
  AlertTriangle,
  Calendar,
  FileDown,
  Search,
  Smartphone,
} from "lucide-react";
import { driver, type DriveStep } from "driver.js";
import { useTimetableStore } from "@/store/useTimetableStore";
import "driver.js/dist/driver.css";

export type UserGuideStage =
  | "select-first"
  | "choose-more"
  | "review"
  | "pdf-options"
  | "calendar-options"
  | "wallpaper-options";

interface UserGuideTourProps {
  stage: UserGuideStage | null;
  conflictCount: number;
  onClose: () => void;
  onRequestReview: () => void;
}

export function UserGuideTour({
  stage,
  conflictCount,
  onClose,
  onRequestReview,
}: UserGuideTourProps) {
  const [isMobile, setIsMobile] = useState(
    () => !window.matchMedia("(min-width: 1024px)").matches,
  );
  const selectedCount = useTimetableStore((state) => state.selectedIds.length);
  const activeStage =
    stage === "select-first" && selectedCount > 0 ? "choose-more" : stage;
  const activeConflictCount = activeStage === "review" ? conflictCount : 0;

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const updateViewport = () => setIsMobile(!desktopQuery.matches);
    desktopQuery.addEventListener("change", updateViewport);
    return () => desktopQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (!activeStage) return;

    const scope = isMobile ? "mobile" : "desktop";
    let disposed = false;
    const steps: DriveStep[] = (() => {
      switch (activeStage) {
        case "select-first":
          return [
            {
              element: '[data-tour="course-browser"]',
              popover: {
                title: "Explore your subjects",
                description:
                  "Browse all detected subjects. Search or choose a term to narrow the list, then select any course to begin.",
                side: "top",
                align: "start",
                showButtons: ["close"],
              },
              allowPageInteraction: true,
            },
          ];
        case "choose-more":
          return [
            {
              element: '[data-tour="course-grid"]',
              popover: {
                title: "Add more or review",
                description:
                  "Choose any other courses you need. When you’re ready, continue to review your timetable.",
                side: "bottom",
                align: "start",
                nextBtnText: isMobile ? "Open timetable" : "Review timetable",
                onNextClick: onRequestReview,
              },
              allowPageInteraction: true,
            },
          ];
        case "review":
          return [
            {
              element: `[data-tour="${scope}-selected-timetable"]`,
              popover: {
                title: "Review your timetable",
                description:
                  activeConflictCount > 0
                    ? "Your selected exams and study gaps appear here. Next, review your schedule warnings."
                    : "Your selected exams and study gaps appear here. No schedule conflicts were detected.",
                side: isMobile ? "top" : "left",
                align: "center",
              },
            },
            ...(activeConflictCount > 0
              ? [
                  {
                    element: `[data-tour="${scope}-conflict-review"]`,
                    popover: {
                      title: "Check schedule warnings",
                      description: `Review these ${activeConflictCount} warning${activeConflictCount === 1 ? "" : "s"} before exporting. You can adjust your course choices if needed.`,
                      side: "top" as const,
                      align: "center" as const,
                      nextBtnText: "Choose an export",
                    },
                  },
                ]
              : []),
            {
              element: `[data-tour="${scope}-selected-exports"]`,
              popover: {
                title: "Choose an export",
                description:
                  "Pick PDF, calendar, or wallpaper. I’ll guide you through that option next.",
                side: "top",
                align: "end",
                doneBtnText: "Done for now",
              },
              allowPageInteraction: true,
            },
          ];
        case "pdf-options":
          return [
            {
              element: '[data-tour="pdf-download"]',
              popover: {
                title: "Prepare your PDF",
                description:
                  "Personalize the optional details above, then download your timetable.",
                side: "top",
                align: "center",
                showButtons: ["close"],
              },
              allowPageInteraction: true,
            },
          ];
        case "calendar-options":
          return [
            {
              element: '[data-tour="calendar-import"]',
              popover: {
                title: "Add exams to your calendar",
                description:
                  "Download the calendar file to import all exams at once. Google Calendar links are below.",
                side: "top",
                align: "center",
                showButtons: ["close"],
              },
              allowPageInteraction: true,
            },
          ];
        case "wallpaper-options":
          return [
            {
              element: '[data-tour="wallpaper-save"]',
              popover: {
                title: "Save your wallpaper",
                description:
                  "Choose a light or dark style, then save your timetable as a phone wallpaper.",
                side: "top",
                align: "center",
                showButtons: ["close"],
              },
              allowPageInteraction: true,
            },
          ];
      }
    })();

    let iconRoot: Root | undefined;
    const tour = driver({
      animate: true,
      smoothScroll: true,
      showProgress: true,
      allowClose: true,
      allowKeyboardControl: true,
      nextBtnText: "Next",
      prevBtnText: "Back",
      doneBtnText: "Done",
      closeBtnLabel: "Skip guide",
      popoverClass: "examdrop-tour",
      steps,
      onPopoverRender: (popover, { config, index }) => {
        const title =
          index === undefined
            ? undefined
            : config.steps?.[index]?.popover?.title;
        if (!title) return;

        iconRoot?.unmount();
        const iconContainer = document.createElement("span");
        iconContainer.className = "examdrop-tour-step-icon";
        popover.title.replaceChildren(
          iconContainer,
          document.createTextNode(title),
        );

        const StepIcon =
          title.includes("exam") || title.includes("Add more")
            ? Search
            : title.includes("conflict") || title.includes("warning")
              ? AlertTriangle
              : title.includes("calendar")
                ? Calendar
                : title.includes("wallpaper")
                  ? Smartphone
                  : title.includes("PDF") || title.includes("export")
                    ? FileDown
                    : Calendar;
        iconRoot = createRoot(iconContainer);
        iconRoot.render(
          <StepIcon aria-hidden="true" className="h-4 w-4" />,
        );
      },
      onDestroyed: () => {
        iconRoot?.unmount();
        if (!disposed) onClose();
      },
    });

    tour.drive();
    return () => {
      disposed = true;
      tour.destroy();
    };
  }, [activeStage, activeConflictCount, isMobile, onClose, onRequestReview]);

  return null;
}
