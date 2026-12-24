export type DeviceOs = "ios" | "android" | "desktop";

export interface PdfThemeConfig {
  theme: "midnight" | "print";
  studentName: string;
  studentId: string;
  showStudyGaps: boolean;
  showRoomCheckboxes: boolean;
  icsReminders: {
    dayBefore: boolean;
    hourBefore: boolean;
  };
}

export type ConflictType =
  | "hard-clash"
  | "tight-turnaround"
  | "same-day-double";

export interface ConflictWarning {
  type: ConflictType;
  dateIso: string;
  slot?: string;
  examIds: string[];
  message: string;
}

export interface StudyGap {
  days: number;
  label: string;
  tone: "danger" | "warn" | "good";
}
