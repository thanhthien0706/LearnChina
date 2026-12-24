// Ôn tập ngắt quãng, rút gọn từ SM-2 / Anki.
export type Review = { ease: number; interval: number; reps: number; due: string };
export type Grade = 0 | 1 | 2 | 3; // Quên, Khó, Được, Dễ

export function dayString(date = new Date(), plus = 0): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() + plus);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const newReview = (today = new Date()): Review => ({ ease: 2.5, interval: 0, reps: 0, due: dayString(today) });

export function nextInterval(r: Review, grade: Grade): number {
  if (grade === 0) return 0;
  if (grade === 1) return Math.max(1, Math.round(r.interval * 1.2));
  const good = r.reps === 0 ? 1 : r.reps === 1 ? 6 : Math.round(r.interval * r.ease);
  return grade === 2 ? good : Math.max(4, Math.round(good * 1.3));
}

export function schedule(r: Review, grade: Grade, today = new Date()): Review {
  const interval = nextInterval(r, grade);
  const ease = Math.max(1.3, r.ease + [-0.2, -0.15, 0, 0.15][grade]);
  return { ease, interval, reps: grade === 0 ? 0 : r.reps + 1, due: dayString(today, interval) };
}
