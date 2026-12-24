// Gộp data/ke-hoach-hoc.md + data/noi-dung/*.txt thành src/data/course.json
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

const sessions = [];
let stage = "";
let cur = null;
for (const line of read("data/ke-hoach-hoc.md").split("\n")) {
  let m;
  if ((m = line.match(/^## (.+)/))) {
    stage = m[1].trim();
    cur = null;
  } else if ((m = line.match(/^### Buổi (\d+): (.+)/))) {
    const title = m[2].trim();
    const l = title.match(/^Bài (\d+) \((\d+)\/\d+\)/);
    cur = { id: +m[1], stage, title, pages: "", recap: "", tasks: [], check: "",
      lesson: l ? +l[1] : null, part: l ? +l[2] : null };
    sessions.push(cur);
  } else if (!cur) continue;
  else if ((m = line.match(/^Trang: (.+)/))) cur.pages = m[1].trim();
  else if ((m = line.match(/^\*\*Ôn đầu buổi \(7'\):\*\* (.+)/))) cur.recap = m[1].trim();
  else if ((m = line.match(/^- \[.\] \((\d+)'\) (.+)/))) cur.tasks.push({ min: +m[1], text: m[2].trim() });
  else if ((m = line.match(/^\*\*Đạt khi:\*\* (.+)/))) cur.check = m[1].trim();
}

const lessons = [];
for (const file of readdirSync(new URL("data/noi-dung/", root)).filter((f) => f.endsWith(".txt")).sort()) {
  let parts = [];
  let lesson = null;
  let section = null;
  for (const line of read("data/noi-dung/" + file).split("\n")) {
    if (line.startsWith("# ")) {
      const [n, zh, vi, pages] = line.slice(2).split("|");
      lesson = { n: +n, zh, vi, pages, sections: [] };
      lessons.push(lesson);
    } else if (line.startsWith("@")) {
      parts = line.slice(1).split(",").map(Number);
    } else if (line.startsWith("== ")) {
      const [type, title, pages] = line.slice(3).split("|");
      section = { type, title, pages: pages ?? "", parts, lines: [] };
      lesson.sections.push(section);
    } else if (line.trim()) {
      section.lines.push(line.trim());
    }
  }
}
lessons.sort((a, b) => a.n - b.n);

assert.equal(sessions.length, 63, "kế hoạch phải có 63 buổi");
assert.equal(lessons.length, 15, "phải có 15 bài");
for (const s of sessions) {
  assert.ok(s.tasks.length && s.check, `buổi ${s.id} thiếu nhiệm vụ`);
  if (s.lesson)
    assert.ok(lessons[s.lesson - 1].sections.some((x) => x.parts.includes(s.part)), `buổi ${s.id} không có nội dung`);
}
for (const l of lessons) {
  const max = Math.max(...sessions.filter((s) => s.lesson === l.n).map((s) => s.part));
  for (const sec of l.sections)
    assert.ok(sec.parts.every((p) => p >= 1 && p <= max), `bài ${l.n} "${sec.title}" gắn sai buổi`);
}

mkdirSync(new URL("src/data/", root), { recursive: true });
writeFileSync(new URL("src/data/course.json", root), JSON.stringify({ sessions, lessons }));
console.log(`course.json: ${sessions.length} buổi, ${lessons.length} bài`);
