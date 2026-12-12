// Reverse alpha blending:  original = (observed - alpha * 255) / (1 - alpha)
// Only pixels inside the watermark box that the template marks as non-transparent
// are modified. Everything else in the buffer is left untouched.

const ALPHA_FLOOR = 0.002; // skip effectively transparent template pixels
const ALPHA_CEIL = 0.99; // avoid division by ~0
const LOGO_VALUE = 255;

/**
 * @param rgba  RGBA pixels of a rectangular region (e.g. getImageData of the box).
 * @param stride  region width in pixels
 * @param alpha  size*size template alpha (already scaled to `size`)
 * @param size  box size in pixels
 * @param offX/offY  box top-left inside the region
 * @param gain  overlay opacity multiplier (how opaque the watermark is assumed to be)
 * @param strength  0-1 mix between the observed pixel (0) and the full reconstruction (1)
 */
export function removeWatermarkInPlace(
  rgba: Uint8ClampedArray,
  stride: number,
  alpha: Float32Array,
  size: number,
  offX: number,
  offY: number,
  gain: number,
  strength = 1,
): void {
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      let a = alpha[row * size + col] * gain;
      if (a < ALPHA_FLOOR) continue;
      if (a > ALPHA_CEIL) a = ALPHA_CEIL;
      const idx = ((offY + row) * stride + (offX + col)) * 4;
      const inv = 1 / (1 - a);
      const add = a * LOGO_VALUE;
      for (let c = 0; c < 3; c++) {
        const obs = rgba[idx + c];
        const v = obs + strength * ((obs - add) * inv - obs);
        rgba[idx + c] = v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
      }
    }
  }
}
