import { useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Calendar, FileDown, Search } from "lucide-react";
import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";

interface UserGuideTourProps {
  open: boolean;
  onClose: () => void;
}

export function UserGuideTour({ open, onClose }: UserGuideTourProps) {
  useEffect(() => {
    if (!open) return;

    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    let disposed = false;
    const steps: DriveStep[] = [
      {
        element: '[data-tour="first-course"]',
        popover: {
          title: "Choose your exams",
          description:
            "Click this course to add it. Search or filter by term to find your other exams.",
          side: "bottom",
          align: "start",
          nextBtnText: "Next",
        },
        advanceOn: "click",
        allowPageInteraction: true,
      },
      ...(isDesktop
        ? [
            {
              element: '[data-tour="selected-timetable"]',
              popover: {
                title: "Review your timetable",
                description:
                  "Your selected exams appear here, with conflicts and study gaps.",
                side: "left" as const,
                align: "center" as const,
              },
            },
            {
              element: '[data-tour="selected-exports"]',
              popover: {
                title: "Make it yours",
                description:
                  "Generate a PDF, sync your exams to a calendar, or save a wallpaper.",
                side: "top" as const,
                align: "end" as const,
              },
            },
          ]
        : [
            {
              element: '[data-tour="mobile-guide-actions"]',
              popover: {
                title: "Review and export",
                description:
                  "After this guide, tap the selected count to review your timetable, or use Sync and PDF to export it.",
                side: "top" as const,
                align: "center" as const,
              },
            },
          ]),
    ];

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
          title === "Choose your exams"
            ? Search
            : title === "Review your timetable"
              ? Calendar
              : FileDown;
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
  }, [open, onClose]);

  return null;
}
