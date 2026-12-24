const CAIRO_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Africa/Cairo",
  hour12: false,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

function cairoParts(utcMs: number) {
  const parts = CAIRO_FORMATTER.formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const hour = get("hour") % 24;
  return Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    hour,
    get("minute"),
  );
}

/**
 * Converts a Cairo wall-clock exam time to a UTC epoch, accounting for
 * Egypt's daylight saving (EEST, UTC+3) without hardcoding a fixed offset.
 */
export function cairoWallTimeToEpoch(dateIso: string, time24: string): number {
  const guess = Date.parse(`${dateIso}T${time24}:00Z`);
  const offset = cairoParts(guess) - guess;
  const epoch = guess - offset;
  // Refine once for times close to a DST transition boundary.
  const refinedOffset = cairoParts(epoch) - epoch;
  return guess - refinedOffset;
}

export function getExamDaysLeft(
  dateIso: string,
  time24: string,
  nowMs: number,
): number | null {
  const target = cairoWallTimeToEpoch(dateIso, time24);
  if (target <= nowMs) return null;
  return Math.floor((target - nowMs) / 86_400_000);
}
