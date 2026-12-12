import type { Progress } from "@/lib/engine/video";
import { X } from "lucide-react";

const fmtEta = (s: number | null) => (s == null ? "estimating..." : s < 60 ? `${Math.ceil(s)}s left` : `${Math.floor(s / 60)}m ${Math.ceil(s % 60)}s left`);

export function ProcessingProgress({ progress, totalFrames, onCancel }: { progress: Progress; totalFrames: number; onCancel: () => void }) {
  const pct = Math.round(progress.fraction * 100);
  return (
    <section aria-label="Processing" className="mx-auto max-w-[640px] px-5">
      <div className="rounded-[24px] border border-line bg-surface p-8 text-center shadow-[0_12px_32px_-16px_rgba(16,37,30,.12)]">
        <p className="text-5xl font-bold tabular-nums tracking-tight">{pct}%</p>
        <div
          role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Processing progress"
          className="mt-5 h-2.5 overflow-hidden rounded-full bg-mint"
        >
          <div className="h-full rounded-full bg-brand transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <p aria-live="polite" className="mt-5 font-semibold">{progress.stage}</p>
        <p className="mt-1 text-sm tabular-nums text-muted">
          Frame {progress.frames.toLocaleString()}{totalFrames ? ` of about ${totalFrames.toLocaleString()}` : ""} · {progress.fps.toFixed(1)} frames/s · {fmtEta(progress.etaSeconds)}
        </p>
        <p className="mt-5 text-sm text-muted">Keep this tab open until processing finishes.</p>
        <button onClick={onCancel} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-[13px] border border-line px-5 font-semibold text-ink hover:bg-page">
          <X size={16} aria-hidden /> Cancel
        </button>
      </div>
    </section>
  );
}
