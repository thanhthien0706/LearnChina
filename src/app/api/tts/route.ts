import { NextRequest, NextResponse } from "next/server";

/**
 * TTS phía server (tùy chọn). Chỉ hoạt động khi có GOOGLE_TTS_API_KEY;
 * nếu không có key trả về 501 và client tự rơi xuống Web Speech API.
 */
export async function GET(req: NextRequest) {
  const key = process.env.GOOGLE_TTS_API_KEY;
  if (!key) return NextResponse.json({ error: "TTS server chưa cấu hình" }, { status: 501 });

  const text = (req.nextUrl.searchParams.get("text") ?? "").slice(0, 300);
  if (!text.trim()) return NextResponse.json({ error: "thiếu text" }, { status: 400 });
  const speed = req.nextUrl.searchParams.get("speed") === "0.7" ? 0.7 : 1;

  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(key)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: "cmn-CN", name: process.env.GOOGLE_TTS_VOICE || "cmn-CN-Wavenet-A" },
      audioConfig: { audioEncoding: "MP3", speakingRate: speed },
    }),
  });
  if (!res.ok) return NextResponse.json({ error: "TTS upstream lỗi" }, { status: 502 });
  const json = (await res.json()) as { audioContent?: string };
  if (!json.audioContent) return NextResponse.json({ error: "không có audio" }, { status: 502 });
  return new NextResponse(Buffer.from(json.audioContent, "base64"), {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
  });
}
