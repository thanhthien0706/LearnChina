"use client";
import { Icon } from "./Icon";
import { useEffect, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import { say } from "./Speak";

/** Một ô chữ: xem thứ tự nét, hoặc tự viết bằng chuột / ngón tay (Hanzi Writer chấm từng nét). */
export function Writer({ char, startHidden = false }: { char: string; startHidden?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const writer = useRef<HanziWriter | null>(null);
  const [status, setStatus] = useState("");

  function quiz(outline: boolean) {
    const w = writer.current;
    if (!w) return;
    w.cancelQuiz();
    if (outline) w.showOutline();
    else w.hideOutline();
    w.hideCharacter();
    setStatus(outline ? "Viết theo nét mờ" : "Viết theo trí nhớ");
    w.quiz({
      showHintAfterMisses: 2,
      onComplete: ({ totalMistakes }) => setStatus(totalMistakes ? `Xong, sai ${totalMistakes} lần` : "Xong, đúng hết"),
    });
  }

  useEffect(() => {
    const el = box.current!;
    el.innerHTML = "";
    setStatus("");
    writer.current = HanziWriter.create(el, char, {
      width: 220,
      height: 220,
      padding: 8,
      showCharacter: false,
      showOutline: !startHidden,
      onLoadCharDataError: () => setStatus("Không tải được nét chữ (cần mạng)."),
    });
    quiz(!startHidden);
    return () => writer.current?.cancelQuiz();
  }, [char, startHidden]);

  function animate() {
    writer.current?.cancelQuiz();
    writer.current?.animateCharacter();
    setStatus("Xem thứ tự nét");
  }

  return (
    <div className="writer">
      <div ref={box} className="grid" />
      <div className="row center">
        <button type="button" className="btn" onClick={animate}><Icon name="play" size={16} /> Xem nét</button>
        <button type="button" className="btn" onClick={() => quiz(true)}><Icon name="pencil" size={16} /> Tô theo</button>
        <button type="button" className="btn" onClick={() => quiz(false)}><Icon name="eyeOff" size={16} /> Tự nhớ</button>
        <button type="button" className="icon" onClick={() => say([char])} aria-label="Nghe"><Icon name="volume" /></button>
      </div>
      <p className="muted" aria-live="polite">{status}</p>
    </div>
  );
}

export function WriteSet({ chars }: { chars: string[] }) {
  const [index, setIndex] = useState(0);
  return (
    <div>
      <div className="chips">
        {chars.map((c, i) => (
          <button type="button" key={i} className={i === index ? "chip on" : "chip"} onClick={() => setIndex(i)}>
            {c}
          </button>
        ))}
      </div>
      <Writer char={chars[index] ?? chars[0]} />
    </div>
  );
}
