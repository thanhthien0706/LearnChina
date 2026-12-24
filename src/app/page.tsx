import { redirect } from "next/navigation";
import { listLevelIds } from "@/lib/registry";

export default function Home() {
  const first = listLevelIds()[0];
  if (!first) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-2xl font-bold">Chưa có dữ liệu HSK</h1>
        <p className="mt-2 text-stone-600">
          Thêm file <code>src/data/hsk1.json</code> (chạy <code>npm run extract:hsk1</code>) rồi tải lại trang.
        </p>
      </main>
    );
  }
  redirect(`/hsk/${first}`);
}
