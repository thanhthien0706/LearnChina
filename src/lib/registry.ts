import "server-only";
import fs from "node:fs";
import path from "node:path";
import { HskLevelData, type LevelInfo } from "@/types/hsk";

const DATA_DIR = path.join(process.cwd(), "src", "data");

/** Tự nhận diện mọi file src/data/hsk<N>.json — thêm cấp mới chỉ cần thả file JSON vào. */
export function listLevelIds(): string[] {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs
    .readdirSync(DATA_DIR)
    .map((f) => /^(hsk\d+)\.json$/.exec(f)?.[1])
    .filter((x): x is string => Boolean(x))
    .sort((a, b) => Number(a.slice(3)) - Number(b.slice(3)));
}

const cache = new Map<string, HskLevelData>();

export function loadLevel(id: string): HskLevelData | null {
  if (!/^hsk\d+$/.test(id)) return null;
  const hit = cache.get(id);
  if (hit) return hit;
  const file = path.join(DATA_DIR, `${id}.json`);
  if (!fs.existsSync(file)) return null;
  const parsed = HskLevelData.safeParse(JSON.parse(fs.readFileSync(file, "utf8")));
  if (!parsed.success) {
    throw new Error(`Dữ liệu ${id}.json không hợp lệ:\n${parsed.error.message}`);
  }
  cache.set(id, parsed.data);
  return parsed.data;
}

export function listLevels(): LevelInfo[] {
  const out: LevelInfo[] = [];
  for (const id of listLevelIds()) {
    const d = loadLevel(id);
    if (d) out.push({ id: d.level, title: d.title, lessonCount: d.lessons.filter((l) => !l.skipped).length });
  }
  return out;
}
