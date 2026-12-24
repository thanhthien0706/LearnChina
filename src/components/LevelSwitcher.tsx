import Link from "next/link";
import type { LevelInfo } from "@/types/hsk";

export function LevelSwitcher({ levels, current }: { levels: LevelInfo[]; current: string }) {
  return (
    <nav aria-label="Chọn cấp độ HSK" className="flex flex-wrap gap-2">
      {levels.map((l) => {
        const active = l.id === current;
        return (
          <Link
            key={l.id}
            href={`/hsk/${l.id}`}
            aria-current={active ? "page" : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold uppercase ${
              active ? "border-red-700 bg-red-700 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-red-700"
            }`}
          >
            {l.id}
            <span className={`ml-1.5 text-xs font-normal normal-case ${active ? "text-red-100" : "text-stone-400"}`}>
              {l.lessonCount} bài
            </span>
          </Link>
        );
      })}
      <span className="self-center text-xs text-stone-400">
        HSK 2–6 sẽ tự xuất hiện khi thêm <code>src/data/hsk&lt;N&gt;.json</code>
      </span>
    </nav>
  );
}
