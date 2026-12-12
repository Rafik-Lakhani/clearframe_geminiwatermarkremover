// Measured round-trip test of the removal algorithm under real H.264 compression.
// clean synthetic video -> add known sparkle (reference alpha, gain 0.6) -> H.264 -> detect + remove -> H.264 -> compare to clean.
// Run: npx tsx scripts/quality-eval.ts   (requires ffmpeg with libx264)
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { removeWatermarkInPlace } from "../lib/engine/blend";
import { detectWatermark } from "../lib/engine/detection";
import { searchRegion } from "../lib/engine/geometry";
import type { LumaCrop } from "../lib/engine/types";
import { loadBank, psnr } from "../tests/helpers";

const W = 720, H = 1280, FPS = 24, N = 48, SIZE = 48, MARGIN = 72, GAIN = 0.6, CRF = process.env.CRF ?? "18";
const T = "/tmp/cf-eval";
const sh = (args: string[]) => { const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8" }); if (r.status) throw new Error(r.stderr); return r; };
spawnSync("mkdir", ["-p", T]);
const FR = W * H * 3, bank = loadBank();
const box = { x: W - MARGIN - SIZE, y: H - MARGIN - SIZE, size: SIZE };

sh(["-f", "lavfi", "-i", `testsrc2=size=${W}x${H}:rate=${FPS}`, "-frames:v", String(N), "-pix_fmt", "rgb24", "-f", "rawvideo", `${T}/clean.rgb`]);
const clean = readFileSync(`${T}/clean.rgb`);
const wm = Buffer.from(clean);
const alpha = bank.get(SIZE);
for (let f = 0; f < N; f++) for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
  const a = alpha[r * SIZE + c] * GAIN, o = f * FR + ((box.y + r) * W + box.x + c) * 3;
  for (let k = 0; k < 3; k++) wm[o + k] = Math.round(clean[o + k] * (1 - a) + 255 * a);
}
writeFileSync(`${T}/wm.rgb`, wm);
const enc = (inp: string, out: string) => sh(["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", inp, "-c:v", "libx264", "-crf", CRF, "-preset", "medium", "-pix_fmt", "yuv420p", out]);
const dec = (inp: string, out: string) => sh(["-i", inp, "-pix_fmt", "rgb24", "-f", "rawvideo", out]);
enc(`${T}/wm.rgb`, `${T}/wm.mp4`); dec(`${T}/wm.mp4`, `${T}/wm_dec.rgb`);
const d = readFileSync(`${T}/wm_dec.rgb`);

// Detect from 6 decoded frames (bottom-right crop, luma) exactly as the browser path does.
const reg = searchRegion(W, H);
const crops: LumaCrop[] = [3, 11, 19, 27, 35, 43].map((f) => {
  const luma = new Float32Array(reg.size * reg.size);
  for (let y = 0; y < reg.size; y++) for (let x = 0; x < reg.size; x++) {
    const o = f * FR + ((reg.y + y) * W + reg.x + x) * 3;
    luma[y * reg.size + x] = 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];
  }
  return { luma, width: reg.size, height: reg.size, originX: reg.x, originY: reg.y };
});
const det = detectWatermark(crops, W, H, bank);
console.log("detection:", JSON.stringify({ detected: det.detected, box: det.box, truth: box, gain: +det.gain.toFixed(2), truthGain: GAIN, score: +det.score.toFixed(2), confidence: +det.confidence.toFixed(2) }));

// Remove using the DETECTED box/gain on every decoded frame (ROI only).
const out = Buffer.from(d);
const a2 = bank.get(det.box.size);
for (let f = 0; f < N; f++) {
  const roi = new Uint8ClampedArray(det.box.size * det.box.size * 4);
  for (let r = 0; r < det.box.size; r++) for (let c = 0; c < det.box.size; c++) for (let k = 0; k < 3; k++) roi[(r * det.box.size + c) * 4 + k] = d[f * FR + ((det.box.y + r) * W + det.box.x + c) * 3 + k];
  removeWatermarkInPlace(roi, det.box.size, a2, det.box.size, 0, 0, process.env.GAIN ? Number(process.env.GAIN) : det.gain);
  for (let r = 0; r < det.box.size; r++) for (let c = 0; c < det.box.size; c++) for (let k = 0; k < 3; k++) out[f * FR + ((det.box.y + r) * W + det.box.x + c) * 3 + k] = roi[(r * det.box.size + c) * 4 + k];
}
writeFileSync(`${T}/out.rgb`, out);
enc(`${T}/out.rgb`, `${T}/out.mp4`); dec(`${T}/out.mp4`, `${T}/out_dec.rgb`);
const fin = readFileSync(`${T}/out_dec.rgb`);

