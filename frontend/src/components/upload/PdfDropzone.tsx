import { useRef, useState } from 'react';
import { Calendar, FileText, Loader2, Search, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ParsedSchedule } from '@/types/exam';
import { usePdfUpload } from '@/hooks/usePdfUpload';

interface PdfDropzoneProps {
  hasPendingShare?: boolean;
  sharedTitle?: string;
  onUploadSuccess: (schedule: ParsedSchedule) => void;
}

export function PdfDropzone({
  hasPendingShare = false,
  sharedTitle,
  onUploadSuccess,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { isExtracting, progress, detail, uploadPdf, cancel } = usePdfUpload();

  const onFileSelected = async (file?: File) => {
    if (file && !isExtracting) {
      const schedule = await uploadPdf(file);
      if (schedule) onUploadSuccess(schedule);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-12 text-center sm:py-20">
      <div className="mb-5 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-emerald-800">
        <FileText className="h-4 w-4" />
        EXAM SCHEDULE PLANNER
      </div>

      <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-stone-900 sm:text-5xl">
        Your exam schedule,<br className="hidden sm:block" /> made simple.
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-stone-600 sm:text-base">
        Upload your schedule, choose your exams, and keep every date in one clear timeline.
      </p>

      <section
        aria-labelledby="quick-guide-title"
        className="mt-7 w-full max-w-3xl text-left"
      >
        <h2
          id="quick-guide-title"
          className="mb-3 text-sm font-semibold text-stone-800"
        >
          Get started in 3 steps
        </h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          <li className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <Upload aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              <p className="text-sm font-semibold text-stone-800">1. Upload</p>
            </div>
            <p className="mt-1 text-xs leading-5 text-stone-600">
              Choose your exam schedule PDF below.
            </p>
          </li>
          <li className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <Search aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              <p className="text-sm font-semibold text-stone-800">
                2. Choose exams
              </p>
            </div>
            <p className="mt-1 text-xs leading-5 text-stone-600">
              Search or filter by term, then select your courses.
            </p>
          </li>
          <li className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <Calendar aria-hidden="true" className="h-4 w-4 text-emerald-800" />
              <p className="text-sm font-semibold text-stone-800">
                3. Make a plan
              </p>
            </div>
            <p className="mt-1 text-xs leading-5 text-stone-600">
              Review your timetable, then export or share it.
            </p>
          </li>
        </ol>
        <p className="mt-3 rounded-lg border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
          <span className="font-semibold text-stone-800">
            Currently supported:
          </span>{" "}
          CCIT — Abu Qir Branch
        </p>
      </section>

      {hasPendingShare && (
        <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-900">
          Shared timetable link detected{sharedTitle ? ` (${sharedTitle})` : ""} — upload the matching exam schedule PDF below to auto-select your friend's subjects.
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isExtracting) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!isExtracting) void onFileSelected(e.dataTransfer.files?.[0]);
        }}
        onClick={() => !isExtracting && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !isExtracting) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        role="button"
        tabIndex={isExtracting ? -1 : 0}
        aria-label="Upload an exam schedule PDF"
        aria-disabled={isExtracting}
        className={cn(
          'mt-9 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed p-10 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40 focus-visible:ring-offset-2 sm:p-14',
          isExtracting
            ? 'cursor-wait border-emerald-500 bg-white'
            : dragging
              ? 'cursor-pointer scale-[1.01] border-emerald-600 bg-emerald-50'
              : 'cursor-pointer border-stone-300 bg-white hover:border-emerald-600 hover:bg-stone-50'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => onFileSelected(e.target.files?.[0])}
        />

        {isExtracting ? (
          <div className="flex w-full max-w-sm flex-col items-center space-y-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200">
              <Loader2 className="h-7 w-7 animate-spin" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-semibold tracking-tight text-stone-900">
                Extracting Timetable
              </p>
              <p className="text-xs text-stone-500">{detail || 'Parsing schedule grid…'}</p>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
              <div
                className="h-full rounded-full bg-emerald-700 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="font-mono text-[11px] font-semibold text-emerald-800">
              {Math.round(progress)}%
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cancel();
              }}
              onKeyDown={(e) => e.stopPropagation()}
              className="mt-1 inline-flex items-center gap-1 rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/40"
            >
              <X className="h-3.5 w-3.5" /> Cancel extraction
            </button>
          </div>
        ) : (
          <>
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-800 ring-1 ring-emerald-100">
              <Upload className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-stone-800">
              <span className="text-stone-800">Drop your PDF here, or </span><span className="text-emerald-800 underline underline-offset-4">browse</span>
            </p>
            <p className="mt-1.5 text-xs text-stone-500">
              100% browser-side extraction · Supports both text PDFs and scanned schedules
            </p>
          </>
        )}
      </div>
    </section>
  );
}