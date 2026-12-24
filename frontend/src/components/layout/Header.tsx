import {
  BookOpen,
  Calendar,
  Edit3,
  Ellipsis,
  Moon,
  RotateCcw,
  Share2,
  Sun,
} from 'lucide-react';
import { Copy } from 'lucide-react';
import { Menu } from '@base-ui/react/menu';
import { toast } from 'sonner';
import { useTimetableStore } from '@/store/useTimetableStore';
import { encodeSelectedIds } from '@/lib/shareCodec';

interface HeaderProps {
  onOpenReview: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onOpenGuide: () => void;
  onCopyText: () => void;
}

export function Header({
  onOpenReview,
  onOpenGuide,
  onCopyText,
  theme,
  onToggleTheme,
}: HeaderProps) {
  const { schedule, selectedIds, clearSchedule } = useTimetableStore();

  const handleShare = async () => {
    if (selectedIds.length === 0) {
      toast.info('Select at least one subject to share your timetable link.');
      return;
    }
    const encoded = encodeSelectedIds(selectedIds, schedule?.title);
    const url = `${window.location.origin}${window.location.pathname}#s=${encoded}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Shareable timetable link copied! Send it to your friends.');
    } catch {
      window.location.hash = `s=${encoded}`;
      toast.success('Link updated in address bar — copy and share!');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-360 items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-800 text-white">
            <Calendar className="h-5 w-5 stroke-[2.4]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-stone-900">ExamDrop</span>
            </div>
            <p className="max-w-50 truncate text-xs text-stone-500 sm:max-w-md">
              {schedule?.title ? (
                schedule.title
              ) : (
                <>a <a
                  href="https://tech-team.live"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2 hover:text-emerald-700"
                >Tech Team</a> Project</>
              )}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            aria-pressed={theme === "dark"}
            title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-600 transition hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </button>
          {schedule && (
            <Menu.Root>
              <Menu.Trigger
                aria-label="Open actions"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-xs font-medium text-stone-700 transition hover:border-stone-300 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40"
              >
                <Ellipsis className="h-4 w-4" />
                Actions
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner align="end" sideOffset={8} className="z-50">
                  <Menu.Popup className="min-w-44 rounded-lg border border-stone-200 bg-white p-1 text-stone-800 shadow-lg outline-none">
                    <Menu.Item
                      onClick={onOpenReview}
                      className="flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-700 outline-none data-highlighted:bg-stone-50 data-highlighted:text-stone-900"
                    >
                      <Edit3 className="h-4 w-4 text-emerald-800" />
                      Edit
                    </Menu.Item>
                    <Menu.Item
                      onClick={onOpenGuide}
                      className="flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-700 outline-none data-highlighted:bg-stone-50 data-highlighted:text-stone-900"
                    >
                      <BookOpen className="h-4 w-4 text-emerald-800" />
                      Show guide
                    </Menu.Item>
                    <Menu.Item
                      onClick={() => void handleShare()}
                      className="flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-700 outline-none data-highlighted:bg-stone-50 data-highlighted:text-stone-900"
                    >
                      <Share2 className="h-4 w-4 text-emerald-800" />
                      Share
                    </Menu.Item>
                    <Menu.Item
                      onClick={onCopyText}
                      disabled={selectedIds.length === 0}
                      className="flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-stone-700 outline-none data-highlighted:bg-stone-50 data-highlighted:text-stone-900 data-disabled:opacity-40"
                    >
                      <Copy className="h-4 w-4 text-emerald-800" />
                      Copy text timetable
                    </Menu.Item>
                    <Menu.Separator className="my-1 h-px bg-stone-100" />
                    <Menu.Item
                      onClick={clearSchedule}
                      className="flex cursor-default items-center gap-2 rounded-md px-3 py-2 text-sm text-rose-700 outline-none data-highlighted:bg-rose-50 data-highlighted:text-rose-800"
                    >
                      <RotateCcw className="h-4 w-4" />
                      New PDF
                    </Menu.Item>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          )}
        </div>
      </div>
    </header>
  );
}