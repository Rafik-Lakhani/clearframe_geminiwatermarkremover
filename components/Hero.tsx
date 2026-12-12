import { ShieldCheck } from "lucide-react";

export function Hero() {
  return (
    <section className="mx-auto max-w-[850px] px-5 pb-8 pt-12 text-center md:pt-16">
      <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-brand/15 bg-mint px-3.5 py-1.5 text-[13px] font-semibold text-brand">
        <ShieldCheck size={15} aria-hidden /> Processed on your device
      </p>
      <h1 className="mt-5 text-[38px] font-bold leading-[1.05] md:text-[60px]">
        Remove the <span className="text-brand">Gemini watermark</span>
      </h1>
      <p className="mx-auto mt-4 max-w-[560px] text-[17px] leading-relaxed text-muted">
        Clean your Gemini and Veo videos directly in your browser. No uploads, no signup, completely free.
      </p>
    </section>
  );
}
