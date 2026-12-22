import LZString from "lz-string";

export function encodeSelectedIds(ids: string[]): string {
  const unique = Array.from(new Set(ids));
  return LZString.compressToEncodedURIComponent(JSON.stringify(unique));
}

export function decodeSelectedIds(hash: string): string[] | null {
  try {
    const match = hash.match(/s=([^&]+)/);
    if (!match?.[1]) return null;
    const raw = LZString.decompressFromEncodedURIComponent(match[1]);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return null;
  }
}
