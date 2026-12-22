import { useMemo } from "react";
import type { DeviceOs } from "@/types/export";

export function useDeviceOs(): DeviceOs {
  return useMemo(() => {
    if (typeof navigator === "undefined") return "desktop";
    const ua = navigator.userAgent;
    if (
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    ) {
      return "ios";
    }
    if (/Android/i.test(ua)) {
      return "android";
    }
    return "desktop";
  }, []);
}
