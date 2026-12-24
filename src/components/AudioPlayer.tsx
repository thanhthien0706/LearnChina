"use client";

import { useEffect, useRef, useState } from "react";
import { setPrefs, usePrefs } from "@/lib/prefs";
import { speak, stopSpeaking, type SpeakResult } from "@/lib/tts";

const MESSAGES: Record<string, string> = {
  unsupported: "Trình duyệt không hỗ trợ đọc giọng nói.",
  "no-voice": "Máy chưa có giọng zh-CN. Hãy cài giọng tiếng Trung trong cài đặt hệ điều hành.",
  error: "Không phát được âm thanh.",
};

export function AudioPlayer({
  text,
  audioKey,
  label,
  compact = false,
  showSpeed = true,
  onPlayed,
}: {
  text: string;
  audioKey?: string;
  label?: string;
  compact?: boolean;
  showSpeed?: boolean;
  onPlayed?: () => void;
}) {
  const { speed } = usePrefs();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function toggle() {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setError(null);
    setPlaying(true);
    const res: SpeakResult = await speak({ text, speed, audioKey });
    if (!mounted.current) return;
    setPlaying(false);
    if (res.ok) onPlayed?.();
    else setError(MESSAGES[res.reason]);
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Dừng" : `Nghe ${label ?? text}`}
        className={`inline-flex items-center justify-center rounded-full bg-red-700 text-white hover:bg-red-800 ${
          compact ? "h-8 w-8 text-sm" : "h-10 px-4 text-base"
        }`}
      >
        {playing ? "■" : "▶"}
        {!compact && <span className="ml-2">{playing ? "Dừng" : (label ?? "Nghe")}</span>}
      </button>
      {showSpeed && (
        <span className="inline-flex overflow-hidden rounded-full border border-stone-300 text-xs" role="group" aria-label="Tốc độ">
          {([0.7, 1] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={speed === s}
              onClick={() => setPrefs({ speed: s })}
              className={`px-2 py-1 ${speed === s ? "bg-stone-800 text-white" : "bg-white text-stone-600"}`}
            >
              {s === 1 ? "1.0x" : "0.7x"}
            </button>
          ))}
        </span>
      )}
      {error && (
        <span role="alert" className="text-xs text-amber-700">
          {error}
        </span>
      )}
    </span>
  );
}
