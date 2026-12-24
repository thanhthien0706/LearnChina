"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@/types/hsk";
import { lessonStudyItems } from "@/lib/study";
import { matchTranscript, type MatchResult } from "@/lib/match";
import { AudioPlayer } from "@/components/AudioPlayer";
import { Reveal } from "@/components/Reveal";
import { ReviewNotice } from "@/components/ReviewNotice";

interface RecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "Chưa được cấp quyền micro. Hãy cho phép micro hoặc nhập tay bên dưới.",
  "service-not-allowed": "Dịch vụ nhận diện giọng nói bị chặn. Hãy nhập tay bên dưới.",
  "no-speech": "Không nghe thấy giọng nói. Hãy thử lại gần micro hơn.",
  "audio-capture": "Không tìm thấy micro. Hãy nhập tay bên dưới.",
  network: "Lỗi mạng khi nhận diện giọng nói (dịch vụ cần kết nối). Hãy nhập tay bên dưới.",
  "language-not-supported": "Trình duyệt không hỗ trợ nhận diện tiếng Trung (zh-CN). Hãy nhập tay bên dưới.",
};

export function SpeakingTab({ lesson, onSeen }: { lesson: Lesson; onSeen: (id: string) => void }) {
  const items = useMemo(
    () => lessonStudyItems(lesson).filter((i) => i.source !== "reading" && i.hanzi.length <= 40),
    [lesson],
  );
  const [idx, setIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<{ transcript: string; match: MatchResult } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const recRef = useRef<Recognition | null>(null);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    // kiểm tra sau khi mount (tránh lệch SSR)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(getRecognitionCtor() !== null);
    return () => recRef.current?.abort();
  }, []);

  if (items.length === 0) {
    return <p className="rounded-lg bg-stone-100 p-4 text-stone-600">Bài này không có câu/từ để luyện nói.</p>;
  }
  const item = items[Math.min(idx, items.length - 1)];

  function choose(i: number) {
    recRef.current?.abort();
    setListening(false);
    setIdx(i);
    setResult(null);
    setError(null);
    setManual("");
  }

  function evaluate(transcript: string) {
    setResult({ transcript, match: matchTranscript(item.hanzi, transcript) });
    onSeen(item.id);
  }

  function start() {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    setError(null);
    setResult(null);
    const rec = new Ctor();
    rec.lang = "zh-CN";
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    rec.onresult = (e) => {
      const alt = Array.from(e.results[0] ?? []).map((a) => a.transcript);
      const best = alt.sort((a, b) => matchTranscript(item.hanzi, b).percent - matchTranscript(item.hanzi, a).percent)[0] ?? "";
      evaluate(best);
    };
    rec.onerror = (e) => {
      setError(ERRORS[e.error] ?? `Lỗi nhận diện giọng nói (${e.error}). Hãy nhập tay bên dưới.`);
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setError("Không bật được micro. Hãy nhập tay bên dưới.");
    }
  }

  return (
    <div className="space-y-6">
      {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
      <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
        <ul className="max-h-96 space-y-0.5 overflow-y-auto rounded-xl border border-stone-200 bg-white p-1" aria-label="Chọn câu luyện nói">
          {items.map((it, i) => (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => choose(i)}
                aria-current={i === idx ? "true" : undefined}
                className={`w-full truncate rounded px-2 py-1 text-left text-sm ${i === idx ? "bg-red-50 font-semibold text-red-800" : "hover:bg-stone-100"}`}
              >
                {it.hanzi}
              </button>
            </li>
          ))}
        </ul>

        <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-5">
          <div className="space-y-1">
            <div className="text-3xl leading-snug">
              <Reveal kind="hanzi">{item.hanzi}</Reveal>
            </div>
            <div className="text-red-700">
              <Reveal kind="pinyin">{item.pinyin}</Reveal>
            </div>
            <div className="text-stone-600">
              <Reveal kind="vi">{item.vi}</Reveal>
            </div>
          </div>
          <AudioPlayer text={item.hanzi} audioKey={item.audioKey} label="Nghe mẫu" />

          <div className="space-y-2 border-t border-stone-200 pt-4">
            {supported ? (
              <button
                type="button"
                onClick={listening ? () => recRef.current?.stop() : start}
                className={`rounded-full px-5 py-2.5 font-semibold text-white ${listening ? "animate-pulse bg-stone-800" : "bg-red-700 hover:bg-red-800"}`}
              >
                {listening ? "● Đang nghe… (bấm để dừng)" : "🎤 Bấm và đọc câu trên"}
              </button>
            ) : (
              <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
                Trình duyệt này chưa hỗ trợ nhận diện giọng nói (Web Speech Recognition). Hãy dùng Chrome/Edge hoặc nhập tay bên dưới.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-amber-800">
                {error}
              </p>
            )}
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (manual.trim()) evaluate(manual.trim());
              }}
            >
              <label className="sr-only" htmlFor="manual-transcript">
                Nhập tay câu đã đọc
              </label>
              <input
                id="manual-transcript"
                lang="zh-CN"
                value={manual}
                onChange={(e) => setManual(e.target.value)}
                placeholder="Hoặc gõ/dán chữ Hán bạn đã đọc…"
                className="min-w-48 flex-1 rounded-lg border border-stone-300 px-3 py-2"
              />
              <button type="submit" className="rounded-lg bg-stone-800 px-4 py-2 text-white">
                So khớp
              </button>
            </form>
          </div>

          {result && (
            <div className="space-y-2 rounded-lg bg-stone-50 p-4" aria-live="polite">
              <div className="flex items-baseline gap-3">
                <span className={`text-4xl font-bold ${result.match.percent >= 80 ? "text-green-700" : result.match.percent >= 50 ? "text-amber-600" : "text-red-700"}`}>
                  {result.match.percent}%
                </span>
                <span className="text-sm text-stone-500">khớp với câu chuẩn</span>
              </div>
              <div className="text-2xl leading-relaxed">
                {result.match.target.map((c, i) => (
                  <span key={i} className={c.ok ? "text-green-700" : "rounded bg-red-100 text-red-700 underline decoration-wavy"}>
                    {c.ch}
                  </span>
                ))}
              </div>
              <div className="text-sm text-stone-600">
                Máy nghe được: <span className="text-base">{result.transcript || "(trống)"}</span>
              </div>
              {result.match.extra.length > 0 && <div className="text-xs text-stone-500">Ký tự thừa/lệch: {result.match.extra.join(" ")}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
