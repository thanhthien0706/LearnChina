import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tự học tiếng Trung HSK",
  description: "Tự học tiếng Trung HSK 1–6: Nghe – Nói – Đọc – Viết, chạy offline, không cần tài khoản.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
