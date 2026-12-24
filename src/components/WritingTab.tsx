"use client";

import { useMemo, useState } from "react";
import type { Lesson } from "@/types/hsk";
import { lessonHanziChars } from "@/lib/study";
import { HanziWriterPanel } from "@/components/HanziWriterPanel";
import { WritingCanvas } from "@/components/WritingCanvas";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Reveal } from "@/components/Reveal";
import { ReviewNotice } from "@/components/ReviewNotice";

export function WritingTab({ lesson, onSeen }: { lesson: Lesson; onSeen: (id: string) => void }) {
  const chars = useMemo(() => lessonHanziChars(lesson), [lesson]);
  const [idx, setIdx] = useState(0);
  const [fallback, setFallback] = useState<string | null>(null);
  const [custom, setCustom] = useState("");

  const customChar = Array.from(custom).find((c) => /[\u4e00-\u9fff]/.test(c));
  const current = customChar ? { char: customChar, from: customChar, pinyin: "", vi: "" } : chars[Math.min(idx, Math.max(chars.length - 1, 0))];

  if (!current) {
    return (
      <div className="space-y-4">
        {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
        <p className="rounded-lg bg-stone-100 p-4 text-stone-600">Bài này không có từ vựng để luyện viết. Bạn vẫn có thể gõ một chữ Hán bên dưới.</p>
        <input
          lang="zh-CN"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Gõ một chữ Hán…"
          aria-label="Chữ Hán muốn luyện viết"
          className="rounded-lg border border-stone-300 px-3 py-2"
        />
        {customChar && <WritingCanvas guide={customChar} />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex max-w-full flex-wrap gap-1" role="listbox" aria-label="Chọn chữ Hán">
          {chars.map((c, i) => (
            <button
              key={c.char}
              type="button"
              role="option"
              aria-selected={!customChar && i === idx}
              onClick={() => {
                setCustom("");
                setIdx(i);
                setFallback(null);
                onSeen(`w-${c.char}`);
              }}
              className={`h-10 w-10 rounded-lg border text-xl ${!customChar && i === idx ? "border-red-700 bg-red-50" : "border-stone-300 bg-white hover:border-red-600"}`}
            >
              {c.char}
            </button>
          ))}
        </div>
        <label className="ml-auto inline-flex items-center gap-2 text-sm">
          Chữ khác:
          <input
            lang="zh-CN"
            value={custom}
            maxLength={2}
            onChange={(e) => {
              setCustom(e.target.value);
              setFallback(null);
            }}
            className="w-16 rounded-lg border border-stone-300 px-2 py-1 text-center text-lg"
            aria-label="Gõ chữ Hán khác"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-xl bg-white p-4">
        <span className="text-5xl">{current.char}</span>
        <div>
          <div className="text-red-700">
            <Reveal kind="pinyin">{current.pinyin}</Reveal>
          </div>
          <div className="text-stone-600">
            <Reveal kind="vi">{current.vi}</Reveal>
          </div>
          {current.from !== current.char && <div className="text-sm text-stone-400">trong từ {current.from}</div>}
        </div>
        <AudioPlayer text={current.char} compact showSpeed={false} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-2" aria-label="Học thứ tự nét với hanzi-writer">
          <h2 className="text-lg font-semibold">Thứ tự nét & quiz</h2>
          <HanziWriterPanel key={current.char} char={current.char} onFallback={setFallback} />
          {fallback && (
            <p role="alert" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
              {fallback}
            </p>
          )}
        </section>
        <section className="space-y-2" aria-label="Khung viết tự do">
          <h2 className="text-lg font-semibold">Khung viết tự do</h2>
          <WritingCanvas key={current.char} guide={current.char} />
        </section>
      </div>
    </div>
  );
}
