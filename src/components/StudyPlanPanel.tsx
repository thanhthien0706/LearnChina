"use client";

import { useMemo, useState } from "react";
import type { HskLevelData, TabId } from "@/types/hsk";
import type { Progress } from "@/lib/progress";
import {
  PHASES,
  SKILLS,
  defaultSettings,
  dueCards,
  generateSchedule,
  gradeCard,
  skillTotals,
  toDateStr,
  weakSkills,
  type Grade,
  type SrsCard,
  type Skill,
  type StudyPlanSettings,
} from "@/lib/study-plan";
import { AudioPlayer } from "@/components/AudioPlayer";

interface Props {
  data: HskLevelData;
  progress: Progress;
  onSavePlan: (s: StudyPlanSettings) => void;
  onGrade: (card: SrsCard) => void;
  onOpenLesson: (lessonId: string, tab: TabId) => void;
}

const GRADES: { g: Grade; label: string; cls: string }[] = [
  { g: 0, label: "Quên", cls: "bg-red-700" },
  { g: 1, label: "Khó", cls: "bg-amber-600" },
  { g: 2, label: "Tốt", cls: "bg-green-700" },
  { g: 3, label: "Dễ", cls: "bg-sky-700" },
];

export function StudyPlanPanel({ data, progress, onSavePlan, onGrade, onOpenLesson }: Props) {
  const [today] = useState(() => toDateStr(new Date()));
  const settings = progress.studyPlan ?? defaultSettings(data.level, today);
  const [draft, setDraft] = useState<{ minutes: number }>({ minutes: settings.minutesPerDay });
  const [revealed, setRevealed] = useState(false);

  const lessonById = useMemo(() => new Map(data.lessons.map((l) => [l.id, l])), [data]);
  const schedule = useMemo(() => generateSchedule(data, settings), [data, settings]);
  const completed = settings.completedLessons;
  // "Ngày N" chỉ là thứ tự các buổi học trong khóa (không gắn lịch cụ thể)
  const courseDays = useMemo(() => {
    const byDate = new Map<string, typeof schedule>();
    for (const s of schedule) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
    return Array.from(byDate.values());
  }, [schedule]);
  const isDayDone = (d: typeof schedule) => d.every((s) => completed.includes(s.lessonId));
  const daysDone = courseDays.filter(isDayDone).length;
  const nextDayIdx = courseDays.findIndex((d) => !isDayDone(d));
  const queue = nextDayIdx === -1 ? [] : courseDays[nextDayIdx].filter((s) => !completed.includes(s.lessonId));
  const due = dueCards(progress.srs, today);
  const card = due[0];

  const itemLookup = useMemo(() => {
    const m = new Map<string, { hanzi: string; pinyin: string; vi: string }>();
    for (const l of data.lessons) for (const v of l.vocabulary) m.set(v.id, v);
    return m;
  }, [data]);

  const totals = useMemo(() => skillTotals(data), [data]);
  const done = Object.fromEntries(SKILLS.map((s) => [s.id, Object.keys(progress.skillSeen[s.id] ?? {}).length])) as Record<Skill, number>;
  const weak = weakSkills(done, totals);
  const phaseStats = PHASES.map((p) => {
    const ss = schedule.filter((x) => x.phase === p.id);
    const lessonIds = Array.from(new Set(ss.map((x) => x.lessonId)));
    return {
      p,
      total: lessonIds.length,
      done: lessonIds.filter((id) => completed.includes(id)).length,
    };
  });
  const allLessons = new Set(schedule.map((x) => x.lessonId));
  const overall = allLessons.size ? Math.round((Array.from(allLessons).filter((id) => completed.includes(id)).length / allLessons.size) * 100) : 0;

  function regenerate() {
    onSavePlan({ ...settings, minutesPerDay: draft.minutes, weakSkills: weak });
  }
  function toggleDone(lessonId: string) {
    const next = completed.includes(lessonId) ? completed.filter((x) => x !== lessonId) : [...completed, lessonId];
    onSavePlan({ ...settings, completedLessons: next, weakSkills: weak });
  }
  function grade(g: Grade) {
    if (!card) return;
    onGrade(gradeCard(card, g, today));
    setRevealed(false);
  }

  const cur = card ? itemLookup.get(card.itemId) : undefined;
  const dueCount = Object.values(progress.srs).filter((c) => c.dueDate <= today).length;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white p-4" aria-label="Tiến độ học hiện tại">
        <h2 className="mb-3 text-lg font-semibold">Tiến độ học hiện tại</h2>
        <div className="mb-1 flex justify-between text-sm">
          <span>
            {daysDone}/{courseDays.length} ngày · {Array.from(allLessons).filter((id) => completed.includes(id)).length}/{allLessons.size} bài
          </span>
          <span className="font-semibold">{overall}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded bg-stone-200" role="progressbar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100} aria-label="Tiến độ khóa học">
          <div className="h-full bg-red-600" style={{ width: `${overall}%` }} />
        </div>
        {nextDayIdx === -1 ? (
          <p className="mt-3 text-sm text-green-800">🎉 Bạn đã hoàn thành toàn bộ khóa học hiện có.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-stone-700">
              Đang học: <strong>Ngày {nextDayIdx + 1}</strong> · {Array.from(new Set(queue.map((s) => lessonById.get(s.lessonId)?.titleVi ?? s.lessonId))).join(" + ")}
            </p>
            <button type="button" onClick={() => onOpenLesson(queue[0].lessonId, "read")} className="rounded-lg bg-red-700 px-4 py-2 text-sm text-white hover:bg-red-800">
              Học tiếp
            </button>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4" aria-label="Thiết lập lộ trình">
        <h2 className="mb-3 text-lg font-semibold">Lộ trình {data.title}</h2>
        <form
          className="flex flex-wrap items-end gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            regenerate();
          }}
        >
          <label className="text-sm">
            <span className="block text-stone-500">Thời lượng mỗi “Ngày” học</span>
            <select value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: Number(e.target.value) })} className="rounded-lg border border-stone-300 bg-white px-2 py-1.5">
              {[15, 20, 30, 45, 60, 90].map((m) => (
                <option key={m} value={m}>
                  {m} phút
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-lg bg-red-700 px-4 py-2 text-white hover:bg-red-800">
            {progress.studyPlan ? "Tạo lại plan" : "Tạo plan"}
          </button>
        </form>
        <p className="mt-3 text-sm text-stone-600">
          Khóa học gồm {courseDays.length} ngày ({schedule.length} phiên học), mỗi ngày ~{settings.minutesPerDay} phút. Bạn tự chọn học lúc nào.
          {!progress.studyPlan && " · (đang dùng cài đặt mặc định — bấm “Tạo plan” để lưu)"}
        </p>
        <p className="mt-1 text-xs text-stone-400">“Tạo lại plan” giữ nguyên các bài đã đánh dấu hoàn thành và thẻ SRS.</p>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4" aria-label="Việc cần làm tiếp theo">
        <h2 className="mb-3 text-lg font-semibold">Bài tiếp theo — Today Queue</h2>
        {queue.length === 0 ? (
          <p className="text-stone-600">Bạn đã hoàn thành toàn bộ lộ trình hiện có. Hãy ôn thẻ SRS và làm lại đề thi.</p>
        ) : (
          <ul className="space-y-2">
            {queue.map((x) => {
              const l = lessonById.get(x.lessonId);
              if (!l) return null;
              const tab: TabId = l.kind === "practice" || l.kind === "exam" ? "practice" : "read";
              return (
                <li key={`${x.lessonId}-${x.part}`} className="flex flex-wrap items-center gap-3 rounded-lg bg-stone-50 px-3 py-2">
                  <input type="checkbox" checked={completed.includes(x.lessonId)} onChange={() => toggleDone(x.lessonId)} aria-label={`Đánh dấu hoàn thành bài ${l.titleVi}`} />
                  <span className="flex-1">
                    <span className="font-medium">
                      Bài {l.lessonNumber}: {l.titleVi}
                    </span>
                    <span className="ml-2 text-xs text-stone-500">
                      ~{x.minutes} phút{x.parts > 1 ? ` · phần ${x.part}/${x.parts}` : ""} · Phase {x.phase}
                    </span>
                  </span>
                  <button type="button" onClick={() => onOpenLesson(l.id, tab)} className="rounded-lg bg-stone-800 px-3 py-1 text-sm text-white">
                    Học ngay
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {weak.length > 0 && (
          <p className="mt-3 text-sm text-amber-800">
            Kỹ năng cần tập thêm: <strong>{weak.map((w) => SKILLS.find((s) => s.id === w)?.label).join(", ")}</strong> — dành 5 phút cuối buổi cho kỹ năng này.
          </p>
        )}

        <div className="mt-5 border-t border-stone-200 pt-4">
          <h3 className="mb-2 font-semibold">
            Ôn tập SRS <span className="text-sm font-normal text-stone-500">({dueCount} thẻ đến hạn)</span>
          </h3>
          {!card ? (
            <p className="text-sm text-stone-600">
              {Object.keys(progress.srs).length === 0 ? "Chưa có thẻ nào — thẻ được tạo khi bạn học từ vựng/mẫu câu ở tab Đọc." : "Hiện không còn thẻ đến hạn."}
            </p>
          ) : (
            <div className="space-y-3 rounded-xl border border-stone-200 p-4 text-center">
              {cur ? (
                <>
                  <div className="text-4xl">{cur.hanzi}</div>
                  <AudioPlayer text={cur.hanzi} compact showSpeed={false} />
                  {revealed ? (
                    <div>
                      <div className="text-red-700">{cur.pinyin}</div>
                      <div>{cur.vi}</div>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setRevealed(true)} className="rounded-lg border border-stone-300 px-4 py-1.5">
                      Hiện đáp án
                    </button>
                  )}
                  {revealed && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {GRADES.map((g) => (
                        <button key={g.g} type="button" onClick={() => grade(g.g)} className={`rounded-lg px-4 py-1.5 text-white ${g.cls}`}>
                          {g.label}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-stone-500">Không tìm thấy nội dung thẻ {card.itemId}.</p>
              )}
              <p className="text-xs text-stone-400">Còn {due.length} thẻ trong lượt ôn này (Quên = ôn lại hôm nay).</p>
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4" aria-label="Tiến độ theo kỹ năng">
        <h2 className="mb-3 text-lg font-semibold">Tiến độ theo kỹ năng</h2>
        <ul className="space-y-2">
          {SKILLS.map((s) => {
            const pct = totals[s.id] ? Math.min(100, Math.round((done[s.id] / totals[s.id]) * 100)) : 0;
            return (
              <li key={s.id}>
                <div className="flex justify-between text-sm">
                  <span>
                    {s.label} {weak.includes(s.id) && <span className="rounded bg-amber-100 px-1 text-[10px] text-amber-800">yếu</span>}
                  </span>
                  <span className="text-stone-500">
                    {done[s.id]}/{totals[s.id]} ({pct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded bg-stone-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Tiến độ ${s.label}`}>
                  <div className="h-full bg-red-600" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="rounded-xl border border-stone-200 bg-white p-4" aria-label="Các giai đoạn">
        <h2 className="mb-3 text-lg font-semibold">4 giai đoạn của lộ trình</h2>
        <ol className="space-y-3">
          {phaseStats.map(({ p, total, done: d }) => (
            <li key={p.id} className="rounded-lg bg-stone-50 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">
                  Phase {p.id}: {p.title}
                </span>
                <span className="text-xs text-stone-500">
                  {d}/{total} bài
                </span>
              </div>
              <p className="text-sm text-stone-600">{p.description}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
