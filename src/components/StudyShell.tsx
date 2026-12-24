"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import type { HskLevelData, LevelInfo, TabId } from "@/types/hsk";
import { useProgress } from "@/lib/progress";
import { PLAN_MINUTES, defaultSettings, generateSchedule, toDateStr, type Skill } from "@/lib/study-plan";
import { LevelSwitcher } from "@/components/LevelSwitcher";
import { CourseSidebar, type CourseDay } from "@/components/CourseSidebar";
import { ToggleBar } from "@/components/ToggleBar";
import { ReadingTab } from "@/components/ReadingTab";
import { ListeningTab } from "@/components/ListeningTab";
import { SpeakingTab } from "@/components/SpeakingTab";
import { WritingTab } from "@/components/WritingTab";
import { PracticeTab } from "@/components/PracticeTab";
import { StudyPlanPanel } from "@/components/StudyPlanPanel";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "read", label: "Đọc", icon: "📖" },
  { id: "listen", label: "Nghe", icon: "🎧" },
  { id: "speak", label: "Nói", icon: "🎤" },
  { id: "write", label: "Viết", icon: "✍️" },
  { id: "practice", label: "Luyện tập", icon: "📝" },
];

const noop = () => () => {};

export function StudyShell({ data, levels }: { data: HskLevelData; levels: LevelInfo[] }) {
  // ngày hiện tại chỉ có trên client → chỉ dựng khóa học sau khi hydrate (trang được prerender tĩnh)
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  if (!hydrated) {
    return <p className="p-8 text-stone-500">Đang tải khóa học…</p>;
  }
  return <Course data={data} levels={levels} />;
}