// Metrics over the (slightly padded) watermark region, averaged over all frames.
const pad = 6, R = { x: box.x - pad, y: box.y - pad, s: SIZE + 2 * pad };
const roiOf = (buf: Buffer, f: number) => { const a = new Uint8ClampedArray(R.s * R.s * 4); for (let r = 0; r < R.s; r++) for (let c = 0; c < R.s; c++) for (let k = 0; k < 3; k++) a[(r * R.s + c) * 4 + k] = buf[f * FR + ((R.y + r) * W + R.x + c) * 3 + k]; return a; };
const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
const frames = Array.from({ length: N }, (_, i) => i);
const stage = (buf: Buffer) => +mean(frames.map((f) => psnr(roiOf(buf, f), roiOf(clean, f)))).toFixed(2);
console.log(`ROI PSNR vs clean (dB), CRF ${CRF}:`);
console.log("  watermarked + H.264 :", stage(d));
console.log("  after removal       :", stage(out));
console.log("  after removal + H.264 (final output):", stage(fin));
// Pixels outside the box: removal output vs its decoded input must be byte-identical.
let diffOutside = 0;
for (let f = 0; f < N; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (x >= box.x && x < box.x + SIZE && y >= box.y && y < box.y + SIZE) continue;
  const o = f * FR + (y * W + x) * 3; if (out[o] !== d[o] || out[o + 1] !== d[o + 1] || out[o + 2] !== d[o + 2]) diffOutside++;
}
console.log("changed pixels outside detected box (removal step):", diffOutside);
// ROI SSIM via ffmpeg (final vs clean, luma).
const ss = spawnSync("ffmpeg", ["-hide_banner", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", `${T}/out_dec.rgb`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", `${T}/clean.rgb`, "-lavfi", `[0]crop=${R.s}:${R.s}:${R.x}:${R.y}[a];[1]crop=${R.s}:${R.s}:${R.x}:${R.y}[b];[a][b]ssim`, "-f", "null", "-"], { encoding: "utf8" });
console.log("ROI SSIM (final vs clean):", /All:([0-9.]+)/.exec(ss.stderr)?.[1]);
const ss0 = spawnSync("ffmpeg", ["-hide_banner", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", `${T}/wm_dec.rgb`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${W}x${H}`, "-r", String(FPS), "-i", `${T}/clean.rgb`, "-lavfi", `[0]crop=${R.s}:${R.s}:${R.x}:${R.y}[a];[1]crop=${R.s}:${R.s}:${R.x}:${R.y}[b];[a][b]ssim`, "-f", "null", "-"], { encoding: "utf8" });
console.log("ROI SSIM (watermarked vs clean, for reference):", /All:([0-9.]+)/.exec(ss0.stderr)?.[1]);

// False-positive check on a clean compressed video.
enc(`${T}/clean.rgb`, `${T}/clean.mp4`); dec(`${T}/clean.mp4`, `${T}/clean_dec.rgb`);
const cd = readFileSync(`${T}/clean_dec.rgb`);
const cc: LumaCrop[] = [3, 11, 19, 27, 35, 43].map((f) => { const luma = new Float32Array(reg.size * reg.size); for (let y = 0; y < reg.size; y++) for (let x = 0; x < reg.size; x++) { const o = f * FR + ((reg.y + y) * W + reg.x + x) * 3; luma[y * reg.size + x] = 0.299 * cd[o] + 0.587 * cd[o + 1] + 0.114 * cd[o + 2]; } return { luma, width: reg.size, height: reg.size, originX: reg.x, originY: reg.y }; });
const dc = detectWatermark(cc, W, H, bank);
console.log("clean video detection:", JSON.stringify({ detected: dc.detected, score: +dc.score.toFixed(2) }));
