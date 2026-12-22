import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ExamEntry, ParsedSchedule, TermNumber } from "@/types/exam";
import type { PdfThemeConfig } from "@/types/export";
import { classifyBuilding } from "@/lib/utils";

interface TimetableState {
  schedule: ParsedSchedule | null;
  selectedIds: string[];
  activeTerm: TermNumber | "ALL";
  searchQuery: string;
  pdfConfig: PdfThemeConfig;

  setSchedule: (schedule: ParsedSchedule) => void;
  clearSchedule: () => void;
  toggleExam: (id: string) => void;
  setSelectedIds: (ids: string[]) => void;
  clearSelected: () => void;
  setActiveTerm: (term: TermNumber | "ALL") => void;
  setSearchQuery: (q: string) => void;
  updateExam: (id: string, patch: Partial<ExamEntry>) => void;
  addCustomExam: (exam: ExamEntry) => void;
  setPdfConfig: (patch: Partial<PdfThemeConfig>) => void;
}

export const useTimetableStore = create<TimetableState>()(
  persist(
    (set) => ({
      schedule: null,
      selectedIds: [],
      activeTerm: "ALL",
      searchQuery: "",
      pdfConfig: {
        theme: "midnight",
        studentName: "",
        studentId: "",
        showStudyGaps: true,
        showRoomCheckboxes: true,
      },

      setSchedule: (schedule) =>
        set({
          schedule,
          selectedIds: [],
          activeTerm: "ALL",
          searchQuery: "",
        }),

      clearSchedule: () => set({ schedule: null, selectedIds: [] }),

      toggleExam: (id) =>
        set((state) => ({
          selectedIds: state.selectedIds.includes(id)
            ? state.selectedIds.filter((item) => item !== id)
            : [...state.selectedIds, id],
        })),

      setSelectedIds: (ids) => set({ selectedIds: ids }),
      clearSelected: () => set({ selectedIds: [] }),
      setActiveTerm: (activeTerm) => set({ activeTerm }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      updateExam: (id, patch) =>
        set((state) => {
          if (!state.schedule) return state;
          const engRooms = state.schedule.engineeringRooms;
          const exams = state.schedule.exams.map((ex) => {
            if (ex.id !== id) return ex;
            const updated = { ...ex, ...patch };
            if (patch.rooms) {
              updated.building = classifyBuilding(patch.rooms, engRooms);
            }
            return updated;
          });
          return { schedule: { ...state.schedule, exams } };
        }),

      addCustomExam: (exam) =>
        set((state) => {
          if (!state.schedule) return state;
          return {
            schedule: {
              ...state.schedule,
              exams: [...state.schedule.exams, exam],
            },
            selectedIds: [...state.selectedIds, exam.id],
          };
        }),

      setPdfConfig: (patch) =>
        set((state) => ({ pdfConfig: { ...state.pdfConfig, ...patch } })),
    }),
    {
      name: "examdrop-storage-v1",
    },
  ),
);
