export interface ColorSignature {
  r: number;
  g: number;
  b: number;
}

export interface SearchBounds {
  cx: number;
  cy: number;
  radius: number;
}

export interface TrackMatchResult {
  x: number;
  y: number;
  confidence: number; // 0..1
  matchedPixels: number;
}

/**
 * Samples the mean RGB signature inside a small circular patch around (cx, cy).
 */
export function sampleColorSignature(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  cx: number,
  cy: number,
  patchRadius = 5
): ColorSignature {
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  const minX = Math.max(0, Math.floor(cx - patchRadius));
  const maxX = Math.min(width - 1, Math.ceil(cx + patchRadius));
  const minY = Math.max(0, Math.floor(cy - patchRadius));
  const maxY = Math.min(height - 1, Math.ceil(cy + patchRadius));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= patchRadius * patchRadius) {
        const idx = (y * width + x) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count++;
      }
    }
  }

  if (count === 0) return { r: 255, g: 255, b: 255 };
  return {
    r: rSum / count,
    g: gSum / count,
    b: bSum / count,
  };
}

/**
 * Pure color-similarity weighted centroid tracker inside a local search window.
 * Works deterministically on raw RGBA pixel buffers (Canvas 2D ImageData) for video auto-tracking.
 */
export function findObjectCentroidInPatch(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  target: ColorSignature,
  bounds: SearchBounds,
  colorThreshold = 68
): TrackMatchResult {
  const minX = Math.max(0, Math.floor(bounds.cx - bounds.radius));
  const maxX = Math.min(width - 1, Math.ceil(bounds.cx + bounds.radius));
  const minY = Math.max(0, Math.floor(bounds.cy - bounds.radius));
  const maxY = Math.min(height - 1, Math.ceil(bounds.cy + bounds.radius));

  let weightSum = 0;
  let xSum = 0;
  let ySum = 0;
  let matchedPixels = 0;
  const threshSq = colorThreshold * colorThreshold;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dxWin = x - bounds.cx;
      const dyWin = y - bounds.cy;
      if (dxWin * dxWin + dyWin * dyWin > bounds.radius * bounds.radius) continue;

      const idx = (y * width + x) * 4;
      const dr = data[idx] - target.r;
      const dg = data[idx + 1] - target.g;
      const db = data[idx + 2] - target.b;
      const distSq = dr * dr + dg * dg + db * db;

      if (distSq <= threshSq) {
        const sim = 1 - Math.sqrt(distSq) / colorThreshold;
        const w = sim * sim;
        weightSum += w;
        xSum += x * w;
        ySum += y * w;
        matchedPixels++;
      }
    }
  }

  if (matchedPixels < 4 || weightSum < 1e-6) {
    return { x: bounds.cx, y: bounds.cy, confidence: 0, matchedPixels: 0 };
  }

  const confidence = Math.min(1, matchedPixels / 45);
  return {
    x: xSum / weightSum,
    y: ySum / weightSum,
    confidence,
    matchedPixels,
  };
}
