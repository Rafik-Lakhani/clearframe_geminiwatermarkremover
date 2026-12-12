import { CheckCircle2, Download, SlidersHorizontal, RefreshCw } from "lucide-react";
import type { ProcessResult, VideoInfo } from "@/lib/engine/video";
import { ComparisonSlider } from "./ComparisonSlider";
import { fmtBytes, fmtTime } from "./Editor";

export function downloadName(original: string) {
  const base = original.replace(/\.[^./\\]+$/, "").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_") || "video";
  return `${base}_cleaned.mp4`;
}

const AUDIO_TEXT = { copied: "Original audio kept (not re-encoded)", reencoded: "Audio re-encoded to fit MP4", none: "No audio in the original" } as const;

export function DownloadResult(p: { info: VideoInfo; originalUrl: string; cleanedUrl: string; result: ProcessResult; onAnother: () => void; onAdjust: () => void }) {
  const { info, result } = p;
  const rows: [string, string][] = [
    ["Resolution", `${info.width} × ${info.height} (unchanged)`], ["Duration", fmtTime(info.duration)],
    ["Original file", fmtBytes(info.size)], ["Cleaned file", fmtBytes(result.blob.size)],
    ["Audio", AUDIO_TEXT[result.audio]], ["Format", "MP4 (H.264)"],
  ];
  return (
    <section aria-label="Result" className="mx-auto max-w-[1000px] px-5">
      <div className="text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-ok/10 text-ok"><CheckCircle2 size={26} aria-hidden /></span>
        <h2 className="mt-3 text-3xl font-bold">Your video is ready</h2>
        <p className="mt-1 text-muted">Preview the result and download your cleaned video.</p>
      </div>
      <div className="mt-6"><ComparisonSlider originalUrl={p.originalUrl} cleanedUrl={p.cleanedUrl} width={info.width} height={info.height} /></div>
      <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-2 rounded-[18px] border border-line bg-surface p-5 text-sm sm:grid-cols-2">
        {rows.map(([k, v]) => (<div key={k} className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>))}
      </dl>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <a href={p.cleanedUrl} download={downloadName(info.name)} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] bg-brand px-7 font-semibold text-white hover:bg-brand-hover">
          <Download size={18} aria-hidden /> Download MP4
        </a>
        <button onClick={p.onAdjust} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border border-line bg-surface px-6 font-semibold hover:bg-page"><SlidersHorizontal size={17} aria-hidden /> Adjust Removal</button>
        <button onClick={p.onAnother} className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border border-line bg-surface px-6 font-semibold hover:bg-page"><RefreshCw size={17} aria-hidden /> Process Another Video</button>
      </div>
    </section>
  );
}
