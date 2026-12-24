"use client";

import { PHASES, type PlanSession } from "@/lib/study-plan";
import type { Lesson } from "@/types/hsk";

export interface CourseDay {
  /** 1-based */
  n: number;
  date: string;
  sessions: PlanSession[];
}

export function CourseSidebar({
  days,
  lessons,
  completed,
  selected,
  currentDay,
  onSelect,
}: {
  days: CourseDay[];
  lessons: Map<string, Lesson>;
  completed: string[];
  /** -1 = Tổng quan */
  selected: number;
  currentDay: number;
  onSelect: (dayIndex: number) => void;
}) {
  const daysDone = days.filter((d) => d.sessions.every((s) => completed.includes(s.lessonId))).length;
  const pct = days.length ? Math.round((daysDone / days.length) * 100) : 0;
  return (
    <nav aria-label="Khóa học theo ngày" className="space-y-4">
      <div className="px-2">
        <div className="mb-1 flex justify-between text-xs text-stone-600">
          <span>
            Đã học {daysDone}/{days.length} ngày
          </span>
          <span className="font-semibold">{pct}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ khóa học">
          <div className="h-full bg-red-600" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <button
        type="button"
        onClick={() => onSelect(-1)}
        aria-current={selected === -1 ? "true" : undefined}
        className={`w-full rounded-md px-2 py-2 text-left text-sm font-semibold ${selected === -1 ? "bg-red-50 text-red-800" : "text-stone-800 hover:bg-stone-100"}`}
      >
        🗓 Tổng quan & Plan
      </button>
      {PHASES.map((p) => {
        const ds = days.map((d, i) => ({ d, i })).filter(({ d }) => d.sessions[0]?.phase === p.id);
        if (ds.length === 0) return null;
        return (
          <div key={p.id}>
            <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
              Phase {p.id} · {p.title}
            </h3>
            <ul className="space-y-0.5">
              {ds.map(({ d, i }) => {
                const ids = Array.from(new Set(d.sessions.map((s) => s.lessonId)));
                const done = ids.every((id) => completed.includes(id));
                const titles = ids.map((id) => lessons.get(id)?.titleVi ?? id).join(" + ");
                const review = ids.some((id) => lessons.get(id)?.needsReview);
                const active = i === selected;
                return (
                  <li key={d.n}>
                    <button
                      type="button"
                      onClick={() => onSelect(i)}
                      aria-current={active ? "true" : undefined}
                      className={`w-full rounded-md px-2 py-1.5 text-left text-sm ${active ? "bg-red-50 text-red-800" : "text-stone-700 hover:bg-stone-100"}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          {done ? "✓ " : ""}Ngày {d.n}
                        </span>
                        <span className="flex shrink-0 gap-1">
                          {i === currentDay && !done && <span className="rounded bg-red-100 px-1 text-[10px] text-red-800">đang học</span>}
                          {review && <span title="Cần đối chiếu với PDF" className="rounded bg-amber-100 px-1 text-[10px] text-amber-800">review</span>}
                        </span>
                      </span>
                      <span className="block truncate text-xs text-stone-500">{titles}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
