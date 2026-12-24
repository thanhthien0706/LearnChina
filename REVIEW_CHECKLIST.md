# Checklist `needsReview` — HSK 1

Đối chiếu từng mục với PDF gốc trong `data/hsk-1/`. Sinh tự động từ `src/data/hsk1.json`.

## Bài 8 (l08) — Ngữ pháp 1–10
- Nguồn: `data/hsk-1/Tổng hợp ngữ pháp HSK 1 - Học Bá HSK.pdf`
- Ghi chú: Một số mục có bảng/sơ đồ hoặc ví dụ không tách tự động được — xem từng mục.
- [ ] `g02` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột
- [ ] `g03` không tách được ví dụ có cấu trúc (xem explanation)
- [ ] `g04` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột
- [ ] `g08` không tách được ví dụ có cấu trúc (xem explanation)

## Bài 9 (l09) — Ngữ pháp 11–20
- Nguồn: `data/hsk-1/Tổng hợp ngữ pháp HSK 1 - Học Bá HSK.pdf`
- Ghi chú: Một số mục có bảng/sơ đồ hoặc ví dụ không tách tự động được — xem từng mục.
- [ ] `g11` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột
- [ ] `g12` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột
- [ ] `g19` không tách được ví dụ có cấu trúc (xem explanation)
- [ ] `g20` không tách được ví dụ có cấu trúc (xem explanation); tiêu đề gốc ghi chú lỗi phông hiển thị chữ 口

## Bài 10 (l10) — Ngữ pháp 21–30
- Nguồn: `data/hsk-1/Tổng hợp ngữ pháp HSK 1 - Học Bá HSK.pdf`
- Ghi chú: Một số mục có bảng/sơ đồ hoặc ví dụ không tách tự động được — xem từng mục.
- [ ] `g21` không tách được ví dụ có cấu trúc (xem explanation)
- [ ] `g22` không tách được ví dụ có cấu trúc (xem explanation)
- [ ] `g25` không tách được ví dụ có cấu trúc (xem explanation)
- [ ] `g26` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột
- [ ] `g29` có bảng/sơ đồ trong PDF — nội dung bảng có thể bị lệch cột

## Bài 11 (l11) — Hội thoại HSK 1
- Nguồn: `data/hsk-1/5. Hội thoại HSK 1.pdf`
- Ghi chú: Lớp chữ Hán của PDF bị xáo trộn ở 5/7 trang; chữ Hán chép tay từ ảnh trang. Không có audio gốc.
- [ ] `d01` Bản dịch tiếng Việt trong PDF ghi '8 giờ rưỡi' cho 八点五十分 (8:50) và '8 giờ 30' cho 八点 (8:00) — có thể sai so với chữ Hán; giữ nguyên theo PDF, cần đối chiếu.
- [ ] `d02` Hanzi lấy từ lớp văn bản của PDF (sạch); đối chiếu lại bằng mắt.
- [ ] `d03` Hanzi chép tay từ ảnh trang PDF vì lớp chữ bị xáo trộn.
- [ ] `d04` Hanzi chép tay từ ảnh trang PDF.
- [ ] `d05` Hanzi chép tay từ ảnh. PDF ghi '2 hai' (lỗi chính tả) và 'rượu' cho 啤酒 (bia) ở một số dòng dịch; đã chuẩn hóa nhẹ — đối chiếu lại.
- [ ] `d06` Hanzi chép tay từ ảnh trang PDF.
- [ ] `d07` Hanzi chép tay từ ảnh trang PDF.

## Bài 12 (l12) — Luyện đọc HSK 1
- Nguồn: `data/hsk-1/1. Luyện đọc HSK 1 - Học Bá HSK (Phần 1).pdf`
- Ghi chú: PDF chỉ chứa ảnh (không có lớp văn bản); chữ Hán/pinyin/nghĩa chép tay từ ảnh — cần đối chiếu. Pinyin giữ nguyên như PDF (có thể có lỗi chính tả).
- [ ] `read-1` PDF ghi '一家中国，' (thiếu danh từ như 餐厅/饭店) và pinyin 'shēng hòu' cho 生活 — giữ nguyên theo PDF.
- [ ] `read-2` 
- [ ] `read-3` 
- [ ] `read-4` 
- [ ] `read-5` 
- [ ] `read-6` 
- [ ] `read-7` 

## Bài 28 (l28) — Đề ôn tổng hợp HSK 1 (3.0) — 100 câu
- Nguồn: `data/hsk-1/Đề ôn tổng hợp HSK1 (3.0)/Đề ôn tập HSK 1.pdf`
- Ghi chú: Phần trắc nghiệm dựng lại từ lớp văn bản bị xáo trộn của PDF; đáp án lấy từ Đáp án.pdf. Đối chiếu câu 1–54 với đề gốc.
- 56 mục được đánh dấu (xem `needsReview` trong JSON), ví dụ: ex001, ex002, ex003, ex004, ex005, ex006 …

## Bài 29 (l29) — Học từ vựng qua bộ thủ
- Nguồn: `data/hsk-1/Học từ vựng qua bộ thủ - Học Bá HSK.pdf`
- Ghi chú: PDF dạng thẻ nhiều cột; văn bản trích xuất bị đảo thứ tự nên chưa nhập dữ liệu. Cần nhập thủ công hoặc OCR.
