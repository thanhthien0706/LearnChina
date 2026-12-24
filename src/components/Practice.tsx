"use client";
import { useEffect, useRef, useState } from "react";
import { compare } from "@/lib/compare";
import { stop as stopSpeech } from "@/lib/speech";
import { Icon } from "./Icon";
import { toast } from "./Speak";

type Recognition = {
  lang: string;
  continuous: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

let stopActive: (() => void) | null = null; // mỗi lúc chỉ một nút được ghi

/**
 * Nút micro: ghi lại giọng mình để nghe lại, đồng thời cho trình duyệt nhận dạng rồi chấm từng âm tiết.
 * Trả về nút và khối kết quả (khối chiếm trọn một hàng).
 */
export function ReadCheck({ target }: { target: string }) {
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [heard, setHeard] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const stopRef = useRef<() => void>(() => {});
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stopRef.current();
    };
  }, []);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  async function start() {
    stopActive?.();
    stopSpeech(); // tránh micro thu cả giọng mẫu
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return toast("Không dùng được micro. Hãy cấp quyền cho trang.");
    }
    if (!alive.current) return stream.getTracks().forEach((t) => t.stop());

    setUrl("");
    setHeard(null);
    setNote("");
    setBusy(true);
    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (!alive.current) return;
      setUrl(URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType })));
      setBusy(false);
    };
    recorder.start();

    let recognition: Recognition | null = null;
    let quiet: ReturnType<typeof setTimeout>;
    const finish = () => {
      clearTimeout(quiet);
      if (recorder.state === "recording") recorder.stop();
    };
    const stop = () => {
      if (recognition) recognition.stop(); // onend sẽ gọi finish
      else finish();
    };
    stopRef.current = stopActive = stop;

    const w = window as unknown as Record<string, (new () => Recognition) | undefined>;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return setNote("Trình duyệt này không chấm được. Hãy bấm lại để dừng, rồi nghe và so với giọng mẫu.");
    try {
      const r = new Ctor();
      r.lang = "zh-CN";
      r.continuous = true;
      r.onresult = (e) => {
        setHeard(Array.from(e.results, (x) => x[0].transcript).join(""));
        clearTimeout(quiet);
        quiet = setTimeout(() => r.stop(), 1500);
      };
      r.onerror = (e) => {
        if (e.error !== "aborted")
          setNote(e.error === "no-speech" ? "Máy không nghe thấy gì." : "Không chấm được (cần mạng). Bạn vẫn nghe lại được bản ghi.");
      };
      r.onend = finish;
      r.start();
      recognition = r;
    } catch {
      setNote("Không chấm được. Bấm lại để dừng ghi.");
    }
  }

  const units = heard === null ? [] : compare(target, heard);
  const right = units.filter((u) => u.mark === "ok").length;

  return (
    <>
      <button
        type="button"
        className={busy ? "icon on" : "icon"}
        onClick={() => (busy ? stopRef.current() : start())}
        title={busy ? "Dừng" : "Đọc thử và chấm"}
        aria-label={`${busy ? "Dừng ghi" : "Đọc thử"}: ${target}`}
      >
        <Icon name={busy ? "stop" : "mic"} />
      </button>
      {(busy || url || heard !== null || note) && (
        <div className="result" aria-live="polite">
          {busy && <p className="muted">Đang nghe… đọc xong bấm nút dừng.</p>}
          {units.length > 0 && (
            <>
              <p>
                {units.map((u, i) => (
                  <span key={i} className={`mark-${u.mark}`} title={{ ok: "Đúng", tone: "Sai thanh điệu", miss: "Sai hoặc thiếu" }[u.mark]}>
                    {u.label}
                  </span>
                ))}
              </p>
              <p>
                <b>{right === units.length ? "Đọc đúng" : `Đúng ${right}/${units.length} âm tiết`}</b>
                <span className="muted"> · máy nghe: {heard}</span>
              </p>
            </>
          )}
          {note && <p className="muted">{note}</p>}
          {url && !busy && <audio controls src={url} />}
        </div>
      )}
    </>
  );
}
