# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

A static Next.js (App Router, TypeScript) study site for *Giáo trình Hán ngữ, Tập 1 quyển Thượng* (`quyen-1.pdf`, 15 lessons), split into 63 daily sessions of 45 minutes. The UI and all content are in Vietnamese. No backend, database or env vars: progress lives in `localStorage`. `.env.example` is left over from an earlier app and nothing reads it.

## Commands

```bash
npm run dev         # rebuilds course.json first, then next dev
npm run build       # rebuilds course.json first, then next build
npm run data        # only regenerate src/data/course.json
npm test            # node:test on scripts/*.test.ts (reads course.json, so run `npm run data` first)
node --test --test-name-pattern="biến điệu" scripts/lib.test.ts   # single test
npm run typecheck
```

There is no linter.

## Content rules

- Content follows the book strictly: do not add material, translations or exercise answers from outside it. Front matter (preface etc.) is deliberately excluded.
- One exception, at the user's request: the Vietnamese translations of dialog lines are not in the book; they were written by Claude.
- Page numbers are the book's printed pages; PDF page = book page + 18.
- The lesson text was transcribed by hand from the scanned PDF. Verify corrections against the PDF. `data/phan-tich-sach.md` lists suspected misprints in the book itself.

## Data pipeline

`data/ke-hoach-hoc.md` (the 63-session plan) + `data/noi-dung/bai-NN.txt` (one file per lesson) → `scripts/build-data.mjs` → `src/data/course.json`. Edit the sources, never the JSON.

Both formats are parsed by regex/line prefix, so keep them exact:

- Plan: `## stage`, `### Buổi N: title`, `Trang:`, `**Ôn đầu buổi (7'):**`, `- [ ] (8') task`, `**Đạt khi:**`. A title starting `Bài X (p/q)` is what links a session to lesson X, part p; titles without it are review sessions.
- Lesson file: `# n|hanzi|vietnamese|pages` header; `@1,4` sets which parts (sessions) the following sections appear in; `== type|title|pages` starts a section.
- Section types: `dialog` (`speaker|hanzi|pinyin|vietnamese`), `vocab` (`hanzi|pinyin|part-of-speech|meaning`), `note`, `drill` (items split by ` / `), `table` (pinyin grid), `ex` (`____` becomes an input, `>` is a word bank), `write` (characters for stroke practice), `alltables`.

A new section type needs a branch in `SectionView` (`src/components/Sections.tsx`).

## Things that span files

- **Audio** (`src/lib/speech.ts` → `speech-plan.ts`): text containing hanzi uses the browser's zh-CN `speechSynthesis`; pinyin-only items are split into syllables (`pinyin.ts`) and played as mp3s from the `audio-cmn` CDN (CC BY-SA, credited in the footer). There is no file for neutral tone or erhua, so such words need a hanzi stand-in in `say-as.ts` (used for audio only, never shown). A test fails when a new drill item cannot be pronounced. Some installed voices are silent without raising an error (Tingting in Chrome on macOS), so `voice.ts` ranks voices and treats an implausibly fast `end` as silence, then retries the next voice. Muted or mocked checks do not prove audio works: measure the utterance duration.
- **Read-aloud scoring**: `ReadCheck` (`Practice.tsx`) records with `MediaRecorder` and runs browser speech recognition at the same time; `compare.ts` scores the transcript against the target syllable by syllable via `pinyin-pro`. It can only tell what the recognizer understood: the recognizer corrects toward real words, so it does not truly grade tones.
- **Spaced repetition**: card ids are `v:<hanzi>` (vocab) and `s:<hanzi>` (dialog line), built in `src/lib/course.ts`; scheduling is in `srs.ts`. Editing a card's hanzi orphans users' saved review history for it.
- **Persistence**: all state is one `localStorage` key handled by `src/lib/store.ts`. `useStore()` returns `null` during server render and hydration.
- Stroke data (Hanzi Writer) and pinyin audio load from CDNs at runtime.
