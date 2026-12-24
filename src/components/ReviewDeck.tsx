"use client";
import { Icon } from "./Icon";
import Link from "next/link";
import { useState } from "react";
import { chineseChars, type Card } from "@/lib/course";
import { getState, update, useStore } from "@/lib/store";
import { dayString, nextInterval, schedule, type Grade } from "@/lib/srs";
import { Speak, say } from "./Speak";
import { Writer } from "./Writer";

const MODES = { doc: "Đọc", nghe: "Nghe", viet: "Viết" } as const;
type Mode = keyof typeof MODES;

export function ReviewDeck({ cards }: { cards: Card[] }) {
  const state = useStore();
  const [mode, setMode] = useState<Mode>("doc");
  const [queue, setQueue] = useState<Card[] | null>(null);
  const [shown, setShown] = useState(false);
  const [turn, setTurn] = useState(0);

  if (!state) return <p>Đang tải…</p>;
  const mine = cards.filter((c) => state.cards[c.id]);
  const due = mine.filter((c) => state.cards[c.id].due <= dayString());

  function show(q: Card[]) {
    setQueue(q);
    setShown(false);
    if (mode === "nghe" && q[0]) say([q[0].zh]);
  }

  function grade(g: Grade) {
    const [card, ...rest] = queue!;
    const review = getState().cards[card.id];
    // Ôn thêm thẻ chưa đến hạn mà nhớ được thì giữ nguyên lịch.
    if (review && (g === 0 || review.due <= dayString()))
      update((s) => ({ cards: { ...s.cards, [card.id]: schedule(review, g) } }));
    setTurn(turn + 1);
    show(g === 0 ? [...rest, card] : rest);
  }

  const modes = (
    <div className="row center">
      {(Object.keys(MODES) as Mode[]).map((m) => (
        <button type="button" key={m} className={m === mode ? "chip on" : "chip"} onClick={() => (setMode(m), setQueue(null))}>{MODES[m]}</button>
      ))}
    </div>
  );
  const shuffle = (list: Card[]) => [...list].sort(() => Math.random() - 0.5);

  const card = queue?.[0];
  if (!card)
    return (
      <>
        <h1>Ôn tập ngắt quãng</h1>
        {modes}
        <section className="card center">
          {mine.length === 0 ? (
            <p>Chưa có thẻ nào. Hãy <Link href="/">hoàn thành một buổi học</Link> hoặc bấm “+ Ôn” ở từ, câu cần nhớ.</p>
          ) : (
            <>
              {queue && <p><Icon name="check" size={18} /> Xong lượt ôn này.</p>}
              <p><b>{due.length}</b> thẻ đến hạn · {mine.length} thẻ trong bộ</p>
              <button type="button" className="btn big primary" disabled={!due.length} onClick={() => show(shuffle(due))}>Bắt đầu ôn</button>
              <button type="button" className="btn" onClick={() => show(shuffle(mine))}>Luyện lại tất cả</button>
            </>
          )}
        </section>
      </>
    );

  const review = state.cards[card.id];
  return (
    <>
      {modes}
      <p className="muted center">Còn {queue!.length} thẻ</p>
      <section className="card center">
        {!shown && mode === "doc" && <div className="zh huge" lang="zh-CN">{card.zh}</div>}
        {mode === "nghe" && <button type="button" className="btn big" onClick={() => say([card.zh])}><Icon name="volume" size={18} /> Nghe lại</button>}
        {mode === "viet" && (
          <>
            <p className="huge-vi">{card.vi || card.py}</p>
            {card.kind === "word" ? (
              <>
                <p className="muted">{card.py}</p>
                {chineseChars(card.zh).map((ch, i) => <Writer key={`${turn}.${card.id}.${i}`} char={ch} startHidden />)}
              </>
            ) : (
              <>
                <Speak text={card.zh} />
                <textarea key={`${turn}.${card.id}`} lang="zh-CN" rows={2} placeholder="Gõ lại câu bằng chữ Hán" aria-label="Viết câu trả lời" />
              </>
            )}
          </>
        )}
        {shown ? (
          <>
            <div className="zh huge" lang="zh-CN">{card.zh}</div>
            <p className="py">{card.py} <Speak text={card.zh} /></p>
            <p>{card.vi}</p>
            <p className="muted">Bài {card.lesson}</p>
            <div className="row center">
              {(["Quên", "Khó", "Được", "Dễ"] as const).map((label, g) => (
                <button type="button" key={label} className="btn" onClick={() => grade(g as Grade)}>
                  {label}
                  <small>{g === 0 ? "hỏi lại" : review?.due <= dayString() ? `${nextInterval(review, g as Grade)} ngày` : "giữ lịch"}</small>
                </button>
              ))}
            </div>
          </>
        ) : (
          <button type="button" className="btn big primary" onClick={() => setShown(true)}>Hiện đáp án</button>
        )}
      </section>
    </>
  );
}
