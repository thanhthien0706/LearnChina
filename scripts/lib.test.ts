import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitPinyin, sandhi, audioUrl } from "../src/lib/pinyin.ts";
import { schedule, newReview } from "../src/lib/srs.ts";
import { compare } from "../src/lib/compare.ts";
import { speechPlan } from "../src/lib/speech-plan.ts";
import { rankVoices, wasSilent } from "../src/lib/voice.ts";

const show = (t: string) => splitPinyin(t)?.map((s) => s.base + s.tone).join(" ");

test("tách âm tiết pinyin", () => {
  assert.equal(show("nǐ hǎo"), "ni3 hao3");
  assert.equal(show("Běihǎi"), "bei3 hai3");
  assert.equal(show("Tiān'ānmén"), "tian1 an1 men2");
  assert.equal(show("fāngàn"), "fan1 gan4");
  assert.equal(show("nǚ"), "nü3");
  assert.equal(show("māma"), "ma1 ma0");
  assert.equal(splitPinyin("xyz"), null);
});

test("biến điệu thanh 3 và tên file", () => {
  assert.deepEqual(sandhi(splitPinyin("nǐ hǎo")!).map((s) => s.tone), [2, 3]);
  assert.match(audioUrl({ base: "nü", tone: 3 }), /cmn-nv3\.mp3$/);
  assert.match(audioUrl({ base: "lüe", tone: 4 }), /cmn-lve4\.mp3$/);
});

test("lịch ôn: 1 → 6 → nhân hệ số, quên thì làm lại hôm nay", () => {
  const day = new Date(2026, 0, 1);
  const a = schedule(newReview(day), 2, day);
  const b = schedule(a, 2, day);
  const c = schedule(b, 2, day);
  assert.deepEqual([a.interval, b.interval, c.interval], [1, 6, 15]);
  assert.equal(c.due, "2026-01-16");
  assert.deepEqual(schedule(c, 0, day), { ease: 2.3, interval: 0, reps: 0, due: "2026-01-01" });
});

test("mọi mục luyện đọc đều phát âm được", () => {
  const { lessons } = JSON.parse(readFileSync(new URL("../src/data/course.json", import.meta.url), "utf8"));
  const bad: string[] = [];
  for (const l of lessons)
    for (const s of l.sections.filter((x: { type: string }) => x.type === "drill"))
      for (const item of s.lines.flatMap((x: string) => x.split(" / "))) {
        if (!speechPlan(item)) bad.push(`bài ${l.n}: ${item}`);
      }
  assert.deepEqual(bad, []);
});

test("mọi câu bài khóa đều có bản dịch", () => {
  const { lessons } = JSON.parse(readFileSync(new URL("../src/data/course.json", import.meta.url), "utf8"));
  const lines: string[] = lessons.flatMap((l: any) => l.sections.filter((s: any) => s.type === "dialog").flatMap((s: any) => s.lines));
  assert.deepEqual(lines.filter((x) => !x.split("|")[3]), []);
});

test("cách phát âm một mục", () => {
  assert.deepEqual(speechPlan("他 / 她"), { text: "他 / 她" });
  assert.deepEqual(speechPlan("māma"), { text: "妈妈" });
  assert.deepEqual(speechPlan("ba")?.syllables, [{ base: "ba", tone: 0 }]);
  assert.equal(speechPlan("shénme qián"), null);
});

test("chọn giọng đọc: bỏ zh-TW, Tingting xếp cuối, nhận ra giọng im lặng", () => {
  const v = (name: string, lang = "zh-CN") => ({ name, lang });
  const ranked = rankVoices([v("Tingting"), v("Eddy"), v("Meijia", "zh-TW"), v("Flo"), v("Google 普通话")]);
  assert.deepEqual(ranked.map((x) => x.name), ["Google 普通话", "Flo", "Eddy", "Tingting"]);
  assert.equal(wasSilent("这个黑的很重", 32), true);
  assert.equal(wasSilent("好", 500), false);
});

test("chấm đọc theo âm tiết", () => {
  const marks = (a: string, b: string) => compare(a, b).map((u) => u.mark).join(" ");
  assert.equal(marks("他是老师。", "她是老师"), "ok ok ok ok");
  assert.equal(marks("你买什么？", "你卖什么"), "ok tone ok ok");
  assert.equal(marks("我吃米饭。", "我吃饭"), "ok ok miss ok");
  assert.equal(marks("二百美元。", "200美元"), "ok ok ok ok");
  assert.equal(marks("你去哪儿？", "你去哪"), "ok ok ok");
  assert.equal(marks("bā", "八"), "ok");
  assert.equal(marks("你好", ""), "miss miss");
});
