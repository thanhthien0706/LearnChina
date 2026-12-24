import type { HskLevelData, Lesson, LessonKind } from "@/types/hsk";
import { lessonHanziChars, lessonStudyItems } from "@/lib/study";

export type Skill = "read" | "listen" | "speak" | "write";
export const SKILLS: { id: Skill; label: string }[] = [
  { id: "read", label: "Đọc" },
  { id: "listen", label: "Nghe" },
  { id: "speak", label: "Nói" },
  { id: "write", label: "Viết" },
];

/** Thẻ ôn tập lặp lại ngắt quãng (SM-2 rút gọn). */
export interface SrsCard {
  itemId: string;
  ease: number;
  intervalDays: number;
  reps: number;
  /** YYYY-MM-DD */
  dueDate: string;
  lastScore: number;
  skill: Skill;
}

export interface StudyPlanSettings {
  targetLevel: string;
  minutesPerDay: number;
  daysPerWeek: number;
  /** YYYY-MM-DD */
  startDate: string;
  completedLessons: string[];
  weakSkills: Skill[];
}

export interface PlanPhase {
  id: 1 | 2 | 3 | 4;
  title: string;
  description: string;
}

export const PHASES: PlanPhase[] = [
  { id: 1, title: "Làm quen & Pinyin/nét cơ bản", description: "Bài từ vựng đầu tiên, mẫu câu chào hỏi, tập viết các chữ đầu." },
  { id: 2, title: "Nạp từ vựng + hội thoại theo cụm bài", description: "Các cụm từ vựng, ngữ pháp và hội thoại." },
  { id: 3, title: "Luyện chéo 4 kỹ năng", description: "Đọc hiểu, mẫu câu giao tiếp, luyện dịch và sắp xếp câu." },
  { id: 4, title: "Ôn tập SRS + mock test cuối cấp", description: "Ôn thẻ đến hạn và làm đề tổng hợp." },
];

/** Số phút ước tính để học xong một bài. */
const MINUTES: Record<LessonKind, number> = {
  vocab: 25,
  grammar: 35,
  dialogue: 30,
  reading: 25,
  phrases: 20,
  practice: 30,
  exam: 90,
  radicals: 20,
};

export interface PlanSession {
  lessonId: string;
  /** phiên thứ n / tổng số phiên của bài */
  part: number;
  parts: number;
  minutes: number;
  phase: PlanPhase["id"];
  /** YYYY-MM-DD */
  date: string;
}

export const toDateStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};

/** Thứ tự bài học theo 4 phase. */
export function orderLessons(lessons: Lesson[]): { lesson: Lesson; phase: PlanPhase["id"] }[] {
  const ls = lessons.filter((l) => !l.skipped);
  const of = (k: LessonKind) => ls.filter((l) => (l.kind ?? "vocab") === k);
  const vocab = of("vocab");
  const grammar = of("grammar");
  const phrases = of("phrases");

  const out: { lesson: Lesson; phase: PlanPhase["id"] }[] = [];
  // Phase 1: bài từ vựng đầu + mẫu câu chào hỏi đầu
  if (vocab[0]) out.push({ lesson: vocab[0], phase: 1 });
  if (phrases[0]) out.push({ lesson: phrases[0], phase: 1 });
  // Phase 2: xen kẽ từ vựng – ngữ pháp, rồi hội thoại
  const rest = vocab.slice(1);
  const max = Math.max(rest.length, grammar.length);
  for (let i = 0; i < max; i++) {
    if (rest[i]) out.push({ lesson: rest[i], phase: 2 });
    if (grammar[i]) out.push({ lesson: grammar[i], phase: 2 });
  }
  for (const l of of("dialogue")) out.push({ lesson: l, phase: 2 });
  // Phase 3: luyện chéo
  for (const l of [...of("reading"), ...phrases.slice(1), ...of("practice"), ...of("radicals")]) out.push({ lesson: l, phase: 3 });
  // Phase 4: mock test
  for (const l of of("exam")) out.push({ lesson: l, phase: 4 });
  return out;
}

