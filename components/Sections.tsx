import { Film, MonitorPlay, ScanEye, ShieldCheck, Zap, Download } from "lucide-react";

export function PrivacyFeatures() {
  const items = [
    { Icon: ShieldCheck, t: "Private by design", d: "Your video never leaves your device." },
    { Icon: Zap, t: "Local processing", d: "Powered by your browser." },
    { Icon: MonitorPlay, t: "Original resolution", d: "High-quality video export." },
  ];
  return (
    <section id="privacy" aria-label="Why Clearframe" className="mx-auto mt-14 grid max-w-[850px] gap-6 px-5 sm:grid-cols-3">
      {items.map(({ Icon, t, d }) => (
        <div key={t} className="flex items-start gap-3">
          <Icon size={22} strokeWidth={1.6} className="mt-0.5 shrink-0 text-brand" aria-hidden />
          <div>
            <h3 className="font-semibold">{t}</h3>
            <p className="mt-0.5 text-[15px] text-muted">{d}</p>
          </div>
        </div>
      ))}
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    { Icon: Film, t: "Select your video", d: "Choose a Gemini or Veo clip. It opens locally." },
    { Icon: ScanEye, t: "Preview the removal", d: "Clearframe finds the sparkle. Check it, nudge it if needed." },
    { Icon: Download, t: "Download your MP4", d: "Same resolution, no watermark added." },
  ];
  return (
    <section id="how" className="mx-auto mt-24 max-w-[1000px] px-5">
      <h2 className="text-3xl font-semibold">How it works</h2>
      <ol className="mt-8 grid gap-8 md:grid-cols-3">
        {steps.map(({ Icon, t, d }, i) => (
          <li key={t} className="border-t border-line pt-5">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-mint text-sm font-bold text-brand">{i + 1}</span>
              <Icon size={20} strokeWidth={1.6} className="text-muted" aria-hidden />
            </div>
            <h3 className="mt-4 text-lg font-semibold">{t}</h3>
            <p className="mt-1 text-muted">{d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FAQS: [string, string][] = [
  ["Is Clearframe completely free?", "Yes. No account, no payment, no credits and no daily limits. Your own device does the work."],
  ["Does my video get uploaded?", "No. Your video is decoded, cleaned and re-encoded inside your browser. Nothing from it is sent to any server. The site itself is delivered by a normal web host, which may keep standard access logs, but those never include your video."],
  ["Which Gemini watermark is supported?", "The visible four-point sparkle in the bottom-right corner of Gemini and Veo videos. Clearframe does not touch invisible provenance signals such as SynthID, and it does not remove other marks or text."],
  ["Will my video quality change?", "Resolution, aspect ratio, duration and frame timing are kept. Because the video is re-encoded to H.264 MP4, tiny pixel differences are possible, so we don't call it lossless. The default is the highest quality setting."],
  ["Is my original audio preserved?", "When MP4 supports the original audio format, it is copied without re-encoding. If it can't be kept, Clearframe tells you instead of exporting a silent file."],
  ["Does it work on mobile?", "It can, if your phone's browser supports WebCodecs with H.264 encoding. Large files may run out of memory on phones. A recent desktop Chrome or Edge is the most reliable choice."],
  ["Can I process multiple videos?", "One at a time. Choose \u201CProcess Another Video\u201D when you finish; there is no limit on how many."],
  ["Why was the watermark not detected?", "Detection compares the sparkle shape across several frames. Very bright or flat corners, heavy compression, or a different mark can defeat it. Open Fine-tune removal and place the box over the sparkle yourself."],
  ["Which browser should I use?", "The latest desktop Chrome or Edge. Other browsers may lack the video encoder Clearframe needs."],
];

export function FAQ() {
  return (
    <section id="faq" className="mx-auto mt-24 max-w-[760px] px-5">
      <h2 className="text-3xl font-semibold">Questions</h2>
      <div className="mt-6 divide-y divide-line rounded-[20px] border border-line bg-surface">
        {FAQS.map(([q, a]) => (
          <details key={q} className="group px-5 py-1">
            <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-4 font-semibold">
              {q}
              <span aria-hidden className="text-xl text-muted transition-transform duration-200 group-open:rotate-45">+</span>
            </summary>
            <p className="pb-4 pr-6 text-[15px] leading-relaxed text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
