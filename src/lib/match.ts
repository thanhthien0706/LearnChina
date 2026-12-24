/** So khớp transcript nhận diện giọng nói với chữ Hán chuẩn (theo từng ký tự, dùng LCS). */

const PUNCT = /[\s\u3000-\u303f\uff00-\uffef.,!?;:'"“”‘’()\[\]{}\-—…·、。，！？；：（）《》]/g;

export function normalizeHanzi(s: string): string {
  return Array.from(s.replace(PUNCT, "")).join("");
}

export interface MatchResult {
  /** 0–100 */
  percent: number;
  /** từng ký tự của câu chuẩn: đúng hay lệch */
  target: { ch: string; ok: boolean }[];
  /** ký tự thừa trong transcript (không khớp) */
  extra: string[];
}

export function matchTranscript(target: string, transcript: string): MatchResult {
  const t = Array.from(normalizeHanzi(target));
  const s = Array.from(normalizeHanzi(transcript));
  const n = t.length;
  const m = s.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = t[i - 1] === s[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const okT = new Array<boolean>(n).fill(false);
  const usedS = new Array<boolean>(m).fill(false);
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    if (t[i - 1] === s[j - 1]) {
      okT[i - 1] = true;
      usedS[j - 1] = true;
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  const lcs = dp[n][m];
  const denom = Math.max(n, m, 1);
  return {
    percent: n === 0 ? 0 : Math.round((lcs / denom) * 100),
    target: t.map((ch, k) => ({ ch, ok: okT[k] })),
    extra: s.filter((_, k) => !usedS[k]),
  };
}
