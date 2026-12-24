import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { listLevelIds, listLevels, loadLevel } from "@/lib/registry";
import { StudyShell } from "@/components/StudyShell";

export const dynamicParams = false;

export function generateStaticParams() {
  return listLevelIds().map((level) => ({ level }));
}

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const { level } = await params;
  const data = loadLevel(level);
  return { title: data ? `${data.title} · Tự học tiếng Trung` : "Không tìm thấy cấp độ" };
}

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  const data = loadLevel(level);
  if (!data) notFound();
  return <StudyShell data={data} levels={listLevels()} />;
}
