import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
export const metadata: Metadata = { title: "Open-source acknowledgments | Clearframe" };

export default function Acknowledgments() {
  return (
    <Prose title="Open-source acknowledgments">
      <p>Clearframe builds on open-source work. Full notices are in THIRD_PARTY_LICENSES.md in the project.</p>
      <ul className="list-disc space-y-2 pl-5">
        <li><a href="https://github.com/GargantuaX/gemini-watermark-remover">GargantuaX/gemini-watermark-remover</a> (MIT, © 2025 Jad, © 2024 AllenK / Kwyshell): source of the reference sparkle alpha captures (bg_48.png, bg_96.png) and geometry observations for Veo videos.</li>
        <li><a href="https://github.com/Vanilagy/mediabunny">MediaBunny</a> (MPL-2.0): video decoding, encoding and MP4 muxing.</li>
        <li>Next.js, React, Tailwind CSS, Lucide icons and the Manrope font (OFL) via Fontsource.</li>
      </ul>
    </Prose>
  );
}
