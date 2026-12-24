"use client";
import { Icon } from "./Icon";
import Link from "next/link";
import { cardsOf, sessions, type Lesson, type Section, type Session } from "@/lib/course";
import { addCards, update, useStore } from "@/lib/store";
import { dayString } from "@/lib/srs";
import { SectionView } from "./Sections";

type Props = {
  session: Session;
  sections: { section: Section; index: number }[];
  reviewed: Lesson[];
  tables: Section[];
};

export function SessionView({ session, sections, reviewed, tables }: Props) {
  const state = useStore();
  const ticked = state?.tasks[session.id] ?? [];
  const done = state?.done[session.id];
  const lesson = session.lesson;

  function toggleDone() {
    if (!done && lesson) addCards(sections.flatMap((s) => cardsOf(lesson, s.section)).map((c) => c.id));
    update((s) => {
      const next = { ...s.done };
      if (done) delete next[session.id];
      else next[session.id] = dayString();
      return { done: next };
    });
  }

  return (
    <>
      <p className="muted">{session.stage}</p>
      <h1>Buổi {session.id}: {session.title}</h1>
      <p className="muted">{session.pages} · 45 phút</p>

      <section className="card">
        <h2>Kế hoạch buổi học</h2>
        <p><b>Ôn đầu buổi (7'):</b> {session.recap} · <Link href="/on-tap">Mở ôn tập</Link></p>
        {session.tasks.map((t, i) => (
          <label key={i} className="task">
            <input
              type="checkbox"
              checked={ticked.includes(i)}
              onChange={() =>
                update((s) => ({
                  tasks: { ...s.tasks, [session.id]: ticked.includes(i) ? ticked.filter((x) => x !== i) : [...ticked, i] },
                }))
              }
            />
            <span><b>{t.min}&apos;</b> {t.text}</span>
          </label>
        ))}
        <p><b>Đạt khi:</b> {session.check}</p>
      </section>

      {lesson && sections.map((s) => <SectionView key={s.index} lesson={lesson} section={s.section} index={s.index} tables={tables} />)}

      {!lesson && (
        <section className="card">
          <h2>Nội dung cần ôn</h2>
          {reviewed.map((l) => (
            <details key={l.n}>
              <summary>Bài {l.n}: <span lang="zh-CN">{l.zh}</span></summary>
              <p className="chips">
                {sessions.filter((s) => s.lesson === l.n).map((s) => (
                  <Link key={s.id} className="chip" href={`/buoi/${s.id}`}>Buổi {s.id}</Link>
                ))}
              </p>
              {l.sections.map((s, i) =>
                ["dialog", "vocab", "write"].includes(s.type) ? (
                  <SectionView key={i} lesson={l.n} section={s} index={i} tables={tables} />
                ) : null,
              )}
            </details>
          ))}
        </section>
      )}

      <button type="button" className={done ? "btn big" : "btn big primary"} onClick={toggleDone}>
        {done && <Icon name="check" size={18} />} {done ? `Đã hoàn thành (${done}) — bấm để bỏ` : "Hoàn thành buổi học"}
      </button>
      {!done && lesson && <p className="muted center">Khi hoàn thành, từ mới và câu bài khóa của buổi được đưa vào ôn tập.</p>}

      <nav className="row between">
        {session.id > 1 ? <Link href={`/buoi/${session.id - 1}`}><Icon name="left" size={16} /> Buổi {session.id - 1}</Link> : <span />}
        {session.id < sessions.length && <Link href={`/buoi/${session.id + 1}`}>Buổi {session.id + 1} <Icon name="right" size={16} /></Link>}
      </nav>
    </>
  );
}
