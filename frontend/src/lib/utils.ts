import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BuildingType, TermNumber } from "@/types/exam";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TERM_COLORS: Record<TermNumber, string> = {
  1: "border-emerald-200 bg-emerald-50 text-emerald-900",
  2: "border-emerald-200 bg-emerald-50 text-emerald-900",
  3: "border-emerald-200 bg-emerald-50 text-emerald-900",
  4: "border-emerald-200 bg-emerald-50 text-emerald-900",
  5: "border-emerald-200 bg-emerald-50 text-emerald-900",
  6: "border-emerald-200 bg-emerald-50 text-emerald-900",
  7: "border-emerald-200 bg-emerald-50 text-emerald-900",
  8: "border-emerald-200 bg-emerald-50 text-emerald-900",
};

export function classifyBuilding(
  rooms: string[],
  engineeringRooms: string[],
): BuildingType {
  if (rooms.length === 0) return "CCIT";

  const engSet = new Set(engineeringRooms.map((r) => r.trim().toUpperCase()));
  let engCount = 0;
  let ccitCount = 0;

  for (const room of rooms) {
    const clean = room.replace(/[^A-Z0-9]/gi, "").toUpperCase();
    if (engSet.has(clean)) {
      engCount++;
    } else {
      ccitCount++;
    }
  }

  if (engCount > 0 && ccitCount > 0) return "Mixed";
  if (engCount > 0) return "Engineering";
  return "CCIT";
}

export function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|MicroMessenger|Snapchat/i.test(
    ua,
  );
}
