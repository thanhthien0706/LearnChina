// So câu máy nghe được với câu mẫu theo từng âm tiết pinyin.
// Máy trả về chữ Hán nên đồng âm (他/她) được tính đúng.
import { pinyin } from "pinyin-pro";
import { speechPlan } from "./speech-plan.ts";

export type Mark = "ok" | "tone" | "miss"; // đúng · đúng âm sai thanh · sai hoặc thiếu
export type Unit = { label: string; base: string; tone: number };

const DIGITS = "零一二三四五六七八九";

function readNumber(s: string): string {
  if (s.length > 4 || (s.length > 1 && s[0] === "0")) return Array.from(s, (d) => DIGITS[+d]).join("");
  let n = +s;
  if (n === 0) return "零";
  let out = "";
  let gap = false;
  for (const [value, unit] of [[1000, "千"], [100, "百"], [10, "十"], [1, ""]] as const) {
    const d = Math.floor(n / value);
    n %= value;
    if (!d) gap = out !== "";
    else {
      out += (gap ? "零" : "") + (d === 2 && value >= 100 ? "两" : DIGITS[d]) + unit;
      gap = false;
    }
  }
  return out.replace(/^一十/, "十").replace(/^两百/, "二百");
}

/** Chữ Hán → âm tiết. Máy hay trả số dạng "200", và hay bỏ 儿 uốn lưỡi. */
function hanziUnits(text: string): Unit[] {
  const zh = text.replace(/\d+/g, readNumber).replace(/(?<=\p{Script=Han})儿(?!子)/gu, "");
  const chars = zh.match(/\p{Script=Han}/gu) ?? [];
  const syllables = pinyin(chars.join(""), { toneType: "num", type: "array" });
  return syllables.map((s, i) => ({ label: chars[i], base: s.replace(/\d/, ""), tone: +(s.match(/\d/)?.[0] ?? 0) }));
}

export function targetUnits(item: string): Unit[] {
  const plan = speechPlan(item);
  if (!plan) return [];
  if (plan.text !== undefined) return hanziUnits(plan.text);
  return plan.syllables.map((s) => ({ label: s.base, base: s.base, tone: s.tone }));
}

/** Đánh dấu từng âm tiết mẫu, ghép theo dãy con chung dài nhất. */
export function compare(target: string, heard: string): (Unit & { mark: Mark })[] {
  const want = targetUnits(target);
  const got = hanziUnits(heard);
  const same = (a: Unit, b: Unit) => a.base === b.base;
  const toneOk = (a: Unit, b: Unit) => !a.tone || !b.tone || a.tone === b.tone;
  const score = Array.from({ length: want.length + 1 }, () => new Array<number>(got.length + 1).fill(0));
  const gain = (i: number, j: number) => (same(want[i], got[j]) ? (toneOk(want[i], got[j]) ? 3 : 2) : 0);
  for (let i = want.length - 1; i >= 0; i--)
    for (let j = got.length - 1; j >= 0; j--)
      score[i][j] = Math.max(score[i + 1][j], score[i][j + 1], gain(i, j) ? gain(i, j) + score[i + 1][j + 1] : 0);
  const marks: Mark[] = want.map(() => "miss");
  for (let i = 0, j = 0; i < want.length && j < got.length; ) {
    if (gain(i, j) && score[i][j] === gain(i, j) + score[i + 1][j + 1]) {
      marks[i] = toneOk(want[i], got[j]) ? "ok" : "tone";
      i++;
      j++;
    } else if (score[i][j] === score[i + 1][j]) i++;
    else j++;
  }
  return want.map((u, i) => ({ ...u, mark: marks[i] }));
}
