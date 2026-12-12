import assert from "node:assert/strict";
import { test } from "node:test";
import { removeWatermarkInPlace } from "../lib/engine/blend";
import { detectWatermark } from "../lib/engine/detection";
import { defaultBox } from "../lib/engine/geometry";
import { resampleAlpha } from "../lib/engine/alphaMap";
import { loadBank, makeScene, psnr, renderCrop } from "./helpers";

const bank = loadBank();

test("reference alpha map is in range and non-trivial", () => {
  const a = bank.get(96);
  assert.equal(a.length, 96 * 96);
  assert.ok(Math.max(...a) <= 1 && Math.min(...a) >= 0);
  assert.ok(a.filter((v) => v > 0.05).length > 200, "sparkle has visible mass");
  const half = resampleAlpha(a, 96, 48);
  const mean = (x: Float32Array) => x.reduce((s, v) => s + v, 0) / x.length;
  assert.ok(Math.abs(mean(a) - mean(half)) < 0.01, "area average keeps mean alpha");
});

test("defaultBox matches 1080p reference ratios", () => {
  assert.deepEqual(defaultBox(1920, 1080), { x: 1920 - 108 - 72, y: 1080 - 108 - 72, size: 72 });
  assert.deepEqual(defaultBox(1080, 1920), { x: 1080 - 108 - 72, y: 1920 - 108 - 72, size: 72 });
});

test("reverse blend restores pixels and leaves everything outside the box untouched", () => {
  const W = 1080, H = 1920, ov = { x: W - 108 - 72, y: H - 108 - 72, size: 72, gain: 0.6 };
  const { rgba, clean, luma } = renderCrop(W, H, makeScene(3, "mid"), bank, ov);
  const side = luma.width;
  const before = rgba.slice();
  removeWatermarkInPlace(rgba, side, bank.get(72), 72, ov.x - luma.originX, ov.y - luma.originY, 0.6);
  assert.ok(psnr(rgba, clean) > 45, `PSNR after removal ${psnr(rgba, clean).toFixed(1)} dB`);
  assert.ok(psnr(before, clean) < 40, "overlay was actually visible before");
  // Byte-identical outside the box.
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    const inBox = x >= ov.x - luma.originX && x < ov.x - luma.originX + 72 && y >= ov.y - luma.originY && y < ov.y - luma.originY + 72;
    if (inBox) continue;
    const i = (y * side + x) * 4;
    assert.equal(rgba[i], before[i]); assert.equal(rgba[i + 1], before[i + 1]); assert.equal(rgba[i + 2], before[i + 2]);
  }
});

const layouts = [
  { name: "1080x1920 standard", W: 1080, H: 1920, size: 72, m: 108 },
  { name: "1080x1920 inset", W: 1080, H: 1920, size: 72, m: 144 },
  { name: "1920x1080", W: 1920, H: 1080, size: 72, m: 108 },
  { name: "720x1280", W: 720, H: 1280, size: 48, m: 72 },
  { name: "1080x1080 square", W: 1080, H: 1080, size: 72, m: 108 },
];

for (const L of layouts) {
  test(`detects overlay: ${L.name}`, () => {
    const ov = { x: L.W - L.m - L.size, y: L.H - L.m - L.size, size: L.size, gain: 0.6 };
    const crops = [11, 12, 13, 14, 15].map((s, i) => renderCrop(L.W, L.H, makeScene(s, (["mid", "dark", "busy", "mid", "dark"] as const)[i]), bank, ov).luma);
    const r = detectWatermark(crops, L.W, L.H, bank);
    assert.ok(r.detected, `not detected (score ${r.score.toFixed(2)})`);
    assert.ok(Math.abs(r.box.x - ov.x) <= 2 && Math.abs(r.box.y - ov.y) <= 2, `pos off: ${JSON.stringify(r.box)} vs ${JSON.stringify(ov)}`);
    assert.ok(Math.abs(r.box.size - ov.size) <= 3, `size off: ${r.box.size}`);
    assert.ok(Math.abs(r.gain - 0.6) <= 0.15, `gain ${r.gain}`);
  });
}

test("no false positives on clean videos (60 synthetic scenes x 5 layouts)", () => {
  let fp = 0, total = 0;
  for (const L of layouts) for (let seed = 0; seed < 12; seed++) {
    const kinds = ["mid", "dark", "bright", "busy"] as const;
    const crops = [0, 1, 2, 3, 4].map((i) => renderCrop(L.W, L.H, makeScene(seed * 10 + i + 100, kinds[(seed + i) % 4]), bank, null).luma);
    if (detectWatermark(crops, L.W, L.H, bank).detected) fp++;
    total++;
  }
  console.log(`false positives: ${fp}/${total}`);
  assert.equal(fp, 0);
});
