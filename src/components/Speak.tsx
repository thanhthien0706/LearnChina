"use client";
import { Icon } from "./Icon";
import { useEffect, useState } from "react";
import { speak, stop } from "@/lib/speech";

export const toast = (message: string) => window.dispatchEvent(new CustomEvent("toast", { detail: message }));

export function say(items: string[], onIndex?: (i: number) => void) {
  speak(items, onIndex).then((error) => error && toast(error));
}

export function Speak({ text, label = "Nghe" }: { text: string; label?: string }) {
  return (
    <button type="button" className="icon" onClick={() => say([text])} aria-label={`${label}: ${text}`} title={label}>
      <Icon name="volume" />
    </button>
  );
}

export function Toast() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => {
      setMessage((e as CustomEvent<string>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setMessage(""), 4000);
    };
    window.addEventListener("toast", show);
    // Danh sách giọng đọc tải bất đồng bộ; gọi sớm để sẵn sàng.
    window.speechSynthesis?.getVoices();
    return () => {
      window.removeEventListener("toast", show);
      stop();
    };
  }, []);
  return (
    <div role="status" className={message ? "toast show" : "toast"}>
      {message}
    </div>
  );
}
