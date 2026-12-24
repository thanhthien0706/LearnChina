"use client";

import { useMemo, useState } from "react";
import type { Exercise, Lesson } from "@/types/hsk";
import { shuffle } from "@/lib/study";
import { AudioPlayer } from "@/components/AudioPlayer";
import { ReviewNotice } from "@/components/ReviewNotice";

const stripPunct = (s: string) => s.replace(/[\s。！？，、,.!?;；：:“”"'（）()]/g, "");
type Result = Record<string, boolean>;

export function PracticeTab({ lesson, onScore }: { lesson: Lesson; onScore: (correct: number, total: number) => void }) {
  const groups = useMemo(() => Array.from(new Set(lesson.exercises.map((e) => e.group ?? "Bài tập"))), [lesson]);
  const [group, setGroup] = useState(0);
  const [results, setResults] = useState<Result>({});

  if (lesson.exercises.length === 0) {
    return <p className="rounded-lg bg-stone-100 p-4 text-stone-600">Bài này không có bài tập. Các ngày cuối khóa có bài luyện tập và đề thi.</p>;
  }
  const g = groups[Math.min(group, groups.length - 1)];
  const list = lesson.exercises.filter((e) => (e.group ?? "Bài tập") === g);
  const graded = lesson.exercises.filter((e) => e.type !== "translate_zh_vi");
  const correct = graded.filter((e) => results[e.id]).length;

  function report(id: string, ok: boolean) {
    const next = { ...results, [id]: ok };
    setResults(next);
    onScore(graded.filter((e) => next[e.id]).length, graded.length);
  }

  return (
    <div className="space-y-5">
      {lesson.needsReview && <ReviewNotice notes={lesson.notes} />}
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          Nhóm:
          <select value={group} onChange={(e) => setGroup(Number(e.target.value))} className="max-w-xs rounded-lg border border-stone-300 bg-white px-2 py-1.5">
            {groups.map((x, i) => (
              <option key={x} value={i}>
                {x}
              </option>
            ))}
          </select>
        </label>
        <span className="ml-auto rounded-full bg-stone-100 px-3 py-1 text-sm" aria-live="polite">
          Đúng {correct}/{graded.length}
        </span>
      </div>
      <ol className="space-y-4">
        {list.map((ex, i) => (
          <li key={ex.id} className="rounded-xl border border-stone-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-stone-400">
              <span>Câu {ex.no ?? i + 1}</span>
              {ex.needsReview && <span className="rounded bg-amber-100 px-1 text-amber-800">review</span>}
            </div>
            <ExerciseView key={ex.id} ex={ex} onResult={(ok) => report(ex.id, ok)} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function ExerciseView({ ex, onResult }: { ex: Exercise; onResult: (ok: boolean) => void }) {
  switch (ex.type) {
    case "mcq":
      return <Mcq ex={ex} onResult={onResult} />;
    case "order":
      return <Order ex={ex} onResult={onResult} />;
    case "translate_vi_zh":
      return <TranslateViZh ex={ex} onResult={onResult} />;
    case "translate_zh_vi":
      return <TranslateZhVi ex={ex} />;
  }
}

function Mcq({ ex, onResult }: { ex: Extract<Exercise, { type: "mcq" }>; onResult: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="space-y-2">
      <p className="text-lg">{ex.prompt}</p>
      {ex.pinyin && <p className="text-sm text-red-700">{ex.pinyin}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {ex.options.map((o, i) => {
          const state = picked === null ? "hover:border-red-600" : i === ex.answer ? "border-green-600 bg-green-50" : i === picked ? "border-red-600 bg-red-50" : "opacity-60";
          return (
            <button
              key={i}
              type="button"
              disabled={picked !== null}
              onClick={() => {
                setPicked(i);
                onResult(i === ex.answer);
              }}
              className={`rounded-lg border border-stone-300 px-3 py-2 text-left ${state}`}
            >
              <span className="mr-2 text-stone-400">{"ABCD"[i]}.</span>
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Order({ ex, onResult }: { ex: Extract<Exercise, { type: "order" }>; onResult: (ok: boolean) => void }) {
  const initial = useMemo(() => {
    const idx = ex.tokens.map((_, i) => i);
    const sh = shuffle(idx, (ex.id.length * 0.137) % 1);
    return sh;
  }, [ex]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);
  const remaining = initial.filter((i) => !chosen.includes(i));
  const built = chosen.map((i) => ex.tokens[i].hanzi).join("");

  function check() {
    const ok = ex.solutions.some((s) => stripPunct(s.hanzi) === stripPunct(built));
    setChecked(ok);
    onResult(ok);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-500">Sắp xếp các từ thành câu đúng:</p>
      <div className="flex min-h-12 flex-wrap gap-2 rounded-lg border border-dashed border-stone-300 p-2" aria-label="Câu đã ghép">
        {chosen.map((i) => (
          <button key={i} type="button" disabled={checked !== null} onClick={() => setChosen(chosen.filter((x) => x !== i))} className="rounded-lg bg-red-50 px-3 py-1.5 text-lg">
            {ex.tokens[i].hanzi}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {remaining.map((i) => (
          <button key={i} type="button" disabled={checked !== null} onClick={() => setChosen([...chosen, i])} className="rounded-lg border border-stone-300 px-3 py-1.5 text-lg hover:border-red-600">
            {ex.tokens[i].hanzi}
            {ex.tokens[i].pinyin && <span className="ml-1 text-xs text-stone-400">{ex.tokens[i].pinyin}</span>}
          </button>
        ))}
      </div>
      {checked === null ? (
        <button type="button" onClick={check} disabled={chosen.length === 0} className="rounded-lg bg-stone-800 px-4 py-1.5 text-white disabled:opacity-40">
          Kiểm tra
        </button>
      ) : (
        <div className={`rounded-lg p-3 ${checked ? "bg-green-50" : "bg-red-50"}`}>
          <p className="font-semibold">{checked ? "Đúng!" : "Chưa đúng. Đáp án:"}</p>
          {ex.solutions.map((s, i) => (
            <p key={i}>
              <span className="text-lg">{s.hanzi}</span> <span className="text-sm text-red-700">{s.pinyin}</span>
              <AudioPlayer text={s.hanzi} compact showSpeed={false} />
            </p>
          ))}
          {ex.answerVi && <p className="text-sm text-stone-600">{ex.answerVi}</p>}
        </div>
      )}
    </div>
  );
}

function TranslateViZh({ ex, onResult }: { ex: Extract<Exercise, { type: "translate_vi_zh" }>; onResult: (ok: boolean) => void }) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "ok" | "bad">("idle");
  const answers = [ex.answer.hanzi, ...(ex.alternatives ?? [])].map(stripPunct);

  function check() {
    const ok = answers.includes(stripPunct(text));
    setState(ok ? "ok" : "bad");
    onResult(ok);
  }

  return (
    <div className="space-y-2">
      <p className="text-lg">{ex.prompt}</p>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() && state === "idle") check();
        }}
      >
        <input
          lang="zh-CN"
          value={text}
          disabled={state !== "idle"}
          onChange={(e) => setText(e.target.value)}
          placeholder="Gõ câu tiếng Trung…"
          aria-label="Câu trả lời tiếng Trung"
          className="min-w-48 flex-1 rounded-lg border border-stone-300 px-3 py-2 text-lg"
        />
        {state === "idle" && (
          <>
            <button type="submit" className="rounded-lg bg-stone-800 px-4 py-2 text-white">
              Kiểm tra
            </button>
            <button
              type="button"
              onClick={() => {
                setState("bad");
                onResult(false);
              }}
              className="rounded-lg border border-stone-300 px-4 py-2"
            >
              Xem đáp án
            </button>
          </>
        )}
      </form>
      {state !== "idle" && (
        <div className={`rounded-lg p-3 ${state === "ok" ? "bg-green-50" : "bg-red-50"}`}>
          <p className="font-semibold">{state === "ok" ? "Đúng!" : "Đáp án:"}</p>
          <p>
            <span className="text-lg">{ex.answer.hanzi}</span> <span className="text-sm text-red-700">{ex.answer.pinyin}</span>
            <AudioPlayer text={ex.answer.hanzi} compact showSpeed={false} />
          </p>
          {ex.alternatives?.map((a) => (
            <p key={a} className="text-sm text-stone-600">
              Hoặc: {a}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

function TranslateZhVi({ ex }: { ex: Extract<Exercise, { type: "translate_zh_vi" }> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <p className="text-xl">
        {ex.prompt.hanzi}
        <AudioPlayer text={ex.prompt.hanzi} compact showSpeed={false} />
      </p>
      {ex.prompt.pinyin && <p className="text-sm text-red-700">{ex.prompt.pinyin}</p>}
      {open ? (
        <div className="rounded-lg bg-stone-50 p-3">
          <p>{ex.answer}</p>
          {ex.note && <p className="mt-1 text-sm text-stone-500">{ex.note}</p>}
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="rounded-lg border border-stone-300 px-4 py-1.5">
          Xem nghĩa tiếng Việt
        </button>
      )}
    </div>
  );
}
