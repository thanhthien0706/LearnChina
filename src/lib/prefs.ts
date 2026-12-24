"use client";

import { useSyncExternalStore } from "react";
import type { Speed } from "@/lib/tts";

export interface Prefs {
  showHanzi: boolean;
  showPinyin: boolean;
  showVi: boolean;
  speed: Speed;
}

const KEY = "hsk_prefs";
const DEFAULT: Prefs = { showHanzi: true, showPinyin: true, showVi: true, speed: 1 };
let cache: Prefs | null = null;
const listeners = new Set<() => void>();

function read(): Prefs {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<Prefs>) } : DEFAULT;
  } catch {
    cache = DEFAULT;
  }
  return cache;
}

export function setPrefs(patch: Partial<Prefs>) {
  cache = { ...read(), ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* bỏ qua: không lưu được tùy chọn */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, read, () => DEFAULT);
}
