import data from "@/data/course.json";

export type Session = (typeof data.sessions)[number];
export type Lesson = (typeof data.lessons)[number];
export type Section = Lesson["sections"][number];

export const sessions: Session[] = data.sessions;
export const lessons: Lesson[] = data.lessons;

export type Card = { id: string; kind: "word" | "sentence"; zh: string; py: string; vi: string; lesson: number };

export function cardsOf(lesson: number, section: Section): Card[] {
  if (section.type === "vocab")
    return section.lines.map((line) => {
      const [zh, py, , vi] = line.split("|");
      return { id: `v:${zh}`, kind: "word", zh, py, vi, lesson };
    });
  if (section.type === "dialog")
    return section.lines.map((line) => {
      const [, zh, py, vi] = line.split("|");
      return { id: `s:${zh}`, kind: "sentence", zh, py, vi, lesson };
    });
  return [];
}

/** Mọi thẻ của khóa học; id trùng thì giữ bài xuất hiện đầu tiên. */
export const allCards: Map<string, Card> = new Map(
  lessons
    .flatMap((l) => l.sections.flatMap((s) => cardsOf(l.n, s)))
    .reverse()
    .map((c) => [c.id, c]),
);

export function sectionsFor(s: Session): Section[] {
  if (!s.lesson) return [];
  return lessons[s.lesson - 1].sections.filter((x) => x.parts.includes(s.part!));
}

/** Buổi tổng ôn: các bài nằm giữa buổi ôn trước đó và buổi này; giai đoạn 4 lấy cả 15 bài. */
export function lessonsReviewedBy(s: Session): Lesson[] {
  if (s.stage.startsWith("Giai đoạn 4")) return lessons;
  const inStage = new Set(sessions.filter((x) => x.stage === s.stage && x.lesson).map((x) => x.lesson));
  return lessons.filter((l) => inStage.has(l.n));
}

export const chineseChars = (text: string) => Array.from(text.match(/\p{Script=Han}/gu) ?? []);
