"use client";
import { Icon } from "./Icon";
import Link from "next/link";
import type { Session } from "@/lib/course";
import { useStore } from "@/lib/store";
import { dayString } from "@/lib/srs";

function streak(done: Record<string, string>) {
  const days = new Set(Object.values(done));
  let n = 0;
  let back = days.has(dayString()) ? 0 : 1;
  while (days.has(dayString(new Date(), -back))) (n++, back++);
  return n;
}

export function Home({ sessions }: { sessions: Pick<Session, "id" | "title" | "stage">[] }) {
  const state = useStore();
  const done = state?.done ?? {};
  const count = Object.keys(done).length;
  const next = sessions.find((s) => !done[s.id]);
  const today = dayString();
  const due = Object.values(state?.cards ?? {}).filter((c) => c.due <= today).length;
  const stages = [...new Set(sessions.map((s) => s.stage))];

  return (
    <>
      <section className="card">
        <p><b>{count}/{sessions.length}</b> buổi · chuỗi <b>{streak(done)}</b> ngày</p>
        <progress value={count} max={sessions.length} aria-label="Tiến độ học" />
        {next ? (
          <Link className="btn big primary" href={`/buoi/${next.id}`}>{count ? "Học tiếp" : "Bắt đầu"}: Buổi {next.id}</Link>
        ) : (
          <p>Bạn đã học xong cả giáo trình.</p>
        )}
        {due > 0 && <Link className="btn big" href="/on-tap">Ôn {due} thẻ đến hạn</Link>}
      </section>

      {stages.map((stage) => {
        const list = sessions.filter((s) => s.stage === stage);
        return (
          <details key={stage} className="card" open={next?.stage === stage}>
            <summary>
              <b>{stage}</b> <span className="muted">{list.filter((s) => done[s.id]).length}/{list.length}</span>
            </summary>
            {list.map((s) => (
              <Link key={s.id} href={`/buoi/${s.id}`} className="session">
                <span className={done[s.id] ? "mark ok" : "mark"}>{done[s.id] ? <Icon name="check" size={18} /> : s.id}</span>
                <span>{s.title}</span>
              </Link>
            ))}
          </details>
        );
      })}
    </>
  );
}
