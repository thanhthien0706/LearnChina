"use client";
import { Icon } from "./Icon";
import { Fragment, useState } from "react";
import { chineseChars, cardsOf, type Section } from "@/lib/course";
import { addCards, removeCards, update, useStore } from "@/lib/store";
import { splitPinyin, audioUrl } from "@/lib/pinyin";
import { say, Speak, toast } from "./Speak";
import { ReadCheck } from "./Practice";
import { WriteSet } from "./Writer";

function CardToggle({ id }: { id: string }) {
  const state = useStore();
  const on = !!state?.cards[id];
  return (
    <button type="button" className={on ? "tag on" : "tag"} aria-pressed={on} onClick={() => (on ? removeCards([id]) : addCards([id]))}>
      <Icon name={on ? "check" : "plus"} size={14} /> {on ? "Đang ôn" : "Ôn"}
    </button>
  );
}

/** Đoạn chữ Hán trong văn bản bấm vào là nghe. */
function Zh({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\p{Script=Han}[\p{Script=Han}，。？！、…]*)/u).map((part, i) =>
        i % 2 ? (
          <button type="button" key={i} className="zh-inline" lang="zh-CN" onClick={() => say([part])}>{part}</button>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Dialog({ lesson, section }: { lesson: number; section: Section }) {
  const state = useStore();
  const [playing, setPlaying] = useState(-1);
  const [translated, setTranslated] = useState<number[]>([]);
  const toggle = (i: number) => setTranslated((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]));
  const rows = section.lines.map((l) => l.split("|"));
  const cards = cardsOf(lesson, section);
  return (
    <>
      <div className="row">
        <button type="button" className="btn primary" onClick={() => say(rows.map((r) => r[1]), setPlaying)}><Icon name="play" size={16} /> Nghe cả bài</button>
        <label>
          Tốc độ{" "}
          <select value={state?.rate ?? 0.85} onChange={(e) => update(() => ({ rate: +e.target.value }))}>
            <option value={0.6}>Chậm</option>
            <option value={0.85}>Vừa</option>
            <option value={1}>Thường</option>
          </select>
        </label>
        <label><input type="checkbox" checked={!!state?.hideHanzi} onChange={(e) => update(() => ({ hideHanzi: e.target.checked }))} /> Ẩn chữ (luyện nghe)</label>
        <label><input type="checkbox" checked={!!state?.hidePinyin} onChange={(e) => update(() => ({ hidePinyin: e.target.checked }))} /> Ẩn pinyin (luyện đọc)</label>
      </div>
      {rows.map(([who, zh, py, vi], i) => (
        <div key={i} className={playing === i ? "line active" : "line"}>
          <b className="who">{who}</b>
          <div className="grow">
            <div className={state?.hideHanzi ? "zh blur" : "zh"} lang="zh-CN" tabIndex={0}>{zh}</div>
            <div className={state?.hidePinyin ? "py blur" : "py"} tabIndex={0}>{py}</div>
            {translated.includes(i) && <div className="vi">{vi}</div>}
          </div>
          <Speak text={zh} />
          <ReadCheck target={zh} />
          <button type="button" className={translated.includes(i) ? "icon on" : "icon"} aria-pressed={translated.includes(i)} aria-label={`Dịch tiếng Việt: ${zh}`} title="Dịch tiếng Việt" onClick={() => toggle(i)}>
            <Icon name="translate" />
          </button>
          <CardToggle id={cards[i].id} />
        </div>
      ))}
    </>
  );
}

function Vocab({ lesson, section }: { lesson: number; section: Section }) {
  const [writing, setWriting] = useState(-1);
  const cards = cardsOf(lesson, section);
  const state = useStore();
  const ids = cards.map((c) => c.id);
  const allOn = ids.every((id) => state?.cards[id]);
  return (
    <>
      <button type="button" className="btn" aria-pressed={allOn} onClick={() => (allOn ? removeCards(ids) : addCards(ids))}>
        <Icon name={allOn ? "minus" : "plus"} size={16} /> {allOn ? "Bỏ tất cả khỏi ôn tập" : "Thêm tất cả vào ôn tập"}
      </button>
      <p className="muted">Bấm vào chữ Hán để tập viết.</p>
      {section.lines.map((line, i) => {
        const [zh, py, pos, vi] = line.split("|");
        return (
          <div key={i} className="line">
            <button type="button" className="zh word" lang="zh-CN" title="Tập viết" aria-expanded={writing === i} onClick={() => setWriting(writing === i ? -1 : i)}>{zh}</button>
            <div className="grow">
              <div className="py">{py} {pos && <small lang="zh-CN">（{pos}）</small>}</div>
              <div>{vi}</div>
            </div>
            <Speak text={zh} />
            <CardToggle id={cards[i].id} />
            {writing === i && <div className="full"><WriteSet chars={chineseChars(zh)} /></div>}
          </div>
        );
      })}
    </>
  );
}

function Drill({ section }: { section: Section }) {
  const [playing, setPlaying] = useState("");
  const [picked, setPicked] = useState(() => section.lines[0].split(" / ")[0]);
  return (
    <>
      {section.lines.map((line, i) => {
        const items = line.split(" / ");
        return (
          <div key={i} className="drill">
            <button type="button" className="icon" aria-label="Nghe cả dòng" title="Nghe cả dòng" onClick={() => say(items, (j) => setPlaying(`${i}.${j}`))}><Icon name="play" size={16} /></button>
            {items.map((item, j) => (
              <button type="button" key={j} className={playing === `${i}.${j}` ? "chip on" : "chip"} onClick={() => (setPicked(item), say([item]))}>{item}</button>
            ))}
          </div>
        );
      })}
      <div className="row">
        <span>Đọc thử: <b lang="zh-CN">{picked}</b></span>
        <Speak text={picked} />
        <ReadCheck key={picked} target={picked} />
      </div>
      <p className="muted">Bấm một mục ở trên để chọn, rồi bấm micro và đọc.</p>
    </>
  );
}

function PinyinTable({ section }: { section: Section }) {
  const [tone, setTone] = useState(1);
  const [head, ...rows] = section.lines.map((l) => l.split(/\s+/));
  const play = (cell: string) => {
    const s = splitPinyin(cell);
    if (s?.length !== 1) return;
    const a = new Audio(audioUrl({ base: s[0].base, tone }));
    const fail = () => toast(`Chưa có âm thanh cho "${cell}" thanh ${tone}.`);
    a.onerror = fail;
    a.play().catch(fail);
  };
  return (
    <>
      <div className="row">
        Bấm vào ô để nghe, thanh:
        {[1, 2, 3, 4].map((t) => (
          <button type="button" key={t} className={t === tone ? "chip on" : "chip"} onClick={() => setTone(t)}>{t}</button>
        ))}
      </div>
      <div className="scroll">
        <table>
          <thead><tr><th />{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th>{r[0].replace(":", "")}</th>
                {r.slice(1).map((c, j) => <td key={j}>{c !== "-" && <button type="button" onClick={() => play(c)}>{c}</button>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Exercise({ id, section }: { id: string; section: Section }) {
  const state = useStore();
  return (
    <>
      {section.lines.map((line, i) => {
        if (line.startsWith(">")) return <p key={i} className="bank"><Zh text={"Từ thay thế: " + line.slice(1).trim()} /></p>;
        const parts = line.split("____");
        return (
          <p key={i} className="ex">
            {parts.map((part, k) => {
              const key = `${id}:${i}:${k}`;
              return (
                <Fragment key={k}>
                  <Zh text={part} />
                  {k < parts.length - 1 && (
                    <input
                      className="blank"
                      aria-label={`Ô trả lời: ${line}`}
                      value={state?.answers[key] ?? ""}
                      onChange={(e) => update((s) => ({ answers: { ...s.answers, [key]: e.target.value } }))}
                    />
                  )}
                </Fragment>
              );
            })}
          </p>
        );
      })}
      <p className="muted">Câu trả lời được tự lưu. Web không có đáp án, hãy tự đối chiếu với bài khóa.</p>
    </>
  );
}

export function SectionView({ lesson, section, index, tables }: { lesson: number; section: Section; index: number; tables: Section[] }) {
  return (
    <section className="card">
      <h2>
        {section.title} {section.pages && <small className="muted">tr.{section.pages}</small>}
      </h2>
      {section.type === "dialog" && <Dialog lesson={lesson} section={section} />}
      {section.type === "vocab" && <Vocab lesson={lesson} section={section} />}
      {section.type === "note" && section.lines.map((l, i) => <p key={i}><Zh text={l} /></p>)}
      {section.type === "drill" && <Drill section={section} />}
      {section.type === "table" && <PinyinTable section={section} />}
      {section.type === "ex" && <Exercise id={`${lesson}.${index}`} section={section} />}
      {section.type === "write" && <WriteSet chars={chineseChars(section.lines.join(""))} />}
      {section.type === "alltables" &&
        tables.map((t, i) => (
          <details key={i}>
            <summary>{t.title} (tr.{t.pages})</summary>
            <PinyinTable section={t} />
          </details>
        ))}
    </section>
  );
}
