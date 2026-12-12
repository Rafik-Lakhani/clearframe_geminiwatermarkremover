import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { AlphaBank, alphaFromRgb } from "../lib/engine/alphaMap";
import type { LumaCrop } from "../lib/engine/types";

export function loadBank(): AlphaBank {
  const png = PNG.sync.read(readFileSync("public/assets/bg_96.png"));
  return new AlphaBank(alphaFromRgb(png.data, png.width, png.height, 4), png.width);
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Procedural "scene": gradients + waves + hard-edged blocks + fine noise. Returns RGB 0-255. */
export function makeScene(seed: number, kind: "mid" | "dark" | "bright" | "busy") {
  const r = rng(seed);
  const lvl = { mid: 110, dark: 45, bright: 190, busy: 120 }[kind];
  const amp = kind === "busy" ? 70 : 28;
  const fx = 0.004 + r() * 0.01, fy = 0.004 + r() * 0.01, ph = r() * 6.28;
  const blocks = Array.from({ length: kind === "busy" ? 24 : 6 }, () => ({
    x: r() * 1100, y: r() * 1900, w: 20 + r() * 260, h: 20 + r() * 260, d: (r() - 0.5) * 90,
  }));
  const tint = [r() * 20 - 10, r() * 20 - 10, r() * 20 - 10];
  const noise = rng(seed * 7 + 1);
  return (x: number, y: number): [number, number, number] => {
    let v = lvl + amp * Math.sin(x * fx + ph) * Math.cos(y * fy) + (x + y) * 0.004;
    for (const b of blocks) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) v += b.d;
    v += (noise() - 0.5) * 8;
    return [0, 1, 2].map((i) => Math.max(0, Math.min(255, Math.round(v + tint[i])))) as [number, number, number];
  };
}

export interface Overlay { x: number; y: number; size: number; gain: number }

/** Returns RGBA crop of the bottom-right region with optional synthetic overlay composited in. */
export function renderCrop(
  W: number, H: number, scene: ReturnType<typeof makeScene>, bank: AlphaBank, overlay: Overlay | null,
): { rgba: Uint8ClampedArray; luma: LumaCrop; clean: Uint8ClampedArray } {
  const base = Math.min(W, H);
  const side = Math.round(base * 0.42);
  const ox = W - side, oy = H - side;
  const rgba = new Uint8ClampedArray(side * side * 4);
  const clean = new Uint8ClampedArray(side * side * 4);
  const alpha = overlay ? bank.get(overlay.size) : null;
  const luma = new Float32Array(side * side);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const px = scene(ox + x, oy + y);
      const i = (y * side + x) * 4;
      let a = 0;
      if (overlay && alpha) {
        const lx = ox + x - overlay.x, ly = oy + y - overlay.y;
        if (lx >= 0 && ly >= 0 && lx < overlay.size && ly < overlay.size) a = alpha[ly * overlay.size + lx] * overlay.gain;
      }
      for (let c = 0; c < 3; c++) {
        clean[i + c] = px[c];
        rgba[i + c] = Math.round(px[c] * (1 - a) + 255 * a);
      }
      clean[i + 3] = rgba[i + 3] = 255;
      luma[y * side + x] = 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2];
    }
  }
  return { rgba, clean, luma: { luma, width: side, height: side, originX: ox, originY: oy } };
}

export function psnr(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let se = 0, n = 0;
  for (let i = 0; i < a.length; i += 4) for (let c = 0; c < 3; c++) { const d = a[i + c] - b[i + c]; se += d * d; n++; }
  return se === 0 ? Infinity : 10 * Math.log10((255 * 255) / (se / n));
}
