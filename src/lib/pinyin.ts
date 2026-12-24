// Tách chuỗi pinyin thành âm tiết để phát file mp3 từng âm.
const TONES: Record<string, [string, number]> = {};
for (const [base, marked] of Object.entries({ a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ" }))
  Array.from(marked).forEach((ch, i) => (TONES[ch] = [base, i + 1]));

const INITIAL = "(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])";
const FINAL =
  "(?:iang|iong|uang|ueng|ang|eng|ing|ong|ian|iao|uai|uan|üan|ai|ei|ao|ou|an|en|er|ia|ie|iu|in|ua|uo|ui|un|üe|ue|ün|a|o|e|i|u|ü)";
const WITH_INITIAL = new RegExp(`^${INITIAL}${FINAL}$`);
const BARE = new RegExp(`^${FINAL}$`);

export type Syllable = { base: string; tone: number }; // tone 0 = thanh nhẹ

function splitWord(word: string): Syllable[] | null {
  const chars = Array.from(word);
  const plain = chars.map((c) => TONES[c]?.[0] ?? c).join("");
  const walk = (start: number): Syllable[] | null => {
    if (start === plain.length) return [];
    for (let end = Math.min(plain.length, start + 6); end > start; end--) {
      const base = plain.slice(start, end);
      // Trong cùng một từ, âm tiết sau không được bắt đầu bằng nguyên âm (quy tắc dấu cách âm).
      if (!WITH_INITIAL.test(base) && !(start === 0 && BARE.test(base))) continue;
      const tones = chars.slice(start, end).flatMap((c) => (TONES[c] ? [TONES[c][1]] : []));
      if (tones.length > 1) continue;
      const rest = walk(end);
      if (rest) return [{ base, tone: tones[0] ?? 0 }, ...rest];
    }
    return null;
  };
  return walk(0);
}

/** null nếu không phải pinyin hợp lệ. */
export function splitPinyin(text: string): Syllable[] | null {
  const words = text.normalize("NFC").toLowerCase().split(/[^a-zāáǎàēéěèīíǐìōóǒòūúǔùüǖǘǚǜ]+/).filter(Boolean);
  if (!words.length) return null;
  const out: Syllable[] = [];
  for (const word of words) {
    const s = splitWord(word);
    if (!s) return null;
    out.push(...s);
  }
  return out;
}

/** Biến điệu hai thanh 3 liền nhau: âm đầu đọc thành thanh 2. */
export const sandhi = (s: Syllable[]): Syllable[] =>
  s.map((x, i) => (x.tone === 3 && s[i + 1]?.tone === 3 ? { ...x, tone: 2 } : x));

export function audioUrl({ base, tone }: Syllable): string {
  const name = base.replace("ü", "v").replace(/^([nl])ue$/, "$1ve");
  return `https://cdn.jsdelivr.net/gh/hugolpz/audio-cmn@master/64k/syllabs/cmn-${name}${tone || 1}.mp3`;
}
