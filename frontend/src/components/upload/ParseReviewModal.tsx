import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { TermNumber } from "@/types/exam";
import { useTimetableStore } from "@/store/useTimetableStore";
import { normalizeSlotTime } from "@/lib/pdf-parser/dateResolver";
import { classifyBuilding } from "@/lib/utils";
import { Modal } from "@/components/ui/Modal";

interface ParseReviewModalProps {
  open: boolean;
  onClose: () => void;
}

function slotLabel(time24: string): string {
  const [h, m] = time24.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function ParseReviewModal({ open, onClose }: ParseReviewModalProps) {
  const { schedule, addCustomExam, updateExam, deleteExam } =
    useTimetableStore();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [term, setTerm] = useState<TermNumber>(5);
  const [dateIso, setDateIso] = useState("");
  const [slot, setSlot] = useState("09:00");
  const [roomsInput, setRoomsInput] = useState("201");

  const defaults = useMemo(() => {
    const defaultDate = schedule?.exams[0]?.dateIso ?? "2027-01-06";
    const slots = Array.from(
      new Set(schedule?.exams.map((e) => e.startTime24) ?? []),
    ).sort();
    return {
      date: defaultDate,
      slots: slots.length > 0 ? slots : ["09:00", "11:30", "14:00"],
    };
  }, [schedule]);

  if (!open || !schedule) return null;

  const reviewItems = schedule.exams.filter((e) => e.confidence === "review");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      toast.error("Enter both course code and course name.");
      return;
    }
    if (!dateIso || Number.isNaN(Date.parse(dateIso))) {
      toast.error("Choose a valid exam date.");
      return;
    }

    const rooms = roomsInput
      .split(/[\s,-]+/)
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean);
    const timeInfo = normalizeSlotTime(slot, schedule.durationMinutes);
    const d = new Date(`${dateIso}T12:00:00`);
    const dayStr = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayLabel = `${dayStr} ${d.getDate()}/${d.getMonth() + 1}`;
    const cleanCode = code.trim().toUpperCase();
    const id = `${dateIso}_${timeInfo.startTime24.replace(":", "")}_${cleanCode}`;

    if (
      schedule.exams.some(
        (exam) =>
          exam.id === id ||
          (exam.courseCode === cleanCode &&
            exam.dateIso === dateIso &&
            exam.startTime24 === timeInfo.startTime24),
      )
    ) {
      toast.error(`${cleanCode} is already on this date and time.`);
      return;
    }

    addCustomExam({
      id,
      term,
      courseCode: cleanCode,
      courseName: name.trim(),
      dateIso,
      dayLabel,
      ...timeInfo,
      rooms,
      building: classifyBuilding(rooms, schedule.engineeringRooms),
      confidence: "high",
    });

    toast.success(`Added ${cleanCode} to your timetable!`);
    setCode("");
    setName("");
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add custom subject / edit rooms"
      maxWidthClass="max-w-xl">
      <form onSubmit={handleAdd} className="mt-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
          Add an exam
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            aria-label="Course code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Code (e.g. CCS3401)"
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10"
          />
          <input
            aria-label="Course name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Course Name"
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/10 sm:col-span-2"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <select
            aria-label="Term"
            value={term}
            onChange={(e) => setTerm(Number(e.target.value) as TermNumber)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((t) => (
              <option key={t} value={t}>
                Term {t}
              </option>
            ))}
          </select>
          <input
            aria-label="Exam date"
            type="date"
            value={dateIso || defaults.date}
            onChange={(e) => setDateIso(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700"
          />
          <select
            aria-label="Exam slot"
            value={slot}
            onChange={(e) => setSlot(e.target.value)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700">
            {defaults.slots.map((s) => (
              <option key={s} value={s}>
                {slotLabel(s)}
              </option>
            ))}
          </select>
          <input
            aria-label="Rooms"
            value={roomsInput}
            onChange={(e) => setRoomsInput(e.target.value)}
            placeholder="Rooms (201, 202)"
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-emerald-700"
          />
        </div>
        <button
          type="submit"
          className="primary-action inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900">
          <Plus className="h-4 w-4" /> Add & Select Exam
        </button>
      </form>

      {reviewItems.length > 0 && (
        <div className="mt-6 space-y-2 border-t border-stone-100 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
            Check parsed entries ({reviewItems.length})
          </p>
          {reviewItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs text-stone-700">
              <div>
                <span className="font-semibold text-stone-800">
                  {item.courseCode}
                </span>{" "}
                — {item.courseName}
                <div className="text-stone-500">
                  {item.dayLabel} · {item.timeLabel12h}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  aria-label={`Rooms for ${item.courseCode}`}
                  defaultValue={item.rooms.join(", ")}
                  onBlur={(e) => {
                    const rooms = e.target.value
                      .split(/[\s,-]+/)
                      .map((r) => r.trim().toUpperCase())
                      .filter(Boolean);
                    updateExam(item.id, { rooms, confidence: "high" });
                  }}
                  placeholder="Edit rooms"
                  className="w-32 rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-800"
                />
                <button
                  type="button"
                  onClick={() => {
                    deleteExam(item.id);
                    toast(`Removed ${item.courseCode}`);
                  }}
                  aria-label={`Delete ${item.courseCode}`}
                  title="Delete parsed exam"
                  className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <details className="mt-5 border-t border-stone-100 pt-4 text-xs">
        <summary className="cursor-pointer font-semibold uppercase tracking-wider text-stone-500">
          Remove any parsed exam ({schedule.exams.length})
        </summary>
        <div className="mt-3 max-h-60 space-y-1 overflow-y-auto pr-1">
          {schedule.exams.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 px-3 py-1.5">
              <span className="truncate text-stone-700">
                <strong>{item.courseCode}</strong> · {item.dayLabel} ·{" "}
                {item.timeLabel12h}
              </span>
              <button
                type="button"
                onClick={() => {
                  deleteExam(item.id);
                  toast(`Removed ${item.courseCode}`);
                }}
                aria-label={`Delete ${item.courseCode}`}
                className="shrink-0 rounded p-1 text-rose-700 hover:bg-rose-50">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </details>
    </Modal>
  );
}
