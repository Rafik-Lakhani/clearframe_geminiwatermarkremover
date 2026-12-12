// Alpha-map helpers. Pure TypeScript (no DOM) so they can be unit-tested in Node.
// The reference sparkle capture (public/assets/bg_96.png) is the watermark
// rendered over black, so max(R,G,B)/255 is the overlay alpha at that pixel.

export function alphaFromRgb(
  data: ArrayLike<number>,
  width: number,
  height: number,
  channels: 3 | 4 = 4,
): Float32Array {
  const out = new Float32Array(width * height);
  for (let i = 0; i < out.length; i++) {
    const o = i * channels;
    out[i] = Math.max(data[o], data[o + 1], data[o + 2]) / 255;
  }
  return out;
}

/** Resample a square alpha map to `size` x `size` (area average down, bilinear up). */
export function resampleAlpha(src: Float32Array, srcSize: number, size: number): Float32Array {
  if (size === srcSize) return src.slice();
  const out = new Float32Array(size * size);
  const ratio = srcSize / size;
  if (ratio > 1) {
    for (let y = 0; y < size; y++) {
      const y0 = y * ratio;
      const y1 = y0 + ratio;
      for (let x = 0; x < size; x++) {
        const x0 = x * ratio;
        const x1 = x0 + ratio;
        let sum = 0;
        let area = 0;
        for (let sy = Math.floor(y0); sy < Math.ceil(y1); sy++) {
          const wy = Math.min(sy + 1, y1) - Math.max(sy, y0);
          for (let sx = Math.floor(x0); sx < Math.ceil(x1); sx++) {
            const wx = Math.min(sx + 1, x1) - Math.max(sx, x0);
            sum += src[Math.min(sy, srcSize - 1) * srcSize + Math.min(sx, srcSize - 1)] * wx * wy;
            area += wx * wy;
          }
        }
        out[y * size + x] = sum / area;
      }
    }
  } else {
    for (let y = 0; y < size; y++) {
      const fy = Math.min(Math.max((y + 0.5) * ratio - 0.5, 0), srcSize - 1);
      const y0 = Math.floor(fy);
      const y1 = Math.min(y0 + 1, srcSize - 1);
      const ty = fy - y0;
      for (let x = 0; x < size; x++) {
        const fx = Math.min(Math.max((x + 0.5) * ratio - 0.5, 0), srcSize - 1);
        const x0 = Math.floor(fx);
        const x1 = Math.min(x0 + 1, srcSize - 1);
        const tx = fx - x0;
        const top = src[y0 * srcSize + x0] * (1 - tx) + src[y0 * srcSize + x1] * tx;
        const bot = src[y1 * srcSize + x0] * (1 - tx) + src[y1 * srcSize + x1] * tx;
        out[y * size + x] = top * (1 - ty) + bot * ty;
      }
    }
  }
  return out;
}

/** Caches scaled copies of the reference alpha map. */
export class AlphaBank {
  private cache = new Map<number, Float32Array>();
  constructor(
    private readonly ref: Float32Array,
    private readonly refSize: number,
  ) {}
  get(size: number): Float32Array {
    let a = this.cache.get(size);
    if (!a) {
      a = resampleAlpha(this.ref, this.refSize, size);
      this.cache.set(size, a);
    }
    return a;
  }
}
