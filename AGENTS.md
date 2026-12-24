# AGENTS.md

## Mục tiêu dự án
Website tự học tiếng Trung đa cấp độ (**HSK 1 → HSK 6**, mở rộng từ `hsk1`) bằng **Next.js (App Router) + TypeScript + Tailwind CSS**, tập trung vào 4 kỹ năng: **Nghe – Nói – Đọc – Viết**.

## Nguồn tài liệu PDF (Raw Data)
- Thư mục chứa folder hsk PDF gốc: `/data/`
- **Chỉ đọc (read-only)** từ thư mục này; tuyệt đối không sửa, xóa hoặc ghi đè file PDF gốc.
- Hỗ trợ mọi cấu trúc đặt tên (ví dụ `hsk1.pdf`, `HSK-1.pdf`, hoặc thư mục con `hsk1/*.pdf`). Suy luận cấp độ từ tên file/thư mục; nếu không rõ thì dừng lại ghi log cần xác nhận.

## Cấu trúc dữ liệu đã chuẩn hóa
- JSON từng cấp độ: `src/data/hsk<level>.json` (ví dụ: `src/data/hsk1.json`, `src/data/hsk2.json`).
- File audio tĩnh (nếu pre-generate): `public/audio/hsk<level>/<lessonId>/<itemId>.mp3`.
- Mọi bản ghi phải có `level` (`"hsk1" | "hsk2" | ...`), `lessonId`, `needsReview?: boolean`, và `notes?: string`. Không bịa từ/câu ngoài PDF.
- Giữ dấu thanh Pinyin chuẩn trong `pinyin`; nếu cần dạng số thì đặt ở `pinyinNumeric`.

## Quy ước kiến trúc
- `src/types/hsk.ts`: TypeScript types & Zod schema chung cho mọi cấp HSK.
- `src/lib/tts.ts`: Audio adapter theo thứ tự ưu tiên:
  1. File `.mp3` tĩnh trong `public/audio/hsk<level>/...` (nếu tồn tại)
  2. Server route TTS (Google Cloud TTS / Gemini TTS / Edge-TTS) nếu có env key
  3. Web Speech API (`speechSynthesis`, `zh-CN`) miễn phí trên trình duyệt
- `src/components/`: `LevelSwitcher`, `LessonSidebar`, `ReadingTab`, `ListeningTab`, `SpeakingTab`, `WritingCanvas`, `AudioPlayer`.
- Lưu tiến độ (`localStorage`) theo key có namespace cấp độ: `hsk_progress:<level>`.

## Quy tắc làm việc cho AI Agent
- Khi có thêm PDF HSK mới trong `/Users/thanhthien/Personal/Projects/personal/China/data/`, chỉ trích xuất thành `src/data/hsk<level>.json` mới và để registry/route động `[level]` tự nhận diện, không nhân bản bộ component.
- Giữ toggle ẩn/hiện `Pinyin`, `Nghĩa tiếng Việt`, `Chữ Hán` và xử lý gracefully khi thiếu mic hoặc thiếu giọng `zh-CN`.
- Viết `.env.example` cho mọi API key tùy chọn; mặc định chạy được 100% offline/free không cần key.
- Sau khi sửa code, chạy lint/typecheck trước khi kết thúc.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Study Plan & Spaced Repetition (bắt buộc)
- Dữ liệu tiến độ (`hsk_progress:<level>`) phải lưu thêm:
  - `srs`: `{ itemId, ease, intervalDays, reps, dueDate, lastScore, skill }` cho từ vựng/ngữ pháp/câu nghe.
  - `studyPlan`: `{ targetLevel, minutesPerDay, daysPerWeek, startDate, completedLessons, weakSkills }`.
- `src/lib/study-plan.ts`: Sinh lộ trình học theo cấp độ (từ số bài trong `src/data/hsk<level>.json`), chia phase:
  1. Làm quen & Pinyin/nét cơ bản
  2. Nạp từ vựng + hội thoại theo cụm bài
  3. Luyện chéo 4 kỹ năng (Nghe – Nói – Đọc – Viết)
  4. Ôn tập SRS + mock test cuối cấp
- UI phải có tab/panel **Study Plan** hiển thị: việc cần làm hôm nay (Today Queue), thanh tiến độ theo kỹ năng, nút "Tạo lại plan" khi đổi thời gian/ngày học.
