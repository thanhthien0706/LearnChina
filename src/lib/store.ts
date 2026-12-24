"use client";
import { useSyncExternalStore } from "react";
import { newReview, type Review } from "./srs";

export type State = {
  tasks: Record<string, number[]>; // buổi -> chỉ số nhiệm vụ đã tick
  done: Record<string, string>; // buổi -> ngày hoàn thành
  answers: Record<string, string>;
  cards: Record<string, Review>;
  hidePinyin: boolean;
  hideHanzi: boolean;
  rate: number;
};

const KEY = "hanngu1";
const EMPTY: State = { tasks: {}, done: {}, answers: {}, cards: {}, hidePinyin: false, hideHanzi: false, rate: 0.85 };
let state: State | null = null;
const listeners = new Set<() => void>();

function load(): State {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return EMPTY;
  }
}

export const getState = () => (state ??= load());

export function update(fn: (s: State) => Partial<State>) {
  state = { ...getState(), ...fn(getState()) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    alert("Trình duyệt không lưu được tiến độ (bộ nhớ đầy hoặc đang chặn lưu trữ).");
  }
  listeners.forEach((l) => l());
}

export function addCards(ids: string[]) {
  update((s) => {
    const cards = { ...s.cards };
    for (const id of ids) cards[id] ??= newReview();
    return { cards };
  });
}

export function removeCards(ids: string[]) {
  update((s) => {
    const cards = { ...s.cards };
    for (const id of ids) delete cards[id];
    return { cards };
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** null khi render phía server và lần hydrate đầu. */
export const useStore = () => useSyncExternalStore<State | null>(subscribe, getState, () => null);
