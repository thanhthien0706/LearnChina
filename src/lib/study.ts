import type { Lesson, StudyItem } from "@/types/hsk";

/** Gom mọi nội dung nghe/nói/viết được của một bài thành danh sách StudyItem. */
export function lessonStudyItems(lesson: Lesson): StudyItem[] {
  const items: StudyItem[] = [];
  for (const v of lesson.vocabulary) {
    items.push({
      id: v.id,
      hanzi: v.hanzi,
      pinyin: v.pinyin,
      vi: v.vi,
      source: v.kind === "phrase" ? "phrase" : "vocab",
      audioKey: `${lesson.level}/${lesson.id}/${v.id}`,
    });
    if (v.example && v.example.hanzi) {
      items.push({
        id: `${v.id}-ex`,
        hanzi: v.example.hanzi,
        pinyin: v.example.pinyin,
        vi: v.example.vi,
        source: "vocab",
        audioKey: `${lesson.level}/${lesson.id}/${v.id}-ex`,
      });
    }
  }
  for (const g of lesson.grammar) {
    g.examples.forEach((e, i) =>
      items.push({
        id: `${g.id}-e${i + 1}`,
        hanzi: e.hanzi,
        pinyin: e.pinyin,
        vi: e.vi,
        source: "grammar",
        audioKey: `${lesson.level}/${lesson.id}/${g.id}-e${i + 1}`,
      }),
    );
  }
  for (const d of lesson.dialogues) {
    d.lines.forEach((l, i) =>
      items.push({
        id: `${d.id}-l${i + 1}`,
        hanzi: l.hanzi,
        pinyin: l.pinyin,
        vi: l.vi,
        source: "dialogue",
        audioKey: `${lesson.level}/${lesson.id}/${d.id}-l${i + 1}`,
      }),
    );
  }
  for (const r of lesson.reading) {
    items.push({
      id: r.id,
      hanzi: r.hanzi,
      pinyin: r.pinyin,
      vi: r.vi ?? "",
      source: "reading",
      audioKey: `${lesson.level}/${lesson.id}/${r.id}`,
    });
  }
  return items.filter((i) => i.hanzi.trim().length > 0);
}

/** Chữ Hán đơn (không trùng) trong bài — dùng cho luyện viết. */
export function lessonHanziChars(lesson: Lesson): { char: string; from: string; pinyin: string; vi: string }[] {
  const seen = new Set<string>();
  const out: { char: string; from: string; pinyin: string; vi: string }[] = [];
  for (const v of lesson.vocabulary) {
    if (v.kind === "phrase") continue;
    for (const ch of Array.from(v.hanzi)) {
      if (/[\u4e00-\u9fff]/.test(ch) && !seen.has(ch)) {
        seen.add(ch);
        out.push({ char: ch, from: v.hanzi, pinyin: v.pinyin, vi: v.vi });
      }
    }
  }
  return out;
}

export function shuffle<T>(arr: readonly T[], seed = Math.random()): T[] {
  const a = [...arr];
  let s = Math.floor(seed * 2 ** 31) || 1;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
