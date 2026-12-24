"use client";
import { audioUrl } from "./pinyin";
import { speechPlan } from "./speech-plan";
import { rankVoices, wasSilent } from "./voice";
import { getState } from "./store";

let token = 0;
let audio: HTMLAudioElement | null = null;

export function stop() {
  token++;
  audio?.pause();
  window.speechSynthesis?.cancel();
}

const silentVoices = new Set<string>();
let speaking: SpeechSynthesisUtterance | null = null; // giữ tham chiếu để Chrome không thu hồi giữa chừng

function utter(text: string, voice: SpeechSynthesisVoice | null): Promise<{ error: string | null; ms: number }> {
  return new Promise((resolve) => {
    const u = (speaking = new SpeechSynthesisUtterance(text));
    u.lang = "zh-CN";
    u.voice = voice;
    u.rate = getState().rate;
    const start = performance.now();
    const done = (error: string | null) => resolve({ error, ms: performance.now() - start });
    u.onend = () => done(null);
    u.onerror = (e) => done(e.error);
    speechSynthesis.speak(u);
  });
}

async function tts(text: string): Promise<string | null> {
  if (!("speechSynthesis" in window)) return "Trình duyệt này không có giọng đọc.";
  const all = speechSynthesis.getVoices();
  const zh = rankVoices(all);
  if (all.length && !zh.length) return "Máy chưa cài giọng đọc tiếng Trung (zh-CN).";
  const usable = zh.filter((v) => !silentVoices.has(v.name));
  const mine = token;
  // Danh sách rỗng (chưa tải xong) thì để trình duyệt tự chọn theo lang.
  for (const voice of usable.length ? usable : [null]) {
    const { error, ms } = await utter(text.replaceAll("/", "，"), voice);
    if (mine !== token || error === "canceled" || error === "interrupted") return null;
    if (!error && !wasSilent(text, ms)) return null;
    if (voice) silentVoices.add(voice.name);
  }
  return "Không phát được giọng đọc tiếng Trung.";
}

function playFile(url: string): Promise<string | null> {
  return new Promise((resolve) => {
    audio = new Audio(url);
    audio.playbackRate = getState().rate < 0.7 ? 0.75 : 1;
    const fail = () => resolve("Chưa có / không tải được âm thanh cho âm này (cần mạng).");
    audio.onended = () => resolve(null);
    audio.onpause = () => resolve(null);
    audio.onerror = fail;
    audio.play().catch(fail);
  });
}

/** Phát lần lượt các mục. Trả về thông báo lỗi nếu có. */
export async function speak(items: string[], onIndex?: (i: number) => void): Promise<string | null> {
  stop();
  const mine = token;
  let error: string | null = null;
  for (const [i, item] of items.entries()) {
    if (mine !== token) break;
    onIndex?.(i);
    const plan = speechPlan(item);
    if (!plan) continue;
    if (plan.text !== undefined) error ??= await tts(plan.text);
    else
      for (const s of plan.syllables) {
        if (mine !== token) break;
        const failed = await playFile(audioUrl(s));
        error ??= failed;
      }
    if (items.length > 1 && mine === token) await new Promise((r) => setTimeout(r, 400));
  }
  if (mine === token) onIndex?.(-1);
  return error;
}
