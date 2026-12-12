"use client";
import { FolderOpen, Lock, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

export function VideoUploader({ onFile, busy }: { onFile: (f: File) => void; busy?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const pick = (files: FileList | null) => { const f = files?.[0]; if (f) onFile(f); };

  return (
    <section aria-label="Upload a video" className="mx-auto max-w-[850px] px-5">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
        className={`relative overflow-hidden rounded-[24px] border-2 border-dashed bg-mint px-6 pb-28 pt-12 text-center shadow-[0_1px_2px_rgba(16,37,30,.04),0_12px_32px_-16px_rgba(16,37,30,.12)] transition-colors duration-200 ${over ? "border-brand bg-[#dff3e8]" : "border-brand/30"}`}
      >
        <div className="mx-auto grid size-16 place-items-center rounded-2xl border border-line bg-surface text-brand">
          <UploadCloud size={30} strokeWidth={1.6} aria-hidden />
        </div>
        <h2 className="mt-5 text-2xl font-semibold">Drop your video here</h2>
        <p className="mt-1 text-muted">or select a video from your device</p>
        <input
          ref={input} type="file" accept="video/mp4,video/quicktime,video/webm,video/*" className="sr-only"
          aria-label="Choose a video file" tabIndex={-1}
          onChange={(e) => { pick(e.target.files); e.target.value = ""; }}
        />
        <button
          type="button" disabled={busy} onClick={() => input.current?.click()}
          className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-[13px] bg-brand px-6 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-brand-hover disabled:opacity-60"
        >
          <FolderOpen size={18} aria-hidden /> {busy ? "Reading video..." : "Choose Video"}
        </button>
        <p className="mt-4 text-[13px] text-muted">MP4, MOV and WebM · Browser compatibility varies</p>
        <svg aria-hidden viewBox="0 0 850 90" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full">
          <path d="M0 62 C120 30 200 76 330 52 S560 24 680 50 S800 58 850 40 V90 H0Z" fill="#167A55" opacity=".09" />
          <path d="M0 74 C140 52 230 86 360 68 S590 48 710 68 S810 76 850 62 V90 H0Z" fill="#167A55" opacity=".14" />
          <path d="M0 84 C160 72 260 92 400 82 S640 70 760 82 S830 86 850 80 V90 H0Z" fill="#167A55" opacity=".2" />
        </svg>
      </div>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-sm text-muted">
        <Lock size={14} aria-hidden /> Your video stays on this device.
      </p>
    </section>
  );
}
