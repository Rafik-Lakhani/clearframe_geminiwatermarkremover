// Browser-only video pipeline built on MediaBunny (WebCodecs underneath).
// Everything runs on-device; nothing here performs a network request except
// loading the local reference PNG from the site's own origin. MediaBunny is
// imported lazily so it is only downloaded once a video is chosen.
import { AlphaBank, alphaFromRgb } from "./alphaMap";
import { removeWatermarkInPlace } from "./blend";
import { detectWatermark } from "./detection";
import { searchRegion } from "./geometry";
import type { DetectionResult, LumaCrop, QualityMode, RemovalSettings } from "./types";

export class UserFacingError extends Error {}
export class CancelledError extends Error {}

export interface VideoInfo {
  name: string; size: number; width: number; height: number; duration: number; fps: number;
  frameCount: number; videoCodec: string; audioCodec: string | null; rotation: number;
  hdr: boolean; canExport: boolean; warnings: string[];
}

let bankPromise: Promise<AlphaBank> | null = null;
export function loadAlphaBank(): Promise<AlphaBank> {
  bankPromise ??= (async () => {
    const res = await fetch("/assets/bg_96.png");
    if (!res.ok) throw new UserFacingError("A required reference file is missing. Please reload the page.");
    const bmp = await createImageBitmap(await res.blob());
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0);
    bmp.close();
    return new AlphaBank(alphaFromRgb(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, 4), c.width);
  })().catch((e) => { bankPromise = null; throw e; });
  return bankPromise;
}

const loadMediaBunny = () => import("mediabunny");

async function openInput(file: File) {
  const mb = await loadMediaBunny();
  return new mb.Input({ source: new mb.BlobSource(file), formats: mb.ALL_FORMATS });
}

export function supportsWebCodecs(): boolean {
  return typeof VideoEncoder !== "undefined" && typeof VideoDecoder !== "undefined";
}

export async function probeVideo(file: File): Promise<VideoInfo> {
  if (!file.size) throw new UserFacingError("This file is empty. Please choose a valid video file.");
  if (!supportsWebCodecs())
    throw new UserFacingError("Your browser does not support this video export. Try the latest desktop version of Chrome or Edge.");
  const input = await openInput(file);
  try {
    try { await input.getFormat(); } catch { throw new UserFacingError("We couldn't read this video. Please choose a valid video file."); }
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new UserFacingError("We couldn't find a video track in this file.");
    if (!(await track.canDecode())) throw new UserFacingError("This browser can't decode this video's codec. Try Chrome or Edge on desktop.");
    const [duration, audio, stats, hdr] = await Promise.all([
      input.computeDuration(), input.getPrimaryAudioTrack(), track.computePacketStats(120), track.hasHighDynamicRange(),
    ]);
    const width = track.displayWidth, height = track.displayHeight;
    const canExport = await (await loadMediaBunny()).canEncodeVideo("avc", { width, height });
    const warnings: string[] = [];
    if (!canExport) warnings.push("Your browser does not support this video export. Try the latest desktop version of Chrome or Edge.");
    if (hdr) warnings.push("This looks like HDR video. Export is standard-dynamic-range H.264, so colors may shift.");
    if (file.size > 600 * 1024 * 1024) warnings.push("This is a large file. The export is assembled in memory, so your device may run out of memory.");
    return {
      name: file.name, size: file.size, width, height, duration, fps: stats.averagePacketRate || 30,
      frameCount: Math.round(duration * (stats.averagePacketRate || 30)), videoCodec: track.codec ?? "unknown",
      audioCodec: audio?.codec ?? null, rotation: track.rotation, hdr, canExport, warnings,
    };
  } finally { input.dispose(); }
}

/** Samples frames across the clip and detects the sparkle from the bottom-right region. */
export async function detectInFile(file: File, info: VideoInfo, count = 6): Promise<DetectionResult> {
  const bank = await loadAlphaBank();
  const input = await openInput(file);
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new UserFacingError("We couldn't find a video track in this file.");
    const sink = new (await loadMediaBunny()).CanvasSink(track);
    const ts = Array.from({ length: count }, (_, i) => info.duration * (0.06 + (0.88 * i) / Math.max(1, count - 1)));
    const reg = searchRegion(info.width, info.height);
    const crops: LumaCrop[] = [];
    for await (const w of sink.canvasesAtTimestamps(ts)) {
      if (!w) continue;
      const ctx = (w.canvas as HTMLCanvasElement).getContext("2d", { willReadFrequently: true })!;
      const d = ctx.getImageData(reg.x, reg.y, reg.size, reg.size).data;
      const luma = new Float32Array(reg.size * reg.size);
      for (let i = 0; i < luma.length; i++) luma[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
      crops.push({ luma, width: reg.size, height: reg.size, originX: reg.x, originY: reg.y });
    }
    if (!crops.length) throw new UserFacingError("We couldn't read frames from this video.");
    return detectWatermark(crops, info.width, info.height, bank);
  } finally { input.dispose(); }
}

