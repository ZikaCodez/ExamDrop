import { Search, X } from "lucide-react";
import { useTimetableStore } from "@/store/useTimetableStore";

export function SubjectSearchBar() {
  const { searchQuery, setSearchQuery } = useTimetableStore();

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search courses, days, or rooms"
        aria-label="Search courses, days, or rooms"
        className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pl-10 pr-9 text-sm text-stone-800 placeholder-stone-400 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700">
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
