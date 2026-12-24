/**
 * Audio adapter. Thứ tự ưu tiên:
 *  1. File mp3 tĩnh  public/audio/<level>/<lessonId>/<itemId>.mp3  (nếu tồn tại)
 *  2. Route server /api/tts (Google Cloud TTS) — chỉ khi NEXT_PUBLIC_TTS_SERVER=true và server có key
 *  3. Web Speech API (speechSynthesis, zh-CN) — miễn phí, chạy trên trình duyệt
 * Mọi bước thất bại đều rơi xuống bước tiếp theo; nếu không còn gì, trả về { ok:false, reason }.
 */

export type Speed = 0.7 | 1;

export interface SpeakRequest {
  text: string;
  speed: Speed;
  /** khoá để tìm mp3 tĩnh, ví dụ "hsk1/l01/v001" */
  audioKey?: string;
}

export type SpeakResult =
  | { ok: true; engine: "static" | "server" | "webspeech" }
  | { ok: false; reason: "unsupported" | "no-voice" | "error" };

const staticCache = new Map<string, boolean>();
let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (current) {
    current.pause();
    current = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

async function staticExists(url: string): Promise<boolean> {
  const cached = staticCache.get(url);
  if (cached !== undefined) return cached;
  try {
    const res = await fetch(url, { method: "HEAD" });
    const ok = res.ok && (res.headers.get("content-type") ?? "").includes("audio");
    staticCache.set(url, ok);
    return ok;
  } catch {
    staticCache.set(url, false);
    return false;
  }
}

function playUrl(url: string, speed: Speed): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.playbackRate = speed;
    current = audio;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("audio error"));
    audio.play().catch(reject);
  });
}

export function getChineseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "zh-CN") ??
    voices.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith("zh")) ??
    null
  );
}

export function hasWebSpeechTts(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function speakWebSpeech(text: string, speed: Speed): Promise<SpeakResult> {
  return new Promise((resolve) => {
    if (!hasWebSpeechTts()) return resolve({ ok: false, reason: "unsupported" });
    const synth = window.speechSynthesis;
    const go = () => {
      const voice = getChineseVoice();
      if (!voice && synth.getVoices().length > 0) {
        // có giọng khác nhưng không có zh-CN: vẫn thử với lang zh-CN, nếu không đọc được sẽ báo no-voice
      }
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-CN";
      if (voice) u.voice = voice;
      u.rate = speed;
      u.onend = () => resolve({ ok: true, engine: "webspeech" });
      u.onerror = (e) => resolve({ ok: false, reason: e.error === "not-allowed" ? "error" : voice ? "error" : "no-voice" });
      synth.cancel();
      synth.speak(u);
    };
    if (synth.getVoices().length === 0) {
      let done = false;
      const t = setTimeout(() => {
        if (!done) {
          done = true;
          go();
        }
      }, 600);
      synth.addEventListener(
        "voiceschanged",
        () => {
          if (!done) {
            done = true;
            clearTimeout(t);
            go();
          }
        },
        { once: true },
      );
    } else go();
  });
}

export async function speak(req: SpeakRequest): Promise<SpeakResult> {
  stopSpeaking();
  // 1) mp3 tĩnh
  if (req.audioKey) {
    const url = `/audio/${req.audioKey}.mp3`;
    if (await staticExists(url)) {
      try {
        await playUrl(url, req.speed);
        return { ok: true, engine: "static" };
      } catch {
        /* rơi xuống bước sau */
      }
    }
  }
  // 2) route server
  if (process.env.NEXT_PUBLIC_TTS_SERVER === "true") {
    try {
      const res = await fetch(`/api/tts?text=${encodeURIComponent(req.text)}&speed=${req.speed}`);
      if (res.ok && (res.headers.get("content-type") ?? "").includes("audio")) {
        const blobUrl = URL.createObjectURL(await res.blob());
        try {
          // tốc độ đã được áp dụng phía server (speakingRate); không đổi playbackRate nữa
          await playUrl(blobUrl, 1);
          return { ok: true, engine: "server" };
        } finally {
          URL.revokeObjectURL(blobUrl);
        }
      }
    } catch {
      /* rơi xuống Web Speech */
    }
  }
  // 3) Web Speech API
  return speakWebSpeech(req.text, req.speed);
}