/** Sinh lịch học theo số phút/ngày và số ngày/tuần (ngày học rải đều trong tuần, bắt đầu từ startDate). */
export function generateSchedule(
  data: HskLevelData,
  s: Pick<StudyPlanSettings, "minutesPerDay" | "daysPerWeek" | "startDate">,
): PlanSession[] {
  const budget = Math.max(10, s.minutesPerDay);
  const perWeek = Math.min(7, Math.max(1, s.daysPerWeek));
  const weekdays = Array.from({ length: perWeek }, (_, i) => Math.floor((i * 7) / perWeek)); // offset trong tuần, 0 luôn có
  let offset = 0;
  const advance = () => {
    offset++;
    while (!weekdays.includes(offset % 7)) offset++;
  };

  const sessions: PlanSession[] = [];
  let used = 0;
  for (const { lesson, phase } of orderLessons(data.lessons)) {
    const total = MINUTES[lesson.kind ?? "vocab"];
    const parts = Math.max(1, Math.ceil(total / budget));
    const chunk = Math.ceil(total / parts);
    for (let p = 1; p <= parts; p++) {
      if (used > 0 && used + chunk > budget) {
        advance();
        used = 0;
      }
      sessions.push({ lessonId: lesson.id, part: p, parts, minutes: chunk, phase, date: addDays(s.startDate, offset) });
      used += chunk;
      if (used >= budget) {
        advance();
        used = 0;
      }
    }
  }
  return sessions;
}

/** Thời lượng cố định của mỗi “Ngày” học trong khóa (phút). */
export const PLAN_MINUTES = 45;

export function defaultSettings(level: string, today: string): StudyPlanSettings {
  return { targetLevel: level, minutesPerDay: PLAN_MINUTES, daysPerWeek: 5, startDate: today, completedLessons: [], weakSkills: [] };
}

/** Việc hôm nay: phiên chưa hoàn thành đã đến hạn (hoặc phiên kế tiếp), vừa ngân sách phút/ngày. */
export function todaySessions(schedule: PlanSession[], settings: StudyPlanSettings, today: string): PlanSession[] {
  const pending = schedule.filter((x) => !settings.completedLessons.includes(x.lessonId));
  if (pending.length === 0) return [];
  const due = pending.filter((x) => x.date <= today);
  const pool = due.length > 0 ? due : pending.filter((x) => x.date === pending[0].date);
  const out: PlanSession[] = [];
  let mins = 0;
  for (const x of pool) {
    if (out.length > 0 && mins + x.minutes > settings.minutesPerDay) break;
    out.push(x);
    mins += x.minutes;
  }
  return out;
}

export function planSummary(schedule: PlanSession[], settings: StudyPlanSettings) {
  const days = new Set(schedule.map((x) => x.date)).size;
  const last = schedule[schedule.length - 1]?.date ?? settings.startDate;
  return { studyDays: days, weeks: Math.ceil(days / Math.max(1, settings.daysPerWeek)), endDate: last };
}

// ------------------------------------------------------------------ SRS (SM-2 rút gọn)
export type Grade = 0 | 1 | 2 | 3; // Quên, Khó, Tốt, Dễ

export function newCard(itemId: string, skill: Skill, today: string): SrsCard {
  return { itemId, ease: 2.5, intervalDays: 0, reps: 0, dueDate: today, lastScore: 0, skill };
}

export function gradeCard(card: SrsCard, grade: Grade, today: string): SrsCard {
  let { ease, intervalDays, reps } = card;
  if (grade === 0) {
    reps = 0;
    intervalDays = 0; // ôn lại trong ngày
    ease = Math.max(1.3, ease - 0.2);
  } else {
    reps += 1;
    if (grade === 1) {
      intervalDays = Math.max(1, Math.round(Math.max(intervalDays, 1) * 1.2));
      ease = Math.max(1.3, ease - 0.15);
    } else if (grade === 2) {
      intervalDays = reps === 1 ? 1 : reps === 2 ? 3 : Math.round(intervalDays * ease);
    } else {
      intervalDays = reps === 1 ? 2 : reps === 2 ? 5 : Math.round(intervalDays * ease * 1.3);
      ease += 0.15;
    }
  }
  return { ...card, ease, intervalDays, reps, lastScore: grade / 3, dueDate: addDays(today, intervalDays) };
}

export function dueCards(cards: Record<string, SrsCard>, today: string, limit = 20): SrsCard[] {
  return Object.values(cards)
    .filter((c) => c.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.lastScore - b.lastScore)
    .slice(0, limit);
}

// ------------------------------------------------------------------ tiến độ theo kỹ năng
export function skillTotals(data: HskLevelData): Record<Skill, number> {
  const items = data.lessons.filter((l) => !l.skipped).reduce((n, l) => n + lessonStudyItems(l).length, 0);
  const chars = new Set(data.lessons.flatMap((l) => lessonHanziChars(l).map((c) => c.char))).size;
  return { read: items, listen: items, speak: items, write: chars };
}

export function weakSkills(done: Record<Skill, number>, totals: Record<Skill, number>): Skill[] {
  const ratio = (k: Skill) => (totals[k] ? done[k] / totals[k] : 1);
  const ids = SKILLS.map((s) => s.id).sort((a, b) => ratio(a) - ratio(b));
  const avg = ids.reduce((n, k) => n + ratio(k), 0) / ids.length;
  return ids.filter((k) => ratio(k) < avg - 0.05).slice(0, 2);
}
