import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Toast } from "@/components/Speak";
import "./globals.css";

export const metadata: Metadata = { title: "Học Hán ngữ 1", description: "Giáo trình Hán ngữ, Tập 1 quyển Thượng — 63 buổi, 45 phút mỗi ngày" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    // Tiện ích trình duyệt có thể thêm class vào <html> (vd. "mdl-js") trước khi React chạy.
    <html lang="vi" suppressHydrationWarning>
      <body>
        <header>
          <Link href="/" className="brand">汉语 · Hán ngữ 1</Link>
          <nav>
            <Link href="/">Bài học</Link>
            <Link href="/on-tap">Ôn tập</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer>
          Âm thanh pinyin: <a href="https://github.com/hugolpz/audio-cmn">audio-cmn</a> (CC BY-SA 4.0). Nét chữ:{" "}
          <a href="https://hanziwriter.org">Hanzi Writer</a>. Tiến độ lưu trên trình duyệt này.
        </footer>
        <Toast />
      </body>
    </html>
  );
}
