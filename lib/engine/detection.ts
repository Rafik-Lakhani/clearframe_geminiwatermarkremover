// Watermark detection by multi-frame template correlation.
// The Gemini sparkle is a semi-transparent white overlay, so the luma inside its
// shape rises in proportion to the template alpha. We slide scaled copies of the
// reference alpha over the bottom-right region of several sampled frames and
// keep the (size, x, y) with the highest mean Pearson correlation. A result only
// counts as "detected" when the peak is strong, stands out from the rest of the
// search area, and shows up in most of the sampled frames.
import type { AlphaBank } from "./alphaMap";
import { MIN_SIZE } from "./geometry";
import type { DetectionResult, LumaCrop, WatermarkBox } from "./types";

/** Removal is nudged slightly stronger than the measured opacity: a faint residual sparkle is more
 * visible than slight over-correction (flat PSNR from 0.6 to 0.9, steep drop below 0.5 in our H.264 sweep). */
export const GAIN_BIAS = 1.1;
export const THRESHOLDS = { score: 0.4, zScore: 6, frameShare: 0.6, frameScore: 0.2 };

function ncc(crop: LumaCrop, alpha: Float32Array, size: number, bx: number, by: number, step: number): number {
  let n = 0, sl = 0, sll = 0, sa = 0, saa = 0, sla = 0;
  for (let row = 0; row < size; row += step) {
    const lo = (by + row) * crop.width + bx;
    const ao = row * size;
    for (let col = 0; col < size; col += step) {
      const l = crop.luma[lo + col];
      const a = alpha[ao + col];
      n++; sl += l; sll += l * l; sa += a; saa += a * a; sla += l * a;
    }
  }
  const vl = sll - (sl * sl) / n;
  const va = saa - (sa * sa) / n;
  if (vl < 0.25 * n || va <= 0) return 0; // flat/saturated patch carries no evidence
  return (sla - (sl * sa) / n) / Math.sqrt(vl * va);
}

function meanScore(crops: LumaCrop[], alpha: Float32Array, size: number, x: number, y: number, step: number) {
  let sum = 0;
  for (const c of crops) sum += ncc(c, alpha, size, x - c.originX, y - c.originY, step);
  return sum / crops.length;
}

function fits(c: LumaCrop, x: number, y: number, size: number) {
  return x - c.originX >= 0 && y - c.originY >= 0 && x - c.originX + size <= c.width && y - c.originY + size <= c.height;
}

/**
 * Estimates the overlay strength for a known box. For each candidate gain we undo the
 * overlay on the box luma and measure how much sparkle-shaped structure is left
 * (correlation with the template). Too little gain leaves a positive residue, too
 * much leaves a negative one; the estimate is where the mean residue crosses zero.
 */
export function estimateGain(crops: LumaCrop[], box: WatermarkBox, alpha: Float32Array): number {
  const n = box.size * box.size;
  const patches = crops.filter((c) => fits(c, box.x, box.y, box.size)).map((c) => {
    const p = new Float32Array(n);
    for (let r = 0; r < box.size; r++) for (let q = 0; q < box.size; q++) p[r * box.size + q] = c.luma[(box.y - c.originY + r) * c.width + box.x - c.originX + q];
    return p;
  });
  if (!patches.length) return 0.6;
  let sa = 0, saa = 0;
  for (let i = 0; i < n; i++) { sa += alpha[i]; saa += alpha[i] * alpha[i]; }
  const va = saa - (sa * sa) / n;
  const residue = (g: number) => {
    let total = 0, used = 0;
    for (const p of patches) {
      let sl = 0, sll = 0, sla = 0;
      for (let i = 0; i < n; i++) {
        const a = Math.min(alpha[i] * g, 0.99);
        const l = (p[i] - 255 * a) / (1 - a);
        sl += l; sll += l * l; sla += l * alpha[i];
      }
      const vl = sll - (sl * sl) / n;
      if (vl < 0.25 * n || va <= 0) continue;
      total += (sla - (sl * sa) / n) / Math.sqrt(vl * va); used++;
    }
    return used ? total / used : NaN;
  };
  let prevG = 0.2, prevR = residue(prevG);
  if (Number.isNaN(prevR)) return 0.6;
  if (prevR <= 0) return 0.2;
  for (let g = 0.22; g <= 1.2001; g += 0.02) {
    const r = residue(g);
    if (Number.isNaN(r)) continue;
    if (r <= 0) return Math.min(1.2, Math.max(0.2, prevG + ((g - prevG) * prevR) / (prevR - r)));
    prevG = g; prevR = r;
  }
  return 1.2;
}

