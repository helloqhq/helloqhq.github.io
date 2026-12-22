// Pure-frontend Image Rounded Corners, Circle & Squircle Avatar geometry and Canvas renderer.

export const SHAPE_MODES = [
  { id: "rounded", zh: "自由圆角矩形", en: "Rounded Rectangle" },
  { id: "circle", zh: "正圆头像", en: "Perfect Circle" },
  { id: "squircle", zh: "超椭圆 (iOS App 图标)", en: "Squircle (iOS App Icon)" },
  { id: "capsule", zh: "胶囊 / 椭圆", en: "Capsule / Pill" },
];

// Follows CSS Backgrounds & Borders Level 3 corner overlap clamping algorithm
export function clampCornerRadii(width, height, radii) {
  const w = Math.max(1, Number(width) || 1);
  const h = Math.max(1, Number(height) || 1);
  let tl = Math.max(0, Number(radii?.tl) || 0);
  let tr = Math.max(0, Number(radii?.tr) || 0);
  let br = Math.max(0, Number(radii?.br) || 0);
  let bl = Math.max(0, Number(radii?.bl) || 0);

  const factors = [];
  if (tl + tr > 0) factors.push(w / (tl + tr));
  if (bl + br > 0) factors.push(w / (bl + br));
  if (tl + bl > 0) factors.push(h / (tl + bl));
  if (tr + br > 0) factors.push(h / (tr + br));

  const f = Math.min(1, ...factors);
  return {
    tl: Number((tl * f).toFixed(2)),
    tr: Number((tr * f).toFixed(2)),
    br: Number((br * f).toFixed(2)),
    bl: Number((bl * f).toFixed(2)),
  };
}

export function computeCropRect(srcWidth, srcHeight, forceSquare = false) {
  const sw = Math.max(1, Number(srcWidth) || 1);
  const sh = Math.max(1, Number(srcHeight) || 1);
  if (!forceSquare) {
    return { sx: 0, sy: 0, sw, sh, outW: sw, outH: sh };
  }
  const side = Math.min(sw, sh);
  return {
    sx: Math.floor((sw - side) / 2),
    sy: Math.floor((sh - side) / 2),
    sw: side,
    sh: side,
    outW: side,
    outH: side,
  };
}

export function generateSquirclePoints(width, height, n = 4.2, steps = 128) {
  const a = width / 2;
  const b = height / 2;
  const cx = a;
  const cy = b;
  const points = [];
  for (let i = 0; i < steps; i += 1) {
    const t = (i / steps) * Math.PI * 2;
    const cosT = Math.cos(t);
    const sinT = Math.sin(t);
    const x = cx + Math.sign(cosT) * Math.pow(Math.abs(cosT), 2 / n) * a;
    const y = cy + Math.sign(sinT) * Math.pow(Math.abs(sinT), 2 / n) * b;
    points.push([x, y]);
  }
  return points;
}

export function traceShapePath(ctx, width, height, { shape = "rounded", radii, borderInset = 0 } = {}) {
  const inset = Math.max(0, borderInset);
  const x = inset;
  const y = inset;
  const w = Math.max(1, width - inset * 2);
  const h = Math.max(1, height - inset * 2);

  ctx.beginPath();
  if (shape === "circle") {
    const r = Math.min(w, h) / 2;
    ctx.arc(x + w / 2, y + h / 2, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }

  if (shape === "squircle") {
    const pts = generateSquirclePoints(w, h, 4.2, 160);
    ctx.moveTo(x + pts[0][0], y + pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(x + pts[i][0], y + pts[i][1]);
    }
    ctx.closePath();
    return;
  }

  const effectiveRadii =
    shape === "capsule"
      ? { tl: Math.min(w, h) / 2, tr: Math.min(w, h) / 2, br: Math.min(w, h) / 2, bl: Math.min(w, h) / 2 }
      : clampCornerRadii(w, h, radii);

  const { tl, tr, br, bl } = effectiveRadii;
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr > 0) ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  if (br > 0) ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  if (bl > 0) ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  if (tl > 0) ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

export function renderRoundedImage(canvas, image, options = {}) {
  const forceSquare = options.shape === "circle" || options.shape === "squircle" || Boolean(options.forceSquare);
  const crop = computeCropRect(image.naturalWidth || image.width, image.naturalHeight || image.height, forceSquare);

  const maxSide = Number(options.outputMaxSide || 0);
  let outW = crop.outW;
  let outH = crop.outH;
  if (maxSide > 0 && Math.max(outW, outH) > maxSide) {
    const scale = maxSide / Math.max(outW, outH);
    outW = Math.max(1, Math.round(outW * scale));
    outH = Math.max(1, Math.round(outH * scale));
  }

  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, outW, outH);

  // Scale radii proportionally when output is scaled
  const scaleRatio = outW / crop.outW;
  const scaledRadii = {
    tl: (Number(options.radii?.tl) || 0) * scaleRatio,
    tr: (Number(options.radii?.tr) || 0) * scaleRatio,
    br: (Number(options.radii?.br) || 0) * scaleRatio,
    bl: (Number(options.radii?.bl) || 0) * scaleRatio,
  };

  // Optional opaque background (useful for JPEG export)
  if (options.bgColor && options.bgColor !== "transparent") {
    ctx.fillStyle = options.bgColor;
    ctx.fillRect(0, 0, outW, outH);
  }

  ctx.save();
  traceShapePath(ctx, outW, outH, { shape: options.shape, radii: scaledRadii, borderInset: 0 });
  ctx.clip();
  ctx.drawImage(image, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, outW, outH);
  ctx.restore();

  const borderWidth = Math.max(0, Number(options.borderWidth) || 0) * scaleRatio;
  if (borderWidth > 0) {
    ctx.save();
    traceShapePath(ctx, outW, outH, {
      shape: options.shape,
      radii: scaledRadii,
      borderInset: borderWidth / 2,
    });
    ctx.lineWidth = borderWidth;
    ctx.strokeStyle = options.borderColor || "#ffffff";
    ctx.stroke();
    ctx.restore();
  }

  return { width: outW, height: outH };
}
