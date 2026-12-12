import type { WatermarkBox } from "./types";

export const MIN_SIZE = 12;

/**
 * Starting estimate only. Ratios come from 1080p Veo/Gemini captures
 * (72px sparkle, 108px margin) expressed against the short side of the frame.
 * Detection searches around this; it is never treated as a detection result.
 */
export function defaultBox(width: number, height: number): WatermarkBox {
  const base = Math.min(width, height);
  const size = Math.max(MIN_SIZE, Math.round(base / 15));
  const margin = Math.round(base / 10);
  return clampBox({ x: width - margin - size, y: height - margin - size, size }, width, height);
}

export function clampBox(b: WatermarkBox, width: number, height: number): WatermarkBox {
  const size = Math.max(MIN_SIZE, Math.min(Math.round(b.size), Math.min(width, height)));
  const x = Math.max(0, Math.min(Math.round(b.x), width - size));
  const y = Math.max(0, Math.min(Math.round(b.y), height - size));
  return { x, y, size };
}

/** Bottom-right search region used for detection (square, short-side based). */
export function searchRegion(width: number, height: number) {
  const base = Math.min(width, height);
  const side = Math.min(Math.round(base * 0.42), width, height);
  return { x: width - side, y: height - side, size: side };
}
