import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BuildingType, TermNumber } from "@/types/exam";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const TERM_COLORS: Record<TermNumber, string> = {
  1: "border-emerald-300 bg-emerald-50 text-emerald-900",
  2: "border-sky-300 bg-sky-50 text-sky-900",
  3: "border-violet-300 bg-violet-50 text-violet-900",
  4: "border-amber-300 bg-amber-50 text-amber-900",
  5: "border-rose-300 bg-rose-50 text-rose-900",
  6: "border-teal-300 bg-teal-50 text-teal-900",
  7: "border-indigo-300 bg-indigo-50 text-indigo-900",
  8: "border-cyan-300 bg-cyan-50 text-cyan-900",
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