export function detectWatermark(
  crops: LumaCrop[],
  frameWidth: number,
  frameHeight: number,
  bank: AlphaBank,
): DetectionResult {
  const none: DetectionResult = {
    box: { x: 0, y: 0, size: MIN_SIZE }, gain: 0.6, confidence: 0, detected: false, score: 0, framesUsed: crops.length,
  };
  if (!crops.length) return none;
  const base = Math.min(frameWidth, frameHeight);
  const s0 = Math.round(base / 15);
  const sizes = [...new Set([0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4].map((f) => Math.round(s0 * f)))].filter((s) => s >= MIN_SIZE);
  const mMin = Math.round(base * 0.03), mMax = Math.round(base * 0.2);
  const step = Math.max(2, Math.round(base / 270));

  let best = { score: -1, size: 0, x: 0, y: 0 };
  let n = 0, sum = 0, sum2 = 0;
  for (const size of sizes) {
    const alpha = bank.get(size);
    const stride = size >= 48 ? 2 : 1;
    for (let mx = mMin; mx <= mMax; mx += step) {
      for (let my = mMin; my <= mMax; my += step) {
        const x = frameWidth - mx - size, y = frameHeight - my - size;
        if (!crops.every((c) => fits(c, x, y, size))) continue;
        const s = meanScore(crops, alpha, size, x, y, stride);
        n++; sum += s; sum2 += s * s;
        if (s > best.score) best = { score: s, size, x, y };
      }
    }
  }
  if (n === 0 || best.score < 0) return none;
  const mu = sum / n;
  const sd = Math.sqrt(Math.max(sum2 / n - mu * mu, 1e-9));

  // Fine refinement around the coarse peak.
  let fine = { ...best, score: -1 };
  for (let ds = -3; ds <= 3; ds++) {
    const size = best.size + ds;
    if (size < MIN_SIZE) continue;
    const alpha = bank.get(size);
    for (let dx = -step; dx <= step; dx++) {
      for (let dy = -step; dy <= step; dy++) {
        const x = best.x + dx, y = best.y + dy;
        const bx = x, by = y;
        if (!crops.every((c) => fits(c, bx, by, size))) continue;
        const s = meanScore(crops, alpha, size, bx, by, 1);
        if (s > fine.score) fine = { score: s, size, x: bx, y: by };
      }
    }
  }
  const box: WatermarkBox = { x: fine.x, y: fine.y, size: fine.size };
  const alpha = bank.get(box.size);
  const z = (fine.score - mu) / sd;
  const perFrame = crops.map((c) => ncc(c, alpha, box.size, box.x - c.originX, box.y - c.originY, 1));
  const share = perFrame.filter((s) => s >= THRESHOLDS.frameScore).length / crops.length;
  const detected = fine.score >= THRESHOLDS.score && z >= THRESHOLDS.zScore && share >= THRESHOLDS.frameShare;
  const confidence = Math.max(0, Math.min(1, ((fine.score - 0.15) / 0.45) * (0.5 + 0.5 * share)));
  return { box, gain: Math.min(1.2, estimateGain(crops, box, alpha) * GAIN_BIAS), confidence, detected, score: fine.score, framesUsed: crops.length };
}
