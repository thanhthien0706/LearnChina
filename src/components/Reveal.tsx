"use client";

import { useState, type ReactNode } from "react";
import { usePrefs } from "@/lib/prefs";

type Kind = "hanzi" | "pinyin" | "vi";

/** Hiển thị nội dung theo toggle; khi đang ẩn, bấm vào để xem tạm thời. */
export function Reveal({ kind, children, className = "" }: { kind: Kind; children: ReactNode; className?: string }) {
  const prefs = usePrefs();
  const [shown, setShown] = useState(false);
  const on = kind === "hanzi" ? prefs.showHanzi : kind === "pinyin" ? prefs.showPinyin : prefs.showVi;
  if (on || shown) return <span className={className}>{children}</span>;
  return (
    <button
      type="button"
      onClick={() => setShown(true)}
      className={`rounded bg-stone-200 px-2 text-stone-400 select-none hover:bg-stone-300 ${className}`}
      title="Đang ẩn — bấm để xem"
      aria-label="Nội dung đang ẩn, bấm để hiện"
    >
      ••••
    </button>
  );
}
