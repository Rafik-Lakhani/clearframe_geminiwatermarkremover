import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
export const metadata: Metadata = { title: "Terms of use | Clearframe" };

export default function Terms() {
  return (
    <Prose title="Terms of use">
      <p>Clearframe is provided free of charge, &ldquo;as is&rdquo;, without warranty of any kind.</p>
      <h2>Responsible use</h2>
      <p>Only process videos you own or have permission to edit. You are responsible for how you use and share the results, including any disclosure obligations that apply to AI-generated media where you publish it.</p>
      <h2>Scope</h2>
      <p>Clearframe only targets the visible Gemini sparkle overlay. It does not remove or alter invisible provenance signals such as SynthID, and it is not affiliated with or endorsed by Google.</p>
      <h2>Output</h2>
      <p>Exported videos are re-encoded. Quality is high but not guaranteed to be pixel-identical to the original.</p>
    </Prose>
  );
}
