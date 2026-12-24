"use client";

import { setPrefs, usePrefs } from "@/lib/prefs";

export function ToggleBar() {
  const p = usePrefs();
  const items = [
    { key: "showHanzi", label: "Chữ Hán", on: p.showHanzi },
    { key: "showPinyin", label: "Pinyin", on: p.showPinyin },
    { key: "showVi", label: "Nghĩa Việt", on: p.showVi },
  ] as const;
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Ẩn/hiện nội dung">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          aria-pressed={it.on}
          onClick={() => setPrefs({ [it.key]: !it.on })}
          className={`rounded-full border px-3 py-1 text-sm transition ${
            it.on ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-500"
          }`}
        >
          {it.on ? "Hiện" : "Ẩn"} {it.label}
        </button>
      ))}
    </div>
  );
}
