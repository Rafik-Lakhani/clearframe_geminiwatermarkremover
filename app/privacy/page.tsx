import type { Metadata } from "next";
import { Prose } from "@/components/Prose";
export const metadata: Metadata = { title: "Privacy | Clearframe" };

export default function Privacy() {
  return (
    <Prose title="Privacy">
      <p>Clearframe processes videos inside your browser using your own CPU and GPU. Your video, its frames, audio, file name, metadata and the settings you choose are never sent anywhere by this application.</p>
      <h2>What the app stores</h2>
      <p>Nothing. Clearframe does not use cookies, localStorage, sessionStorage, IndexedDB or Cache Storage for your data. Videos exist only in memory and as temporary in-browser Blob URLs, which are released when you change videos, reset, or close the page.</p>
      <h2>What the app does not include</h2>
      <p>No accounts, analytics, advertising, tracking pixels or third-party scripts. Fonts and the watermark reference images are served from the same origin as the site.</p>
      <h2>Hosting</h2>
      <p>The site is a static website. Whoever hosts it (for example Vercel) receives ordinary web requests for the page and its files and may keep standard access logs such as IP address and user agent. Those logs do not contain your video. We can&apos;t speak for the privacy practices of any particular host; check theirs.</p>
    </Prose>
  );
}
