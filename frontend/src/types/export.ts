export type DeviceOs = "ios" | "android" | "desktop";

export interface PdfThemeConfig {
  theme: "midnight" | "print";
  studentName: string;
  studentId: string;
  showStudyGaps: boolean;
  showRoomCheckboxes: boolean;
}

export interface ConflictWarning {
  type: "hard-clash" | "same-day-double";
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
