"use client";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fmtTime } from "./Editor";

export function ComparisonSlider({ originalUrl, cleanedUrl, width, height }: { originalUrl: string; cleanedUrl: string; width: number; height: number }) {
  const a = useRef<HTMLVideoElement>(null), b = useRef<HTMLVideoElement>(null);
  const [pos, setPos] = useState(50), [playing, setPlaying] = useState(false), [t, setT] = useState(0), [dur, setDur] = useState(0), [muted, setMuted] = useState(false);

  useEffect(() => {
    const cleaned = b.current, orig = a.current;
    if (!cleaned || !orig) return;
    const tick = () => {
      setT(cleaned.currentTime);
      if (Math.abs(orig.currentTime - cleaned.currentTime) > 0.12) orig.currentTime = cleaned.currentTime;
    };
    const meta = () => setDur(cleaned.duration || 0);
    const end = () => setPlaying(false);
    cleaned.addEventListener("timeupdate", tick); cleaned.addEventListener("loadedmetadata", meta); cleaned.addEventListener("ended", end);
    return () => { cleaned.removeEventListener("timeupdate", tick); cleaned.removeEventListener("loadedmetadata", meta); cleaned.removeEventListener("ended", end); };
  }, []);

  const toggle = async () => {
    const [o, c] = [a.current, b.current];
    if (!o || !c) return;
    if (c.paused) { o.currentTime = c.currentTime; await Promise.all([o.play(), c.play()]).catch(() => {}); setPlaying(true); }
    else { o.pause(); c.pause(); setPlaying(false); }
  };
  const seek = (v: number) => { if (a.current && b.current) { a.current.currentTime = v; b.current.currentTime = v; setT(v); } };

  return (
    <div className="grid gap-3">
      <div className="grid place-items-center rounded-[22px] bg-stage p-3 sm:p-5">
        <div className="relative select-none overflow-hidden rounded-lg bg-black" style={{ aspectRatio: `${width}/${height}`, width: `min(100%, ${70 * (width / height)}vh)` }}>
          <video ref={a} src={originalUrl} muted playsInline className="absolute inset-0 size-full object-contain" />
          <video ref={b} src={cleanedUrl} muted={muted} playsInline className="absolute inset-0 size-full object-contain" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${pos}%` }}>
            <span className="absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-xs font-bold text-brand shadow">↔</span>
          </div>
          <span className="pointer-events-none absolute left-2 top-2 rounded bg-black/55 px-2 py-0.5 text-xs font-semibold text-white">Original</span>
          <span className="pointer-events-none absolute right-2 top-2 rounded bg-brand px-2 py-0.5 text-xs font-semibold text-white">Cleaned</span>
          <input type="range" min={0} max={100} step={0.5} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label="Comparison slider: drag to reveal original or cleaned video"
            className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-[16px] border border-line bg-surface px-3 py-2">
        <button onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid size-11 place-items-center rounded-xl bg-brand text-white hover:bg-brand-hover">
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
        <input type="range" min={0} max={dur || 1} step={0.01} value={t} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek" />
        <span className="w-24 shrink-0 text-right text-sm tabular-nums text-muted">{fmtTime(t)} / {fmtTime(dur)}</span>
        <button onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className="grid size-11 place-items-center rounded-xl border border-line hover:bg-page">
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>
    </div>
  );
}
