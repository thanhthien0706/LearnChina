# Tự học tiếng Trung HSK (Next.js)

Nghe – Nói – Đọc – Viết, chạy offline, không cần key. Hiện có dữ liệu **HSK 1**; HSK 2–6 tự xuất hiện khi thêm `src/data/hsk<N>.json`.

```bash
npm install
npm run typecheck   # tsc --noEmit
npm run lint
npm run dev         # http://localhost:3000  -> /hsk/hsk1
npm run extract:hsk1  # (tùy chọn) trích lại PDF -> src/data/hsk1.json (cần poppler `pdftotext`, python3)
```

- PDF gốc (chỉ đọc): `data/hsk-1/`. Script: `scripts/extract_hsk1.py`; phần chép tay từ ảnh: `scripts/manual/*.json`.
- Biến môi trường tùy chọn: xem `.env.example` (Google TTS qua `/api/tts`).
- Cần đối chiếu với PDF: xem `REVIEW_CHECKLIST.md`.

## Study Plan & SRS
Khóa học là **một** thanh bên theo ngày: “Tổng quan & Plan” (Study Plan: Today Queue, tiến độ theo kỹ năng, 4 phase, ôn thẻ SRS; plan có sẵn, cố định 45 phút mỗi ngày học, không cần tạo) và **Ngày 1, Ngày 2…** (nhóm theo phase). Mỗi ngày gồm các bài của plan, 5 tab kỹ năng và nút “Đánh dấu hoàn thành”.
Logic ở `src/lib/study-plan.ts`; dữ liệu lưu trong `hsk_progress:<level>` (`srs`, `studyPlan`, `skillSeen`).
