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

  setSchedule: (
    schedule: ParsedSchedule,
    options?: { preserveSelections?: boolean },
  ) => void;
  clearSchedule: () => void;
  toggleExam: (id: string) => void;
  selectMany: (ids: string[]) => void;
  deselectMany: (ids: string[]) => void;
  setSelectedIds: (ids: string[]) => void;
  clearSelected: () => void;
  setActiveTerm: (term: TermNumber | "ALL") => void;
  setSearchQuery: (q: string) => void;
  updateExam: (id: string, patch: Partial<ExamEntry>) => void;
  deleteExam: (id: string) => void;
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
        icsReminders: { dayBefore: true, hourBefore: true },
      },

      setSchedule: (schedule, options) =>
        set((state) => {
          const validIds = new Set(schedule.exams.map((e) => e.id));
          return {
            schedule,
            selectedIds: options?.preserveSelections
              ? state.selectedIds.filter((id) => validIds.has(id))
              : [],
            activeTerm: "ALL",
            searchQuery: "",
          };
        }),

      clearSchedule: () => set({ schedule: null, selectedIds: [] }),

      toggleExam: (id) =>
        set((state) => ({
          selectedIds: state.selectedIds.includes(id)
            ? state.selectedIds.filter((item) => item !== id)
            : [...state.selectedIds, id],
        })),

      selectMany: (ids) =>
        set((state) => ({
          selectedIds: Array.from(new Set([...state.selectedIds, ...ids])),
        })),

      deselectMany: (ids) =>
        set((state) => {
          const remove = new Set(ids);
          return {
            selectedIds: state.selectedIds.filter((id) => !remove.has(id)),
          };
        }),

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

      deleteExam: (id) =>
        set((state) => {
          if (!state.schedule) return state;
          return {
            schedule: {
              ...state.schedule,
              exams: state.schedule.exams.filter((ex) => ex.id !== id),
            },
            selectedIds: state.selectedIds.filter((selected) => selected !== id),
          };
        }),

      addCustomExam: (exam) =>
        set((state) => {
          if (!state.schedule) return state;
          if (state.schedule.exams.some((e) => e.id === exam.id)) {
            return state;
          }
          return {
            schedule: {
              ...state.schedule,
              exams: [...state.schedule.exams, exam],
            },
            selectedIds: [...state.selectedIds, exam.id],
          };
        }),

      setPdfConfig: (patch) =>
        set((state) => ({
          pdfConfig: { ...state.pdfConfig, ...patch },
        })),
    }),
    {
      name: "examdrop-storage-v1",
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<TimetableState>;
        return {
          ...current,
          ...saved,
          pdfConfig: {
            ...current.pdfConfig,
            ...(saved.pdfConfig ?? {}),
            icsReminders: {
              ...current.pdfConfig.icsReminders,
              ...(saved.pdfConfig?.icsReminders ?? {}),
            },
          },
        };
      },
    },
  ),
);
