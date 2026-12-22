// Pure-frontend Handwritten Signature Extractor (Remove Paper Background -> Transparent PNG).
// Pure RGBA pixel-buffer processing so algorithms are 100% unit-testable in Node.

export const INK_COLOR_PRESETS = [
  { id: "original", zh: "保留原笔迹颜色", en: "Keep Original Ink", hex: null },
  { id: "black", zh: "纯黑签字笔 (#111827)", en: "Pure Black (#111827)", hex: "#111827" },
  { id: "navy", zh: "商务蓝黑 (#1E3A8A)", en: "Business Navy (#1E3A8A)", hex: "#1E3A8A" },
  { id: "blue", zh: "签字蓝 (#1D4ED8)", en: "Ballpoint Blue (#1D4ED8)", hex: "#1D4ED8" },
  { id: "red", zh: "朱红印章色 (#B91C1C)", en: "Seal Red (#B91C1C)", hex: "#B91C1C" },
];

export function parseHexRgb(hex) {
  const m = String(hex ?? "").trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Estimate background paper brightness from the image border pixels (median luminance)
export function estimatePaperThreshold(rgba, width, height) {
  const samples = [];
  const stepX = Math.max(1, Math.floor(width / 40));
  const stepY = Math.max(1, Math.floor(height / 40));

  const pushAt = (x, y) => {
    const idx = (y * width + x) * 4;
    const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    samples.push(lum);
  };

  for (let x = 0; x < width; x += stepX) {
    pushAt(x, 0);
    pushAt(x, height - 1);
  }
  for (let y = 0; y < height; y += stepY) {
    pushAt(0, y);
    pushAt(width - 1, y);
  }
  if (samples.length === 0) return 190;
  samples.sort((a, b) => a - b);
  const medianPaper = samples[Math.floor(samples.length * 0.5)];
  return Math.max(80, Math.min(240, Math.round(medianPaper - 32)));
}

export function extractSignaturePixels(
  srcRgba,
  width,
  height,
  {
    threshold = 185,
    feather = 28,
    strength = 1.2,
    inkHex = "#111827",
    keepOriginalColor = false,
  } = {},
) {
  const out = new Uint8ClampedArray(srcRgba.length);
  const t = Math.max(10, Math.min(250, Number(threshold) || 185));
  const f = Math.max(0, Math.min(100, Number(feather) || 0));
  const boost = Math.max(0.5, Math.min(3, Number(strength) || 1.2));
  const targetRgb = !keepOriginalColor ? parseHexRgb(inkHex) || [17, 24, 39] : null;

  const low = Math.max(0, t - f);
  const high = Math.min(255, t + f);
  const span = Math.max(1, high - low);

  let inkPixelCount = 0;

  for (let i = 0; i < srcRgba.length; i += 4) {
    const r = srcRgba[i];
    const g = srcRgba[i + 1];
    const b = srcRgba[i + 2];
    const a = srcRgba[i + 3];

    if (a === 0) {
      out[i + 3] = 0;
      continue;
    }

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let alphaRatio = 0;
    if (lum <= low) {
      alphaRatio = 1;
    } else if (lum < high) {
      alphaRatio = (high - lum) / span;
    } else {
      alphaRatio = 0;
    }

    if (alphaRatio > 0) {
      alphaRatio = Math.min(1, Math.pow(alphaRatio, 1 / boost));
    }

    const finalAlpha = Math.round(alphaRatio * a);
    if (finalAlpha > 12) inkPixelCount += 1;

    if (targetRgb) {
      out[i] = targetRgb[0];
      out[i + 1] = targetRgb[1];
      out[i + 2] = targetRgb[2];
    } else {
      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
    }
    out[i + 3] = finalAlpha;
  }

  return {
    rgba: out,
    width,
    height,
    inkPixelCount,
    inkCoveragePercent: Number(((inkPixelCount / Math.max(1, width * height)) * 100).toFixed(2)),
  };
}

export function findSignatureBounds(rgba, width, height, padding = 16, alphaCutoff = 16) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = rgba[(y * width + x) * 4 + 3];
      if (alpha >= alphaCutoff) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { x: 0, y: 0, width, height, empty: true };
  }

  const pad = Math.max(0, Math.floor(Number(padding) || 0));
  const x = Math.max(0, minX - pad);
  const y = Math.max(0, minY - pad);
  const right = Math.min(width - 1, maxX + pad);
  const bottom = Math.min(height - 1, maxY + pad);

  return {
    x,
    y,
    width: right - x + 1,
    height: bottom - y + 1,
    empty: false,
  };
}
