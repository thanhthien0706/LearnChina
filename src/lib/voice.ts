// Chọn giọng đọc tiếng Trung. Có giọng nằm trong danh sách nhưng im lặng (vd. Tingting trên Chrome/macOS):
// báo đọc xong ngay mà không lỗi, nên phải tự phát hiện và đổi giọng.
type Voice = { name: string; lang: string };

const PREFERENCE = [/Google/i, /Xiaoxiao|Natural/i, /Flo|Shelley|Sandy/i];
const LAST = /Tingting/i;

const score = (v: Voice) => {
  if (LAST.test(v.name)) return PREFERENCE.length + 1;
  const i = PREFERENCE.findIndex((p) => p.test(v.name));
  return i < 0 ? PREFERENCE.length : i;
};

/** Giọng phổ thông (không lấy Đài Loan, Quảng Đông), giọng tốt nhất đứng đầu. */
export const rankVoices = <T extends Voice>(voices: T[]): T[] =>
  voices.filter((v) => /^(zh|cmn)/i.test(v.lang) && !/HK|TW|yue/i.test(v.lang)).sort((a, b) => score(a) - score(b));

/** Đọc thật tốn hơn 150ms mỗi chữ; xong dưới 60ms mỗi chữ nghĩa là không có tiếng. */
export function wasSilent(text: string, elapsedMs: number): boolean {
  const chars = text.match(/\p{Script=Han}/gu)?.length ?? 0;
  return chars > 0 && elapsedMs < chars * 60;
}
