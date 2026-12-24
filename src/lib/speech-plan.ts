import { splitPinyin, sandhi, type Syllable } from "./pinyin.ts";
import { SAY_AS } from "./say-as.ts";

export type SpeechPlan = { text: string; syllables?: undefined } | { syllables: Syllable[]; text?: undefined };

/** Chữ Hán → giọng máy; pinyin → file mp3 từng âm; không đọc đúng được thì trả null. */
export function speechPlan(item: string): SpeechPlan | null {
  if (/\p{Script=Han}/u.test(item)) return { text: item };
  const known = SAY_AS[item.normalize("NFC").toLowerCase()];
  if (known) return { text: known };
  const syllables = splitPinyin(item);
  if (!syllables) return null;
  // Cả mục không đánh dấu thanh (ba, pa, da…) thì đọc thanh 1; còn thanh nhẹ lẫn trong từ thì không có file.
  const toneless = syllables.every((s) => s.tone === 0);
  if (!toneless && syllables.some((s) => s.tone === 0)) return null;
  return { syllables: sandhi(syllables) };
}
