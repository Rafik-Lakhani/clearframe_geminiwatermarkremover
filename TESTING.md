# Testing report (measured, not estimated)

Environment: Node 22, ffmpeg with libx264, Linux sandbox. **No browser was available**, so nothing below involves WebCodecs, the DOM, or MediaBunny at runtime.

## Verified
| Check | Result |
|---|---|
| `npm run build` (Next 16.5.1 static export) | passes; 8 static routes |
| `tsc --noEmit` strict | passes |
| Unit tests (`npm test`) | 9/9 pass |
| - reverse blend restores an overlaid region | ROI PSNR > 45 dB on synthetic scene (uncompressed) |
| - pixels outside the box after removal | byte-identical |
| - detection on 5 layouts (1080x1920 standard + inset margin, 1920x1080, 720x1280, 1080x1080) | detected, position within 2 px, size within 3 px, gain within 0.15 |
| - false positives, 60 clean synthetic scenes (5 layouts x 12) | 0 / 60 |
| Static export network audit | no fetch/XHR/WebSocket/beacon in source except same-origin `/assets/bg_96.png`; no storage APIs; no remote fonts |
| `npm audit --omit=dev` | 0 vulnerabilities |

## H.264 round trip (`scripts/quality-eval.ts`, 720x1280, 48 frames, CRF 18, ffmpeg testsrc2 + known sparkle at gain 0.6)
| Metric | Value |
|---|---|
| Detected box vs truth | exact (600,1160,48); estimated gain 0.61 vs 0.60 |
| ROI PSNR, watermarked + H.264 vs clean | 21.9 dB |
| ROI PSNR after removal | 38.4 dB |
| ROI PSNR after removal + second H.264 encode | 38.8 dB |
| ROI SSIM, watermarked -> final | 0.735 -> 0.842 |
| Pixels changed outside the box by the removal step | 0 |
| Clean compressed video | not detected (score 0.30, threshold 0.40) |

Reading this honestly: removal recovers most of the region but is not perfect. SSIM 0.84 means visible residue is possible on high-contrast content like this synthetic test pattern. The gain bias (x1.1) was chosen from one sweep on this clip; it is not validated on real footage.

## Not verified (no browser / no footage)
In-browser export and playback of the result; audio passthrough and A/V sync; variable frame rate; rotated sources; HDR; 4K and large files; cancel mid-run; sequential videos; Blob URL cleanup; CSP behavior; drag/resize/keyboard interaction; mobile layouts; real Gemini/Veo detection accuracy; Veo text-mark handling.
