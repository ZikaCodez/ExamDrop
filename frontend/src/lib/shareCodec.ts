import LZString from "lz-string";

export interface SharedSelection {
  ids: string[];
  title?: string;
}

export function encodeSelectedIds(
  ids: string[],
  scheduleTitle?: string,
): string {
  const unique = Array.from(new Set(ids));
  const payload: SharedSelection = { ids: unique, title: scheduleTitle };
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function decodeSharedSelection(hash: string): SharedSelection | null {
  try {
    const match = hash.match(/s=([^&]+)/);
    if (!match?.[1]) return null;
    const raw = LZString.decompressFromEncodedURIComponent(match[1]);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    // v1 links encoded a plain array of IDs.
    if (Array.isArray(parsed)) {
      return {
        ids: parsed.filter((item): item is string => typeof item === "string"),
      };
    }
    if (parsed && typeof parsed === "object" && "ids" in parsed) {
      const ids = (parsed as SharedSelection).ids;
      const title = (parsed as SharedSelection).title;
      if (!Array.isArray(ids)) return null;
      return {
        ids: ids.filter((item): item is string => typeof item === "string"),
        title: typeof title === "string" ? title : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function decodeSelectedIds(hash: string): string[] | null {
  return decodeSharedSelection(hash)?.ids ?? null;
}
