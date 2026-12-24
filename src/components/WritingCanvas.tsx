"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };

const SIZE = 360; // độ phân giải nội bộ (px)

/** Khung viết tự do: ô mễ tự, Pointer Events (chuột/bút/cảm ứng), Undo / Clear / Zoom. */
export function WritingCanvas({ guide }: { guide?: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokes = useRef<Point[][]>([]);
  const drawing = useRef<Point[] | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showGuide, setShowGuide] = useState(true);
  const [count, setCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    // nền
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(0, 0, SIZE, SIZE);
    // chữ mẫu mờ
    if (guide && showGuide) {
      ctx.fillStyle = "rgba(120,113,108,0.18)";
      ctx.font = `${SIZE * 0.78}px "Noto Sans SC","PingFang SC","Microsoft YaHei",serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(guide, SIZE / 2, SIZE / 2 + SIZE * 0.04);
    }
    // ô mễ tự
    ctx.strokeStyle = "rgba(185,28,28,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, SIZE - 2, SIZE - 2);
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(SIZE / 2, 0);
    ctx.lineTo(SIZE / 2, SIZE);
    ctx.moveTo(0, SIZE / 2);
    ctx.lineTo(SIZE, SIZE / 2);
    ctx.moveTo(0, 0);
    ctx.lineTo(SIZE, SIZE);
    ctx.moveTo(SIZE, 0);
    ctx.lineTo(0, SIZE);
    ctx.stroke();
    ctx.setLineDash([]);
    // nét viết
    ctx.strokeStyle = "#1c1917";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const all = drawing.current ? [...strokes.current, drawing.current] : strokes.current;
    for (const s of all) {
      if (s.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(s[0].x, s[0].y);
      if (s.length === 1) ctx.lineTo(s[0].x + 0.01, s[0].y);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
      ctx.stroke();
    }
  }, [guide, showGuide]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  function pos(e: React.PointerEvent<HTMLCanvasElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * SIZE, y: ((e.clientY - r.top) / r.height) * SIZE };
  }

  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = [pos(e)];
    redraw();
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    drawing.current.push(pos(e));
    redraw();
  }
  function up() {
    if (!drawing.current) return;
    strokes.current.push(drawing.current);
    drawing.current = null;
    setCount(strokes.current.length);
    redraw();
  }
  function undo() {
    strokes.current.pop();
    setCount(strokes.current.length);
    redraw();
  }
  function clear() {
    strokes.current = [];
    drawing.current = null;
    setCount(0);
    redraw();
  }

  return (
    <div className="space-y-3">
      <div className="overflow-auto rounded-xl border border-stone-300 bg-white" style={{ maxHeight: "34rem" }}>
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          aria-label="Khung viết chữ Hán, dùng chuột, bút hoặc ngón tay"
          className="block touch-none cursor-crosshair"
          style={{ width: `${SIZE * zoom}px`, height: `${SIZE * zoom}px`, maxWidth: zoom === 1 ? "100%" : "none" }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button type="button" onClick={undo} disabled={count === 0} className="rounded-lg border border-stone-300 px-3 py-1.5 enabled:hover:bg-stone-100 disabled:opacity-40">
          ↶ Hoàn tác nét
        </button>
        <button type="button" onClick={clear} disabled={count === 0} className="rounded-lg border border-stone-300 px-3 py-1.5 enabled:hover:bg-stone-100 disabled:opacity-40">
          Xóa hết
        </button>
        <label className="ml-2 inline-flex items-center gap-2">
          Zoom
          <input
            type="range"
            min={1}
            max={2.5}
            step={0.25}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Phóng to khung viết"
          />
          <span className="w-10 tabular-nums text-stone-500">{Math.round(zoom * 100)}%</span>
        </label>
        {guide && (
          <label className="ml-2 inline-flex items-center gap-1">
            <input type="checkbox" checked={showGuide} onChange={(e) => setShowGuide(e.target.checked)} />
            Chữ mẫu mờ
          </label>
        )}
        <span className="text-stone-400">{count} nét</span>
      </div>
    </div>
  );
}
