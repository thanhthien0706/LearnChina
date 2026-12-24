"use client";

import { useState } from "react";
import type { Dialogue, GrammarPoint, Lesson, ReadingPassage, ReadingQuestion } from "@/types/hsk";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Flashcards } from "@/components/Flashcards";
import { Reveal } from "@/components/Reveal";
import { ReviewNotice } from "@/components/ReviewNotice";

export function ReadingTab({ lesson, onSeen }: { lesson: Lesson; onSeen: (id: string) => void }) {
  const [view, setView] = useState<"cards" | "list">("cards");
  const hasVocab = lesson.vocabulary.length > 0;
  const empty =
    !hasVocab && lesson.grammar.length === 0 && lesson.dialogues.length === 0 && lesson.reading.length === 0;

  return (
    <div className="space-y-8">
      {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
      {empty && <p className="rounded-lg bg-stone-100 p-4 text-stone-600">Bài này không có nội dung đọc (xem tab Luyện tập).</p>}

      {hasVocab && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{lesson.kind === "phrases" ? "Mẫu câu" : "Từ vựng"}</h2>
            <div className="inline-flex overflow-hidden rounded-full border border-stone-300 text-sm">
              {(["cards", "list"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1 ${view === v ? "bg-stone-800 text-white" : "bg-white"}`}
                >
                  {v === "cards" ? "Flashcard" : "Danh sách"}
                </button>
              ))}
            </div>
          </div>
          {view === "cards" ? (
            <Flashcards key={lesson.id} items={lesson.vocabulary} level={lesson.level} lessonId={lesson.id} onSeen={onSeen} />
          ) : (
            <ul className="divide-y divide-stone-200 rounded-xl border border-stone-200 bg-white">
              {lesson.vocabulary.map((v) => (
                <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2">
                  <span className="min-w-16 text-2xl">
                    <Reveal kind="hanzi">{v.hanzi}</Reveal>
                  </span>
                  <span className="min-w-28 text-red-700">
                    <Reveal kind="pinyin">{v.pinyin}</Reveal>
                  </span>
                  <span className="flex-1">
                    <Reveal kind="vi">{v.vi}</Reveal>
                  </span>
                  <AudioPlayer text={v.hanzi} audioKey={`${lesson.level}/${lesson.id}/${v.id}`} compact showSpeed={false} onPlayed={() => onSeen(v.id)} />
                  {v.needsReview && <span className="rounded bg-amber-100 px-1 text-[10px] text-amber-800">review</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {lesson.grammar.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Ngữ pháp</h2>
          {lesson.grammar.map((g) => (
            <GrammarCard key={g.id} g={g} onSeen={onSeen} lesson={lesson} />
          ))}
        </section>
      )}

      {lesson.dialogues.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Hội thoại</h2>
          {lesson.dialogues.map((d) => (
            <DialogueCard key={d.id} d={d} lesson={lesson} onSeen={onSeen} />
          ))}
        </section>
      )}

      {lesson.reading.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Đọc hiểu</h2>
          {lesson.reading.map((r) => (
            <PassageCard key={r.id} r={r} lesson={lesson} onSeen={onSeen} />
          ))}
        </section>
      )}
    </div>
  );
}

function GrammarCard({ g, lesson, onSeen }: { g: GrammarPoint; lesson: Lesson; onSeen: (id: string) => void }) {
  return (
    <article className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
      <h3 className="font-semibold text-stone-900">
        {g.no ? `${g.no}. ` : ""}
        {g.title}
      </h3>
      {g.needsReview && <ReviewNotice notes={g.notes} />}
      {g.explanation && <p className="whitespace-pre-line text-sm leading-relaxed text-stone-700">{g.explanation}</p>}
      {g.examples.length > 0 && (
        <ul className="space-y-2">
          {g.examples.map((e, i) => (
            <li key={i} className="flex items-start justify-between gap-3 rounded-lg bg-stone-50 p-3">
              <div>
                <div className="text-lg">
                  <Reveal kind="hanzi">{e.hanzi}</Reveal>
                </div>
                <div className="text-sm text-red-700">
                  <Reveal kind="pinyin">{e.pinyin}</Reveal>
                </div>
                <div className="text-sm text-stone-600">
                  <Reveal kind="vi">{e.vi}</Reveal>
                </div>
              </div>
              <AudioPlayer text={e.hanzi} audioKey={`${lesson.level}/${lesson.id}/${g.id}-e${i + 1}`} compact showSpeed={false} onPlayed={() => onSeen(`${g.id}-e${i + 1}`)} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

function DialogueCard({ d, lesson, onSeen }: { d: Dialogue; lesson: Lesson; onSeen: (id: string) => void }) {
  return (
    <article className="space-y-2 rounded-xl border border-stone-200 bg-white p-4">
      <h3 className="font-semibold">
        {d.titleHanzi} · <span className="text-red-700">{d.titlePinyin}</span> · {d.titleVi}
      </h3>
      {d.needsReview && d.notes && <ReviewNotice notes={d.notes} />}
      <ul className="space-y-2">
        {d.lines.map((l, i) => (
          <li key={i} className={`flex items-start gap-3 rounded-lg p-3 ${i % 2 === 0 ? "bg-stone-50" : "bg-red-50/50"}`}>
            <div className="w-24 shrink-0 text-sm font-semibold text-stone-700">
              {l.speaker}
              <div className="text-xs font-normal text-stone-400">{l.speakerVi}</div>
            </div>
            <div className="flex-1">
              <div className="text-lg">
                <Reveal kind="hanzi">{l.hanzi}</Reveal>
              </div>
              <div className="text-sm text-red-700">
                <Reveal kind="pinyin">{l.pinyin}</Reveal>
              </div>
              <div className="text-sm text-stone-600">
                <Reveal kind="vi">{l.vi}</Reveal>
              </div>
            </div>
            <AudioPlayer text={l.hanzi} audioKey={`${lesson.level}/${lesson.id}/${d.id}-l${i + 1}`} compact showSpeed={false} onPlayed={() => onSeen(`${d.id}-l${i + 1}`)} />
          </li>
        ))}
      </ul>
    </article>
  );
}

function PassageCard({ r, lesson, onSeen }: { r: ReadingPassage; lesson: Lesson; onSeen: (id: string) => void }) {
  return (
    <article className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-semibold">
          {r.titleHanzi ? `${r.titleHanzi} · ` : ""}
          {r.titleVi}
        </h3>
        <AudioPlayer text={r.hanzi} audioKey={`${lesson.level}/${lesson.id}/${r.id}`} onPlayed={() => onSeen(r.id)} label="Nghe cả bài" />
      </div>
      {r.notes && <ReviewNotice notes={r.notes} />}
      <p className="text-xl leading-loose">
        <Reveal kind="hanzi">{r.hanzi}</Reveal>
      </p>
      <p className="text-sm leading-relaxed text-red-700">
        <Reveal kind="pinyin">{r.pinyin}</Reveal>
      </p>
      {r.vi && (
        <p className="text-sm leading-relaxed text-stone-700">
          <Reveal kind="vi">{r.vi}</Reveal>
        </p>
      )}
      {r.questions && r.questions.length > 0 && <QuickCheck questions={r.questions} />}
    </article>
  );
}

function QuickCheck({ questions }: { questions: ReadingQuestion[] }) {
  const [picked, setPicked] = useState<Record<number, string>>({});
  return (
    <div className="space-y-3 border-t border-stone-200 pt-3">
      <h4 className="text-sm font-semibold text-stone-500">Kiểm tra nhanh</h4>
      {questions.map((q) => {
        const choice = picked[q.n];
        const options =
          q.type === "tf"
            ? [
                { v: "true", label: "Đúng (√)" },
                { v: "false", label: "Sai (×)" },
              ]
            : q.options.map((o, i) => ({ v: String(i), label: o }));
        const correct = q.type === "tf" ? q.answer : String(q.answer);
        return (
          <div key={q.n} className="space-y-1">
            <div>
              <span className="mr-1 text-stone-400">Câu {q.n}.</span>
              {q.prompt}
            </div>
            <div className="flex flex-wrap gap-2">
              {options.map((o) => {
                const state =
                  choice === undefined ? "" : o.v === correct ? "border-green-600 bg-green-50" : o.v === choice ? "border-red-600 bg-red-50" : "";
                return (
                  <button
                    key={o.v}
                    type="button"
                    disabled={choice !== undefined}
                    onClick={() => setPicked((p) => ({ ...p, [q.n]: o.v }))}
                    className={`rounded-lg border border-stone-300 px-3 py-1 text-sm ${state}`}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
