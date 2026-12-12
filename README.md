# Clearframe

Remove the visible Gemini sparkle from Gemini / Veo videos **entirely in your browser**.
No uploads, no accounts, no backend. Static Next.js export, deployable anywhere.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export to ./out
npm run preview    # serves ./out on http://localhost:3000
npm test           # engine unit tests (Node)
npx tsx scripts/quality-eval.ts   # H.264 round-trip measurement (needs ffmpeg + libx264)
```

Use desktop Chrome or Edge. The app needs WebCodecs `VideoDecoder`/`VideoEncoder` with H.264 encoding.

## Deploy

**Vercel:** import the repo (framework: Next.js) or run `npx vercel`. `vercel.json` adds the security headers (CSP etc.). No env vars needed.
**Any static host (Netlify, Cloudflare Pages, S3, GitHub Pages):** upload the `out/` folder after `npm run build`. Copy the headers from `vercel.json` into your host's header config.
Before going public, replace `https://clearframe.example` in `app/robots.ts` and `app/sitemap.ts` with your domain.

## How it works

`lib/engine/*` is DOM-free where possible and unit-tested; `lib/engine/video.ts` is the browser pipeline.

1. `probeVideo` parses the file with MediaBunny (real format sniffing, not the extension) and checks decode/H.264-encode support.
2. `detectInFile` samples 6 frames, crops the bottom-right region, and correlates scaled copies of the reference sparkle alpha (`public/assets/bg_96.png`) against them. A hit needs a strong peak that stands out from the search area and appears in most frames. Otherwise the UI says "Manual adjustment needed" and asks you to confirm a position.
3. Removal is reverse alpha blending inside the watermark box only: `original = (observed - alpha*255) / (1 - alpha)`, with clamping and a 0.99 alpha ceiling. Opacity is estimated by finding the gain at which no sparkle-shaped residue remains (slightly biased stronger).
4. Export uses MediaBunny's `Conversion` with a `process` callback: frames are decoded, the box region is cleaned on a canvas, and the result is encoded to H.264 MP4 (`QUALITY_VERY_HIGH` by default). Timestamps come from the source samples; audio is copied when MP4 supports its codec, otherwise re-encoded, and the export fails with a message rather than dropping audio.

The preview and export call the same `removeWatermarkInPlace` function with the same settings.

## Known limitations (read these)

- **Not verified in a real browser by the author.** The engine, detection, and H.264 round-trip were measured in Node/ffmpeg; the in-browser export, editor interactions, CSP and mobile layout were type-checked and built but not exercised. See `TESTING.md`.
- No Web Worker (only the small watermark box is processed per frame; decode/encode run in the browser's codec threads). No streaming-to-disk save: output is assembled in memory, so very large files can exhaust memory.
- Detection thresholds were tuned on synthetic data only; no real Gemini/Veo footage was available. Expect to fine-tune manually sometimes.
- Only the visible sparkle is handled. Not SynthID, not Veo text marks.
- Re-encoding is lossy. Output is "original resolution, high-quality export", not lossless.
- HDR is detected and warned about; it is exported as SDR H.264.