function Course({ data, levels }: { data: HskLevelData; levels: LevelInfo[] }) {
  const { progress, markSeen, recordScore, setLast, setSrsCard, setStudyPlan } = useProgress(data.level);
  const [today] = useState(() => toDateStr(new Date()));
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  const [pickedLesson, setPickedLesson] = useState<string | null>(null);
  const [pickedTab, setPickedTab] = useState<TabId | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const saved = progress.studyPlan;
  const settings = useMemo(() => ({ ...(saved ?? defaultSettings(data.level, today)), minutesPerDay: PLAN_MINUTES }), [saved, data.level, today]);
  const lessonMap = useMemo(() => new Map(data.lessons.map((l) => [l.id, l])), [data]);
  const schedule = useMemo(() => generateSchedule(data, settings), [data, settings]);
  const days: CourseDay[] = useMemo(() => {
    const byDate = new Map<string, CourseDay>();
    for (const s of schedule) {
      const d = byDate.get(s.date) ?? { n: byDate.size + 1, date: s.date, sessions: [] };
      d.sessions.push(s);
      byDate.set(s.date, d);
    }
    return Array.from(byDate.values());
  }, [schedule]);

  const completed = settings.completedLessons;
  const firstPending = days.findIndex((d) => d.sessions.some((s) => !completed.includes(s.lessonId)));
  const currentDay = firstPending === -1 ? days.length - 1 : firstPending;
  const lessonIdsAll = Array.from(new Set(schedule.map((s) => s.lessonId)));
  const overallPct = lessonIdsAll.length ? Math.round((lessonIdsAll.filter((id) => completed.includes(id)).length / lessonIdsAll.length) * 100) : 0;

  // mặc định: lần đầu vào → Tổng quan để đặt plan; đã có plan → ngày hiện tại
  const dayIndex = Math.min(pickedDay ?? currentDay, days.length - 1);
  const day = dayIndex >= 0 ? days[dayIndex] : undefined;
  const dayLessonIds = day ? Array.from(new Set(day.sessions.map((s) => s.lessonId))) : [];
  const lessonId = pickedLesson && dayLessonIds.includes(pickedLesson) ? pickedLesson : dayLessonIds[0];
  const lesson = lessonId ? lessonMap.get(lessonId) : undefined;

  const savedTab = TABS.find((t) => t.id === progress.lastTab)?.id;
  const tab: TabId = pickedTab ?? savedTab ?? "read";

  const pool = useMemo(
    () => Array.from(new Set(data.lessons.flatMap((l) => l.vocabulary.map((v) => v.vi)).filter(Boolean))),
    [data],
  );
  const skillOf = (t: TabId): Skill | undefined => (t === "practice" ? undefined : t);
  const seen = (id: string) => markSeen(id, skillOf(tab));

  function selectDay(i: number) {
    setPickedDay(i);
    setPickedLesson(null);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  }
  function selectLesson(id: string) {
    setPickedLesson(id);
    setLast(id, tab);
  }
  function selectTab(t: TabId) {
    setPickedTab(t);
    if (lesson) setLast(lesson.id, t);
  }
  function openFromPlan(id: string, t: TabId) {
    const i = days.findIndex((d) => d.sessions.some((s) => s.lessonId === id && !completed.includes(id))) ;
    const idx = i === -1 ? days.findIndex((d) => d.sessions.some((s) => s.lessonId === id)) : i;
    setPickedDay(idx);
    setPickedLesson(id);
    setPickedTab(t);
    setLast(id, t);
  }
  function toggleComplete(id: string) {
    const next = completed.includes(id) ? completed.filter((x) => x !== id) : [...completed, id];
    setStudyPlan({ ...settings, completedLessons: next });
  }

  const skipped = data.lessons.filter((l) => l.skipped);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <header className="mb-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold text-stone-900">
            <span className="text-red-700">学</span> Khóa học {data.title}
          </h1>
          <p className="text-sm text-stone-500">Nghe – Nói – Đọc – Viết · học theo ngày</p>
        </div>
        <LevelSwitcher levels={levels} current={data.level} />
        {data.summary.notes && data.summary.notes.length > 0 && (
          <details className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <summary className="cursor-pointer font-medium">
              Ghi chú dữ liệu nguồn ({data.summary.needsReviewCount ?? 0} mục cần đối chiếu)
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {data.summary.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
              {skipped.map((l) => (
                <li key={l.id}>
                  Chưa có dữ liệu: {l.titleVi}. {l.notes}
                </li>
              ))}
            </ul>
          </details>
        )}
      </header>

      <div className="grid gap-4 md:grid-cols-[15rem_1fr] md:gap-6 lg:grid-cols-[19rem_1fr]">
        <aside className="sticky top-0 z-20 -mx-4 bg-stone-50/95 px-4 py-2 backdrop-blur md:top-4 md:z-auto md:mx-0 md:max-h-[calc(100vh-2rem)] md:self-start md:overflow-y-auto md:bg-transparent md:p-0 md:backdrop-blur-none">
          <button
            type="button"
            className="flex min-h-11 w-full items-center justify-between rounded-lg border border-stone-300 bg-white px-3 py-2 text-left text-sm md:hidden"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="font-medium">{day ? `Ngày ${day.n}/${days.length}` : "Tổng quan & Plan"}</span>
            <span className="text-stone-500">
              {overallPct}% · {menuOpen ? "Đóng ▴" : "Danh sách ngày ▾"}
            </span>
          </button>
          <div className={`${menuOpen ? "block" : "hidden"} mt-2 max-h-[65vh] overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 md:mt-0 md:block md:max-h-none md:overflow-visible`}>
            <CourseSidebar days={days} lessons={lessonMap} completed={completed} selected={dayIndex} currentDay={currentDay} onSelect={selectDay} />
          </div>
        </aside>

        <main className="min-w-0 space-y-5">
          {!day || !lesson ? (
            <StudyPlanPanel data={data} progress={progress} onSavePlan={setStudyPlan} onGrade={setSrsCard} onOpenLesson={openFromPlan} />
          ) : (
            <>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold">
                  Ngày {day.n}
                </h2>
                <p className="text-sm text-stone-500">
                  {day.sessions.length} phần học · ~{day.sessions.reduce((n, s) => n + s.minutes, 0)} phút
                </p>
                <ol className="flex flex-wrap gap-2" aria-label="Các bài trong ngày">
                  {day.sessions.map((s) => {
                    const l = lessonMap.get(s.lessonId);
                    if (!l) return null;
                    const active = s.lessonId === lesson.id;
                    const isDone = completed.includes(s.lessonId);
                    return (
                      <li key={`${s.lessonId}-${s.part}`}>
                        <button
                          type="button"
                          onClick={() => selectLesson(s.lessonId)}
                          aria-current={active ? "true" : undefined}
                          className={`rounded-lg border px-3 py-1.5 text-sm ${active ? "border-red-700 bg-red-50 font-semibold text-red-800" : "border-stone-300 bg-white hover:border-red-600"}`}
                        >
                          {isDone ? "✓ " : ""}Bài {l.lessonNumber}: {l.titleVi}
                          {s.parts > 1 ? ` (phần ${s.part}/${s.parts})` : ""} <span className="text-xs text-stone-400">~{s.minutes}′</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="space-y-1 border-t border-stone-200 pt-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">
                      Bài {lesson.lessonNumber} · {lesson.titleHanzi} <span className="text-base font-normal text-red-700">{lesson.titlePinyin}</span>
                    </h3>
                    <p className="text-stone-600">{lesson.titleVi}</p>
                    {lesson.source && <p className="text-xs text-stone-400">Nguồn PDF: {lesson.source}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleComplete(lesson.id)}
                    aria-pressed={completed.includes(lesson.id)}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${completed.includes(lesson.id) ? "border-green-700 bg-green-50 text-green-800" : "border-stone-300 bg-white hover:border-green-700"}`}
                  >
                    {completed.includes(lesson.id) ? "✓ Đã hoàn thành" : "Đánh dấu hoàn thành"}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="tablist" aria-label="Kỹ năng" className="grid w-full grid-cols-5 overflow-hidden rounded-xl border border-stone-300 bg-white sm:inline-flex sm:w-auto">
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      role="tab"
                      type="button"
                      aria-selected={tab === t.id}
                      onClick={() => selectTab(t.id)}
                      className={`flex min-h-12 flex-col items-center justify-center px-1 py-2 text-xs font-medium sm:flex-row sm:px-4 sm:text-sm ${tab === t.id ? "bg-red-700 text-white" : "text-stone-700 hover:bg-stone-100"}`}
                    >
                      <span aria-hidden className="sm:mr-1">
                        {t.icon}
                      </span>
                      {t.label}
                    </button>
                  ))}
                </div>
                <ToggleBar />
              </div>

              <div role="tabpanel" key={`${lesson.id}:${tab}`}>
                {tab === "read" && <ReadingTab lesson={lesson} onSeen={seen} />}
                {tab === "listen" && (
                  <ListeningTab lesson={lesson} pool={pool} onSeen={seen} onScore={(c, t) => recordScore(`${lesson.id}:listen`, c, t)} />
                )}
                {tab === "speak" && <SpeakingTab lesson={lesson} onSeen={seen} />}
                {tab === "write" && <WritingTab lesson={lesson} onSeen={seen} />}
                {tab === "practice" && <PracticeTab lesson={lesson} onScore={(c, t) => recordScore(`${lesson.id}:practice`, c, t)} />}
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
