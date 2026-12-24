"use client";

import { useMemo, useState } from "react";
import type { Lesson, StudyItem } from "@/types/hsk";
import { lessonStudyItems, shuffle } from "@/lib/study";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Reveal } from "@/components/Reveal";
import { ReviewNotice } from "@/components/ReviewNotice";

interface Question {
  item: StudyItem;
  options: string[];
  answer: number;
}

function buildQuiz(items: StudyItem[], pool: string[], seed: number, size = 10): Question[] {
  const candidates = shuffle(
    items.filter((i) => i.vi.trim() && i.hanzi.length <= 30 && i.source !== "reading"),
    seed,
  ).slice(0, size);
  return candidates.map((item, qi) => {
    const wrong = shuffle(
      Array.from(new Set([...items.map((i) => i.vi), ...pool])).filter((v) => v.trim() && v !== item.vi),
      seed + qi + 1,
    ).slice(0, 3);
    const options = shuffle([item.vi, ...wrong], seed + qi + 7);
    return { item, options, answer: options.indexOf(item.vi) };
  });
}

export function ListeningTab({
  lesson,
  pool,
  onSeen,
  onScore,
}: {
  lesson: Lesson;
  pool: string[];
  onSeen: (id: string) => void;
  onScore: (correct: number, total: number) => void;
}) {
  const items = useMemo(() => lessonStudyItems(lesson), [lesson]);
  const [seed, setSeed] = useState(() => Math.random());
  const quiz = useMemo(() => buildQuiz(items, pool, seed), [items, pool, seed]);

  return (
    <div className="space-y-8">
      {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
      {items.length === 0 ? (
        <p className="rounded-lg bg-stone-100 p-4 text-stone-600">Bài này không có nội dung để nghe.</p>
      ) : (
        <>
          <ListenQuiz key={seed} quiz={quiz} level={lesson.level} lessonId={lesson.id} onScore={onScore} onRestart={() => setSeed(Math.random())} />
          <section className="space-y-2">
            <h2 className="text-lg font-semibold">Nghe từng mục</h2>
            <p className="text-sm text-stone-500">Dùng nút tốc độ 0.7x để nghe chậm. Ẩn Chữ Hán / Pinyin / Nghĩa ở thanh phía trên để luyện nghe thuần.</p>
            <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
              {items.slice(0, 80).map((it) => (
                <li key={it.id} className="flex flex-wrap items-center gap-3 px-4 py-2">
                  <AudioPlayer text={it.hanzi} audioKey={it.audioKey} compact showSpeed={false} onPlayed={() => onSeen(it.id)} />
                  <span className="min-w-24 text-lg">
                    <Reveal kind="hanzi">{it.hanzi}</Reveal>
                  </span>
                  <span className="text-sm text-red-700">
                    <Reveal kind="pinyin">{it.pinyin}</Reveal>
                  </span>
                  <span className="text-sm text-stone-600">
                    <Reveal kind="vi">{it.vi}</Reveal>
                  </span>
                </li>
              ))}
            </ul>
            {items.length > 80 && <p className="text-xs text-stone-400">Hiển thị 80/{items.length} mục đầu.</p>}
          </section>
        </>
      )}
    </div>
  );
}

function ListenQuiz({
  quiz,
  level,
  lessonId,
  onScore,
  onRestart,
}: {
  quiz: Question[];
  level: string;
  lessonId: string;
  onScore: (correct: number, total: number) => void;
  onRestart: () => void;
}) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);

  if (quiz.length < 2) return null;
  const q = quiz[i];

  function choose(idx: number) {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === q.answer) setCorrect((c) => c + 1);
  }
  function next() {
    if (i + 1 >= quiz.length) {
      setDone(true);
      onScore(correct, quiz.length);
    } else {
      setI(i + 1);
      setPicked(null);
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-stone-200 bg-white p-4" aria-label="Bài nghe trắc nghiệm">
      <h2 className="text-lg font-semibold">Bài nghe trắc nghiệm</h2>
      {done ? (
        <div className="space-y-3">
          <p className="text-2xl font-semibold">
            {correct}/{quiz.length} câu đúng
          </p>
          <button type="button" onClick={onRestart} className="rounded-lg bg-red-700 px-4 py-2 text-white hover:bg-red-800">
            Làm bộ câu hỏi mới
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-sm text-stone-500">
            <span>
              Câu {i + 1}/{quiz.length}
            </span>
            <span>Đúng: {correct}</span>
          </div>
          <p>Nghe và chọn nghĩa tiếng Việt đúng:</p>
          <AudioPlayer key={q.item.id} text={q.item.hanzi} audioKey={`${level}/${lessonId}/${q.item.id}`} label="Nghe" />
          <div className="grid gap-2 sm:grid-cols-2">
            {q.options.map((o, idx) => {
              const state =
                picked === null ? "hover:border-red-600" : idx === q.answer ? "border-green-600 bg-green-50" : idx === picked ? "border-red-600 bg-red-50" : "opacity-60";
              return (
                <button key={idx} type="button" onClick={() => choose(idx)} disabled={picked !== null} className={`rounded-lg border border-stone-300 px-3 py-2 text-left text-sm ${state}`}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="flex items-center justify-between rounded-lg bg-stone-50 p-3 text-sm">
              <span>
                <span className="text-lg">{q.item.hanzi}</span> · <span className="text-red-700">{q.item.pinyin}</span>
              </span>
              <button type="button" onClick={next} className="rounded-lg bg-stone-800 px-4 py-1.5 text-white">
                {i + 1 >= quiz.length ? "Xem kết quả" : "Câu tiếp"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
