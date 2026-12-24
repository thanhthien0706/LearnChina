"use client";

import { useCallback, useEffect, useState } from "react";
import { newCard, toDateStr, type Skill, type SrsCard, type StudyPlanSettings } from "@/lib/study-plan";

/** Tiến độ lưu theo cấp độ: localStorage["hsk_progress:<level>"] */
export interface Progress {
  lastLesson?: string;
  lastTab?: string;
  /** đã học (đã lật/nghe/…): itemId -> thời điểm */
  seen: Record<string, number>;
  /** đã học theo kỹ năng: skill -> itemId -> thời điểm */
  skillSeen: Partial<Record<Skill, Record<string, number>>>;
  /** kết quả bài trắc nghiệm theo khóa "<lessonId>:<kind>" */
  scores: Record<string, { best: number; total: number; at: number }>;
  /** thẻ SRS: itemId -> thẻ */
  srs: Record<string, SrsCard>;
  studyPlan?: StudyPlanSettings;
}

const EMPTY: Progress = { seen: {}, skillSeen: {}, scores: {}, srs: {} };
export const progressKey = (level: string) => `hsk_progress:${level}`;

/** Mục từ vựng/mẫu câu (v001, p01-02) được tạo thẻ SRS khi học lần đầu. */
const SRS_ITEM = /^(v\d+|p\d+-\d+)$/;

export function readProgress(level: string): Progress {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(progressKey(level));
    if (!raw) return EMPTY;
    const p = JSON.parse(raw) as Partial<Progress>;
    return {
      ...EMPTY,
      ...p,
      seen: p.seen ?? {},
      skillSeen: p.skillSeen ?? {},
      scores: p.scores ?? {},
      srs: p.srs ?? {},
    };
  } catch {
    return EMPTY;
  }
}

export function useProgress(level: string) {
  const [progress, setProgress] = useState<Progress>(EMPTY);

  useEffect(() => {
    // nạp từ localStorage sau khi hydrate để tránh lệch SSR
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProgress(readProgress(level));
  }, [level]);

  const update = useCallback(
    (fn: (p: Progress) => Progress) => {
      setProgress((prev) => {
        const next = fn(prev);
        try {
          window.localStorage.setItem(progressKey(level), JSON.stringify(next));
        } catch {
          /* localStorage đầy/bị chặn: bỏ qua, tiến độ chỉ tồn tại trong phiên */
        }
        return next;
      });
    },
    [level],
  );

  const markSeen = useCallback(
    (itemId: string, skill?: Skill) =>
      update((p) => {
        const now = Date.now();
        let next = p.seen[itemId] ? p : { ...p, seen: { ...p.seen, [itemId]: now } };
        if (skill && !p.skillSeen[skill]?.[itemId]) {
          next = { ...next, skillSeen: { ...next.skillSeen, [skill]: { ...next.skillSeen[skill], [itemId]: now } } };
        }
        if (SRS_ITEM.test(itemId) && !next.srs[itemId]) {
          next = { ...next, srs: { ...next.srs, [itemId]: newCard(itemId, skill ?? "read", toDateStr(new Date())) } };
        }
        return next;
      }),
    [update],
  );
  const recordScore = useCallback(
    (key: string, correct: number, total: number) =>
      update((p) => {
        const old = p.scores[key];
        const best = old ? Math.max(old.best, correct) : correct;
        return { ...p, scores: { ...p.scores, [key]: { best, total, at: Date.now() } } };
      }),
    [update],
  );
  const setLast = useCallback(
    (lastLesson: string, lastTab: string) => update((p) => ({ ...p, lastLesson, lastTab })),
    [update],
  );
  const setSrsCard = useCallback((card: SrsCard) => update((p) => ({ ...p, srs: { ...p.srs, [card.itemId]: card } })), [update]);
  const setStudyPlan = useCallback((studyPlan: StudyPlanSettings) => update((p) => ({ ...p, studyPlan })), [update]);

  return { progress, markSeen, recordScore, setLast, setSrsCard, setStudyPlan };
}
