"use client";

import { useEffect, useRef, useState } from "react";
import type HanziWriterType from "hanzi-writer";

type Status = "loading" | "ready" | "fallback";

/**
 * Tích hợp hanzi-writer: animation thứ tự nét + quiz vẽ nét.
 * Dữ liệu nét tải từ CDN; nếu thiếu mạng/không có dữ liệu cho chữ → status "fallback"
 * và báo cho cha (onFallback) để dùng khung WritingCanvas thay thế.
 */
export function HanziWriterPanel({ char, onFallback }: { char: string; onFallback?: (reason: string) => void }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriterType | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [message, setMessage] = useState<string>("");
  const [quizzing, setQuizzing] = useState(false);
  const onFallbackRef = useRef(onFallback);

  useEffect(() => {
    onFallbackRef.current = onFallback;
  }, [onFallback]);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = "";
    setStatus("loading");
    setMessage("");
    setQuizzing(false);

    (async () => {
      try {
        const { default: HanziWriter } = await import("hanzi-writer");
        if (cancelled) return;
        const writer = HanziWriter.create(host, char, {
          width: 300,
          height: 300,
          padding: 12,
          showOutline: true,
          strokeAnimationSpeed: 1,
          delayBetweenStrokes: 250,
          strokeColor: "#1c1917",
          outlineColor: "#d6d3d1",
          drawingColor: "#b91c1c",
          highlightColor: "#b91c1c",
          showHintAfterMisses: 2,
          onLoadCharDataSuccess: () => {
            if (!cancelled) setStatus("ready");
          },
          onLoadCharDataError: () => {
            if (cancelled) return;
            setStatus("fallback");
            const reason = "Không tải được dữ liệu nét (thiếu mạng hoặc chữ chưa có dữ liệu). Dùng khung viết tự do bên cạnh.";
            setMessage(reason);
            onFallbackRef.current?.(reason);
          },
        });
        writerRef.current = writer;
      } catch {
        if (cancelled) return;
        setStatus("fallback");
        const reason = "Không khởi tạo được hanzi-writer. Dùng khung viết tự do bên cạnh.";
        setMessage(reason);
        onFallbackRef.current?.(reason);
      }
    })();

    return () => {
      cancelled = true;
      writerRef.current?.cancelQuiz();
      writerRef.current = null;
      host.innerHTML = "";
    };
  }, [char]);

  function animate() {
    setQuizzing(false);
    writerRef.current?.cancelQuiz();
    writerRef.current?.showCharacter();
    void writerRef.current?.animateCharacter();
  }
  function quiz() {
    const w = writerRef.current;
    if (!w) return;
    setMessage("");
    setQuizzing(true);
    void w.quiz({
      onComplete: (s) => {
        setQuizzing(false);
        setMessage(s.totalMistakes === 0 ? "Tuyệt vời! Không sai nét nào." : `Hoàn thành, sai ${s.totalMistakes} lần.`);
      },
    });
  }

  const ready = status === "ready";
  return (
    <div className="space-y-3">
      <div
        ref={hostRef}
        role="img"
        aria-label={`Chữ ${char} với ô mễ tự, dùng để xem thứ tự nét và tập vẽ`}
        className="relative mx-auto h-[300px] w-[300px] overflow-hidden rounded-xl border border-stone-300 bg-[#fffdf8] [&>svg]:relative [&>svg]:z-10"
        style={{
          backgroundImage:
            "linear-gradient(to right, transparent calc(50% - 0.5px), rgba(185,28,28,.35) calc(50% - 0.5px), rgba(185,28,28,.35) calc(50% + 0.5px), transparent calc(50% + 0.5px)), linear-gradient(to bottom, transparent calc(50% - 0.5px), rgba(185,28,28,.35) calc(50% - 0.5px), rgba(185,28,28,.35) calc(50% + 0.5px), transparent calc(50% + 0.5px)), linear-gradient(to top right, transparent calc(50% - 0.5px), rgba(185,28,28,.25) calc(50% - 0.5px), rgba(185,28,28,.25) calc(50% + 0.5px), transparent calc(50% + 0.5px)), linear-gradient(to bottom right, transparent calc(50% - 0.5px), rgba(185,28,28,.25) calc(50% - 0.5px), rgba(185,28,28,.25) calc(50% + 0.5px), transparent calc(50% + 0.5px))",
        }}
      />
      <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
        <button type="button" onClick={animate} disabled={!ready} className="rounded-lg bg-red-700 px-4 py-1.5 text-white enabled:hover:bg-red-800 disabled:opacity-40">
          ▶ Xem thứ tự nét
        </button>
        <button type="button" onClick={quiz} disabled={!ready || quizzing} className="rounded-lg bg-stone-800 px-4 py-1.5 text-white enabled:hover:bg-stone-900 disabled:opacity-40">
          ✎ Vẽ theo nét (quiz)
        </button>
      </div>
      <p role="status" className="min-h-5 text-center text-sm text-stone-600">
        {status === "loading" ? "Đang tải dữ liệu nét…" : message || (quizzing ? "Hãy vẽ từng nét theo đúng thứ tự." : "")}
      </p>
    </div>
  );
}
