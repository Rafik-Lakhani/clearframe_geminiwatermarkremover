"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, AlertTriangle, Loader2, RotateCcw, ScanSearch, Sparkles, ChevronDown, Replace } from "lucide-react";
import type { AlphaBank } from "@/lib/engine/alphaMap";
import { removeWatermarkInPlace } from "@/lib/engine/blend";
import { clampBox, defaultBox } from "@/lib/engine/geometry";
import type { DetectionResult, QualityMode, RemovalSettings, WatermarkBox } from "@/lib/engine/types";
import { loadAlphaBank, type VideoInfo } from "@/lib/engine/video";
import { ErrorMessage } from "./ErrorMessage";

export const fmtBytes = (n: number) => (n > 1e9 ? `${(n / 1e9).toFixed(2)} GB` : n > 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

interface Props {
  url: string; info: VideoInfo; settings: RemovalSettings; onSettings: (s: RemovalSettings) => void;
  detection: DetectionResult | "running" | null; autoSettings: RemovalSettings | null;
  quality: QualityMode; onQuality: (q: QualityMode) => void; confirmedInit: boolean;
  error: string | null; onDismissError: () => void;
  onRedetect: () => void; onChangeVideo: () => void; onProcess: () => void;
}

type Corner = "nw" | "ne" | "sw" | "se";

export function Editor(p: Props) {
  const { info, settings, detection } = p;
  const { box } = settings;
  const [mode, setMode] = useState<"original" | "preview">("preview");
  const [guide, setGuide] = useState(true);
  const [bank, setBank] = useState<AlphaBank | null>(null);
  const [confirmed, setConfirmed] = useState(p.confirmedInit);
  const [videoError, setVideoError] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const zoomA = useRef<HTMLCanvasElement>(null), zoomB = useRef<HTMLCanvasElement>(null), patch = useRef<HTMLCanvasElement>(null);
  const tmp = useRef<HTMLCanvasElement | null>(null);
  const drag = useRef<{ m: "move" | Corner; px: number; py: number; box: WatermarkBox } | null>(null);

  useEffect(() => { let on = true; loadAlphaBank().then((b) => on && setBank(b)).catch(() => {}); return () => { on = false; }; }, []);

  const setBox = (b: WatermarkBox) => { setConfirmed(true); p.onSettings({ ...settings, box: clampBox(b, info.width, info.height) }); };
  const patchSettings = (s: Partial<RemovalSettings>) => { setConfirmed(true); p.onSettings({ ...settings, ...s }); };

  const render = useCallback(() => {
    const v = videoRef.current;
    if (!v || !bank || v.readyState < 2 || !v.videoWidth) return;
    const k = v.videoWidth / info.width;
    const pad = Math.round(box.size * 0.5);
    const sx = Math.max(0, box.x - pad), sy = Math.max(0, box.y - pad);
    const sw = Math.min(info.width, box.x + box.size + pad) - sx, sh = Math.min(info.height, box.y + box.size + pad) - sy;
    const t = (tmp.current ??= document.createElement("canvas"));
    t.width = sw; t.height = sh;
    const tc = t.getContext("2d", { willReadFrequently: true })!;
    tc.drawImage(v, sx * k, sy * k, sw * k, sh * k, 0, 0, sw, sh);
    const img = tc.getImageData(0, 0, sw, sh);
    const a = zoomA.current, b = zoomB.current, o = patch.current;
    if (a) { a.width = sw; a.height = sh; a.getContext("2d")!.putImageData(img, 0, 0); }
    removeWatermarkInPlace(img.data, sw, bank.get(box.size), box.size, box.x - sx, box.y - sy, settings.gain, settings.strength);
    if (b) { b.width = sw; b.height = sh; b.getContext("2d")!.putImageData(img, 0, 0); }
    if (o && b) { o.width = box.size; o.height = box.size; o.getContext("2d")!.drawImage(b, box.x - sx, box.y - sy, box.size, box.size, 0, 0, box.size, box.size); }
  }, [bank, box, info.width, info.height, settings.gain, settings.strength]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    render();
    const evs = ["loadeddata", "seeked", "timeupdate", "pause", "play"] as const;
    evs.forEach((e) => v.addEventListener(e, render));
    let id = 0;
    const loop = () => { render(); id = v.requestVideoFrameCallback(loop); };
    if ("requestVideoFrameCallback" in v) id = v.requestVideoFrameCallback(loop);
    return () => { evs.forEach((e) => v.removeEventListener(e, render)); if (id) v.cancelVideoFrameCallback(id); };
  }, [render]);

  const down = (m: "move" | Corner) => (e: React.PointerEvent) => {
    e.preventDefault(); e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { m, px: e.clientX, py: e.clientY, box };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current, r = stage.current?.getBoundingClientRect();
    if (!d || !r) return;
    const k = info.width / r.width, dx = (e.clientX - d.px) * k, dy = (e.clientY - d.py) * k;
    if (d.m === "move") return setBox({ ...d.box, x: d.box.x + dx, y: d.box.y + dy });
    const sx = d.m.includes("e") ? 1 : -1, sy = d.m.includes("s") ? 1 : -1;
    const size = Math.max(12, d.box.size + (sx * dx + sy * dy) / 2);
    setBox({ size, x: sx === 1 ? d.box.x : d.box.x + d.box.size - size, y: sy === 1 ? d.box.y : d.box.y + d.box.size - size });
  };
  const key = (e: React.KeyboardEvent) => {
    const s = e.shiftKey ? 10 : 1;
    const m: Record<string, WatermarkBox> = {
      ArrowLeft: { ...box, x: box.x - s }, ArrowRight: { ...box, x: box.x + s }, ArrowUp: { ...box, y: box.y - s }, ArrowDown: { ...box, y: box.y + s },
      "+": { ...box, size: box.size + s }, "=": { ...box, size: box.size + s }, "-": { ...box, size: box.size - s },
    };
    if (m[e.key]) { e.preventDefault(); setBox(m[e.key]); }
  };

  const pct = (n: number, of: number) => `${(n / of) * 100}%`;
  const needsConfirm = detection !== "running" && detection !== null && !detection.detected;
  const blocked = !info.canExport || detection === "running" || (needsConfirm && !confirmed);
  const handle = "absolute size-3.5 rounded-sm border-2 border-brand bg-white after:absolute after:-inset-3 after:content-[''] touch-none";

  return (
    <section aria-label="Video editor" className="mx-auto grid max-w-[1200px] gap-6 px-5 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
      <div>
        <div className="mb-3 inline-flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="Preview mode">
          {(["original", "preview"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}
              className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition-colors duration-150 ${mode === m ? "bg-brand text-white" : "text-muted hover:text-ink"}`}>
              {m === "original" ? "Original" : "Preview"}
            </button>
          ))}
        </div>
        <div className="grid place-items-center rounded-[22px] bg-stage p-3 sm:p-5">
          <div ref={stage} className="relative overflow-hidden rounded-lg bg-black" style={{ aspectRatio: `${info.width}/${info.height}`, width: `min(100%, ${72 * (info.width / info.height)}vh)` }}>
            <video ref={videoRef} src={p.url} controls playsInline onError={() => setVideoError(true)} className="absolute inset-0 size-full object-contain" />
            <canvas ref={patch} aria-hidden className={`pointer-events-none absolute ${mode === "preview" ? "" : "hidden"}`}
              style={{ left: pct(box.x, info.width), top: pct(box.y, info.height), width: pct(box.size, info.width), height: pct(box.size, info.height) }} />
            {guide && (
              <div role="group" tabIndex={0} aria-label="Watermark selection. Arrow keys move, plus and minus resize, hold Shift for larger steps."
                onKeyDown={key} onPointerDown={down("move")} onPointerMove={move} onPointerUp={() => (drag.current = null)}
                className="absolute cursor-move touch-none border-2 border-dashed border-brand/90 shadow-[0_0_0_1px_rgba(255,255,255,.6)]"
                style={{ left: pct(box.x, info.width), top: pct(box.y, info.height), width: pct(box.size, info.width), height: pct(box.size, info.height) }}>
                {(["nw", "ne", "sw", "se"] as Corner[]).map((c) => (
                  <span key={c} onPointerDown={down(c)} onPointerMove={move} onPointerUp={() => (drag.current = null)}
                    className={`${handle} ${c.includes("n") ? "-top-2" : "-bottom-2"} ${c.includes("w") ? "-left-2" : "-right-2"} ${c === "nw" || c === "se" ? "cursor-nwse-resize" : "cursor-nesw-resize"}`} />
                ))}
              </div>
            )}
          </div>
          {videoError && <p className="mt-3 text-sm text-white/80">Playback preview isn&apos;t available for this format in your browser. Detection and export can still work.</p>}
        </div>
        <div className="mt-4 rounded-[18px] border border-line bg-surface p-4">
          <p className="mb-3 text-sm font-semibold">Zoomed view of the selection <span className="font-normal text-muted">(current frame)</span></p>
          <div className="grid grid-cols-2 gap-3">
            {([["Original", zoomA], ["Cleaned", zoomB]] as const).map(([label, ref]) => (
              <figure key={label}>
                <canvas ref={ref} className="pixelated w-full rounded-lg bg-stage" style={{ aspectRatio: "1", objectFit: "contain" }} aria-label={`${label} zoomed region`} />
                <figcaption className="mt-1 text-center text-[13px] text-muted">{label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      <aside className="flex flex-col gap-4">
        <div className="rounded-[22px] border border-line bg-surface p-5">
          <h2 className="truncate font-semibold" title={info.name}>{info.name}</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm">
            {[["Size", fmtBytes(info.size)], ["Resolution", `${info.width} × ${info.height}`], ["Frame rate", `${info.fps.toFixed(2)} fps`],
              ["Duration", fmtTime(info.duration)], ["Video", info.videoCodec.toUpperCase()], ["Audio", info.audioCodec ? info.audioCodec.toUpperCase() : "None"]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
        </div>

        {info.warnings.map((w) => <ErrorMessage key={w} message={w} />)}
        {p.error && <ErrorMessage message={p.error} onDismiss={p.onDismissError} />}

        <div className="rounded-[22px] border border-line bg-surface p-5">
          <div role="status" className="flex items-start gap-2.5">
            {detection === "running" || detection === null ? (
              <><Loader2 size={18} className="mt-0.5 animate-spin text-muted" aria-hidden /><p className="font-semibold">Looking for the watermark...</p></>
            ) : detection.detected ? (
              <><CheckCircle2 size={18} className="mt-0.5 text-ok" aria-hidden /><div><p className="font-semibold text-ok">Gemini watermark detected</p><p className="text-sm text-muted">Confidence {Math.round(detection.confidence * 100)}% across {detection.framesUsed} frames</p></div></>
            ) : (
              <><AlertTriangle size={18} className="mt-0.5 text-warn" aria-hidden /><div><p className="font-semibold text-warn">Manual adjustment needed</p><p className="text-sm text-muted">Watermark not detected confidently. Adjust the position manually.</p></div></>
            )}
          </div>
          <button onClick={p.onRedetect} disabled={detection === "running"} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold hover:bg-page disabled:opacity-50">
            <ScanSearch size={16} aria-hidden /> Detect automatically
          </button>

          <details className="group mt-4 border-t border-line pt-3">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between font-semibold">
              Fine-tune removal <ChevronDown size={18} className="transition-transform duration-200 group-open:rotate-180" aria-hidden />
            </summary>
            <div className="space-y-3 pb-1 pt-2 text-sm">
              {([
                ["Horizontal position", box.x, 0, info.width - box.size, 1, (v: number) => setBox({ ...box, x: v }), `${box.x}px`],
                ["Vertical position", box.y, 0, info.height - box.size, 1, (v: number) => setBox({ ...box, y: v }), `${box.y}px`],
                ["Watermark size", box.size, 12, Math.floor(Math.min(info.width, info.height) / 3), 1, (v: number) => setBox({ ...box, size: v }), `${box.size}px`],
                ["Watermark opacity", settings.gain, 0.2, 1.2, 0.01, (v: number) => patchSettings({ gain: v }), `${Math.round(settings.gain * 100)}%`],
                ["Removal strength", settings.strength, 0, 1, 0.01, (v: number) => patchSettings({ strength: v }), `${Math.round(settings.strength * 100)}%`],
              ] as const).map(([label, val, min, max, step, set, shown]) => (
                <label key={label} className="block">
                  <span className="flex justify-between"><span>{label}</span><span className="tabular-nums text-muted">{shown}</span></span>
                  <input type="range" min={min} max={max} step={step} value={val} onChange={(e) => set(Number(e.target.value))} />
                </label>
              ))}
              <label className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} /> Show selection guide</label>
              <div className="flex flex-wrap gap-2">
                <button disabled={!p.autoSettings} onClick={() => p.autoSettings && p.onSettings(p.autoSettings)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 font-semibold hover:bg-page disabled:opacity-40"><RotateCcw size={14} aria-hidden /> Reset to automatic</button>
                <button onClick={() => p.onSettings({ box: defaultBox(info.width, info.height), gain: 0.6, strength: 1 })} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line px-3 font-semibold hover:bg-page"><RotateCcw size={14} aria-hidden /> Reset all</button>
              </div>
            </div>
          </details>

          <label className="mt-4 block text-sm">
            <span className="font-semibold">Export quality</span>
            <select value={p.quality} onChange={(e) => p.onQuality(e.target.value as QualityMode)} className="mt-1.5 min-h-11 w-full rounded-xl border border-line bg-white px-3">
              <option value="max">Maximum Quality (default)</option>
              <option value="balanced">Balanced Quality</option>
              <option value="small">Smaller File</option>
            </select>
          </label>
          {needsConfirm && !confirmed && (
            <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" onChange={(e) => setConfirmed(e.target.checked)} /> I&apos;ve placed the box over the sparkle, use this position.</label>
          )}
        </div>

        <div className="sticky bottom-3 z-10 flex flex-col gap-2 lg:static">
          <button onClick={p.onProcess} disabled={blocked}
            className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-brand px-6 text-base font-semibold text-white shadow-lg shadow-brand/20 transition-colors duration-150 hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50">
            <Sparkles size={18} aria-hidden /> Remove Watermark
          </button>
          <p className="text-center text-[13px] text-muted">Processed locally in your browser.</p>
          <button onClick={p.onChangeVideo} className="inline-flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-ink"><Replace size={15} aria-hidden /> Change video</button>
        </div>
      </aside>
    </section>
  );
}
