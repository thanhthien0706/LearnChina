import { z } from "zod";

/** Cấp độ: "hsk1" … "hsk6" (mở rộng được). */
export const LevelId = z.string().regex(/^hsk\d+$/);
export type LevelId = z.infer<typeof LevelId>;

const Review = {
  needsReview: z.boolean().optional(),
  notes: z.string().optional(),
};

const Base = {
  id: z.string(),
  level: LevelId,
  lessonId: z.string().optional(),
  ...Review,
};

export const Example = z.object({
  hanzi: z.string(),
  pinyin: z.string(),
  vi: z.string(),
});
export type Example = z.infer<typeof Example>;

export const VocabItem = z.object({
  ...Base,
  kind: z.literal("phrase").optional(),
  no: z.number().optional(),
  hanzi: z.string(),
  pinyin: z.string(),
  pinyinNumeric: z.string().optional(),
  vi: z.string(),
  example: Example.optional(),
});
export type VocabItem = z.infer<typeof VocabItem>;

export const GrammarPoint = z.object({
  ...Base,
  no: z.number().optional(),
  title: z.string(),
  explanation: z.string(),
  examples: z.array(Example),
});
export type GrammarPoint = z.infer<typeof GrammarPoint>;

export const DialogueLine = z.object({
  speaker: z.string(),
  speakerPinyin: z.string().optional(),
  speakerVi: z.string().optional(),
  hanzi: z.string(),
  pinyin: z.string(),
  vi: z.string(),
});
export type DialogueLine = z.infer<typeof DialogueLine>;

export const Dialogue = z.object({
  ...Base,
  titleHanzi: z.string(),
  titlePinyin: z.string(),
  titleVi: z.string(),
  sourcePage: z.number().optional(),
  lines: z.array(DialogueLine),
});
export type Dialogue = z.infer<typeof Dialogue>;

const ReadingQuestion = z.discriminatedUnion("type", [
  z.object({
    n: z.number(),
    type: z.literal("tf"),
    prompt: z.string(),
    pinyin: z.string().optional(),
    answer: z.enum(["true", "false"]),
  }),
  z.object({
    n: z.number(),
    type: z.literal("mcq"),
    prompt: z.string(),
    pinyin: z.string().optional(),
    options: z.array(z.string()),
    answer: z.number(),
  }),
]);
export type ReadingQuestion = z.infer<typeof ReadingQuestion>;

export const ReadingPassage = z.object({
  ...Base,
  titleHanzi: z.string().optional(),
  titlePinyin: z.string().optional(),
  titleVi: z.string(),
  hanzi: z.string(),
  pinyin: z.string(),
  vi: z.string().optional(),
  questions: z.array(ReadingQuestion).optional(),
});
export type ReadingPassage = z.infer<typeof ReadingPassage>;

const ExBase = { ...Base, group: z.string().optional(), no: z.number().optional() };
const Pair = z.object({ hanzi: z.string(), pinyin: z.string() });

export const Exercise = z.discriminatedUnion("type", [
  z.object({
    ...ExBase,
    type: z.literal("mcq"),
    prompt: z.string(),
    pinyin: z.string().optional(),
    options: z.array(z.string()).min(2),
    answer: z.number(),
  }),
  z.object({
    ...ExBase,
    type: z.literal("order"),
    tokens: z.array(Pair),
    solutions: z.array(Pair).min(1),
    answerVi: z.string().optional(),
  }),
  z.object({
    ...ExBase,
    type: z.literal("translate_vi_zh"),
    prompt: z.string(),
    answer: Pair,
    alternatives: z.array(z.string()).optional(),
  }),
  z.object({
    ...ExBase,
    type: z.literal("translate_zh_vi"),
    prompt: Pair,
    answer: z.string(),
    note: z.string().optional(),
  }),
]);
export type Exercise = z.infer<typeof Exercise>;

export const LessonKind = z.enum([
  "vocab",
  "grammar",
  "dialogue",
  "reading",
  "phrases",
  "practice",
  "exam",
  "radicals",
]);
export type LessonKind = z.infer<typeof LessonKind>;

export const Lesson = z.object({
  id: z.string(),
  level: LevelId,
  lessonNumber: z.number(),
  kind: LessonKind.optional(),
  titleHanzi: z.string(),
  titlePinyin: z.string(),
  titleVi: z.string(),
  source: z.string().optional(),
  skipped: z.boolean().optional(),
  vocabulary: z.array(VocabItem),
  grammar: z.array(GrammarPoint),
  dialogues: z.array(Dialogue),
  exercises: z.array(Exercise),
  reading: z.array(ReadingPassage).default([]),
  ...Review,
});
export type Lesson = z.infer<typeof Lesson>;

export const HskSummary = z.object({
  level: LevelId,
  sources: z.record(z.string(), z.string()).optional(),
  counts: z.record(z.string(), z.number()).optional(),
  needsReviewCount: z.number().optional(),
  notes: z.array(z.string()).optional(),
});
export type HskSummary = z.infer<typeof HskSummary>;

export const HskLevelData = z.object({
  level: LevelId,
  title: z.string(),
  lessons: z.array(Lesson),
  summary: HskSummary,
});
export type HskLevelData = z.infer<typeof HskLevelData>;

/** Thông tin nhẹ để hiển thị LevelSwitcher. */
export interface LevelInfo {
  id: LevelId;
  title: string;
  lessonCount: number;
}

export type TabId = "read" | "listen" | "speak" | "write" | "practice";

/** Mục có thể nghe/nói/viết, suy ra từ mọi loại nội dung của bài học. */
export interface StudyItem {
  id: string;
  hanzi: string;
  pinyin: string;
  vi: string;
  source: "vocab" | "phrase" | "grammar" | "dialogue" | "reading";
  /** audio tĩnh: public/audio/<level>/<lessonId>/<itemId>.mp3 */
  audioKey: string;
}
