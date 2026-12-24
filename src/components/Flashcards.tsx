"use client";

import { useState } from "react";
import type { VocabItem } from "@/types/hsk";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Reveal } from "@/components/Reveal";

export function Flashcards({
  items,
  level,
  lessonId,
  onSeen,
}: {
  items: VocabItem[];
  level: string;
  lessonId: string;
  onSeen: (id: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  if (items.length === 0) return null;
  const safeIndex = Math.min(index, items.length - 1);
  const card = items[safeIndex];

  const go = (d: number) => {
    setFlipped(false);
    setIndex((safeIndex + d + items.length) % items.length);
  };
  const flip = () => {
    setFlipped((f) => !f);
    onSeen(card.id);
  };

  return (
    <section aria-label="Flashcard" className="space-y-3">
      <div className="flex items-center justify-between text-sm text-stone-500">
        <span>
          Thẻ {safeIndex + 1}/{items.length}
        </span>
        <span>Bấm vào thẻ để lật</span>
      </div>
      <div
        role="button"
        tabIndex={0}
        aria-label={flipped ? "Mặt sau, bấm để lật lại" : "Mặt trước, bấm để lật"}
        onClick={flip}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            flip();
          } else if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
        }}
        className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-red-600"
      >
        {!flipped ? (
          <>
            <Reveal kind="hanzi" className="text-6xl font-medium leading-tight">
              {card.hanzi}
            </Reveal>
            {card.kind === "phrase" && <span className="text-xs text-stone-400">mẫu câu</span>}
          </>
        ) : (
          <>
            <span className="text-3xl">{card.hanzi}</span>
            <Reveal kind="pinyin" className="text-xl text-red-700">
              {card.pinyin}
            </Reveal>
            <Reveal kind="vi" className="text-lg text-stone-800">
              {card.vi}
            </Reveal>
            {card.example && card.example.hanzi && (
              <div className="mt-2 w-full max-w-md rounded-lg bg-stone-50 p-3 text-left text-sm">
                <div className="text-base">{card.example.hanzi}</div>
                <Reveal kind="pinyin" className="text-red-700">
                  {card.example.pinyin}
                </Reveal>
                <div>
                  <Reveal kind="vi" className="text-stone-600">
                    {card.example.vi}
                  </Reveal>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={() => go(-1)} className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-100">
          ← Trước
        </button>
        <AudioPlayer text={card.hanzi} audioKey={`${level}/${lessonId}/${card.id}`} compact onPlayed={() => onSeen(card.id)} />
        <button type="button" onClick={() => go(1)} className="rounded-lg border border-stone-300 px-4 py-2 text-sm hover:bg-stone-100">
          Sau →
        </button>
      </div>
    </section>
  );
}