export interface Progress { fraction: number; frames: number; fps: number; etaSeconds: number | null; stage: string }
export interface ProcessResult { blob: Blob; audio: "copied" | "reencoded" | "none"; frames: number; seconds: number }


export async function processVideo(
  file: File, info: VideoInfo, settings: RemovalSettings, mode: QualityMode,
  onProgress: (p: Progress) => void, signal: AbortSignal,
): Promise<ProcessResult> {
  const bank = await loadAlphaBank();
  const mb = await loadMediaBunny();
  const QUALITY = { max: mb.QUALITY_VERY_HIGH, balanced: mb.QUALITY_HIGH, small: mb.QUALITY_MEDIUM } as const;
  const { box, gain, strength } = settings;
  const alpha = bank.get(box.size);
  const input = await openInput(file);
  const format = new mb.Mp4OutputFormat({ fastStart: "in-memory" });
  const output = new mb.Output({ format, target: new mb.BufferTarget() });
  let canvas: HTMLCanvasElement | null = null;
  let ctx: CanvasRenderingContext2D | null = null;
  let frames = 0;
  const t0 = performance.now();
  try {
    onProgress({ fraction: 0, frames: 0, fps: 0, etaSeconds: null, stage: "Preparing video frames..." });
    const conversion = await mb.Conversion.init({
      input, output, showWarnings: false,
      video: {
        codec: "avc", bitrate: QUALITY[mode], forceTranscode: true,
        ...(info.rotation ? { allowRotationMetadata: false } : {}),
        processedWidth: info.width, processedHeight: info.height,
        process: (sample) => {
          if (!canvas || !ctx) {
            canvas = document.createElement("canvas");
            canvas.width = sample.displayWidth; canvas.height = sample.displayHeight;
            ctx = canvas.getContext("2d", { willReadFrequently: true, alpha: false })!;
          }
          sample.draw(ctx, 0, 0);
          const img = ctx.getImageData(box.x, box.y, box.size, box.size);
          removeWatermarkInPlace(img.data, box.size, alpha, box.size, 0, 0, gain, strength);
          ctx.putImageData(img, box.x, box.y);
          frames++;
          return canvas;
        },
      },
      audio: {},
    });
    if (!conversion.isValid) throw new UserFacingError("This video can't be exported in this browser. Try the latest desktop version of Chrome or Edge.");
    if (info.audioCodec && conversion.discardedTracks.some((d) => d.track.type === "audio"))
      throw new UserFacingError("Audio could not be preserved with this export format.");
    conversion.onProgress = (p) => {
      const sec = (performance.now() - t0) / 1000;
      onProgress({
        fraction: p, frames, fps: sec > 0 ? frames / sec : 0,
        etaSeconds: p > 0.02 ? (sec * (1 - p)) / p : null,
        stage: p < 0.98 ? "Removing watermark..." : "Creating final MP4...",
      });
    };
    const onAbort = () => void conversion.cancel();
    signal.addEventListener("abort", onAbort, { once: true });
    if (signal.aborted) onAbort();
    try { await conversion.execute(); }
    catch (e) {
      if (e instanceof mb.ConversionCanceledError || signal.aborted) throw new CancelledError("Processing was cancelled. Your original video is unchanged.");
      throw e;
    } finally { signal.removeEventListener("abort", onAbort); }
    if (frames === 0) throw new UserFacingError("No frames could be decoded from this video.");
    const buffer = (output.target as InstanceType<typeof mb.BufferTarget>).buffer;
    if (!buffer) throw new UserFacingError("Export failed. Please try again.");
    const audio = !info.audioCodec ? "none" : format.getSupportedAudioCodecs().includes(info.audioCodec as never) ? "copied" : "reencoded";
    return { blob: new Blob([buffer], { type: "video/mp4" }), audio, frames, seconds: (performance.now() - t0) / 1000 };
  } finally { input.dispose(); canvas = null; ctx = null; }
}
