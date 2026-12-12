/** A square watermark box in original video pixel coordinates. */
export interface WatermarkBox {
  x: number;
  y: number;
  size: number;
}

export interface DetectionResult {
  box: WatermarkBox;
  /** Estimated overlay strength (alpha multiplier), 0.2-1.0. */
  gain: number;
  /** 0-1. Derived from multi-frame template correlation. */
  confidence: number;
  detected: boolean;
  /** Mean normalized correlation at the chosen box (diagnostic). */
  score: number;
  framesUsed: number;
}

/** Grayscale crop of the bottom-right area of one sampled frame. */
export interface LumaCrop {
  luma: Float32Array;
  width: number;
  height: number;
  /** Position of the crop's top-left corner inside the full frame. */
  originX: number;
  originY: number;
}

export interface RemovalSettings {
  box: WatermarkBox;
  /** Assumed watermark opacity multiplier (0.2-1.2). */
  gain: number;
  /** 0-1 mix between original and reconstructed pixels. */
  strength: number;
}

export type QualityMode = "max" | "balanced" | "small";
