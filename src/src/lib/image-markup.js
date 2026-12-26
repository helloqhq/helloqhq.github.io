// Core vector-annotation engine, geometry hit-testing, rotation mapping,
// high-DPI canvas rendering, and demo worksheet generator for Image Handwrite & Markup.

export const MARKUP_TOOLS = [
  { id: "pen", shortcut: "P", zh: "手写红笔", en: "Pen" },
  { id: "highlighter", shortcut: "M", zh: "荧光笔", en: "Highlighter" },
  { id: "stamp", shortcut: "S", zh: "批改印章", en: "Stamp" },
  { id: "arrow", shortcut: "A", zh: "箭头", en: "Arrow" },
  { id: "line", shortcut: "L", zh: "直线", en: "Line" },
  { id: "rect", shortcut: "R", zh: "方框", en: "Rect" },
  { id: "ellipse", shortcut: "O", zh: "圈画", en: "Circle" },
  { id: "text", shortcut: "T", zh: "文字批注", en: "Text" },
  { id: "eraser", shortcut: "E", zh: "橡皮擦", en: "Eraser" },
  { id: "select", shortcut: "V", zh: "选择移动", en: "Select" },
  { id: "pan", shortcut: "Space", zh: "抓手平移", en: "Pan" },
];

export const COLOR_PRESETS = [
  { hex: "#ef4444", zh: "批改红", en: "Grading Red" },
  { hex: "#2563eb", zh: "钢笔蓝", en: "Ink Blue" },
  { hex: "#16a34a", zh: "正确绿", en: "Correct Green" },
  { hex: "#f59e0b", zh: "醒目橙", en: "Highlight Amber" },
  { hex: "#9333ea", zh: "批注紫", en: "Note Purple" },
  { hex: "#111827", zh: "炭黑", en: "Charcoal" },
  { hex: "#ffffff", zh: "遮盖白", en: "Cover White" },
];

export const HIGHLIGHTER_PRESETS = [
  { hex: "#fde047", zh: "荧光黄", en: "Yellow" },
  { hex: "#86efac", zh: "荧光绿", en: "Green" },
  { hex: "#fca5a5", zh: "荧光粉", en: "Pink" },
  { hex: "#93c5fd", zh: "荧光蓝", en: "Blue" },
  { hex: "#fdba74", zh: "荧光橙", en: "Orange" },
];

export const STAMP_PRESETS = [
  { id: "check", symbol: "✓", zh: "对勾", en: "Check", defaultColor: "#ef4444" },
  { id: "cross", symbol: "✗", zh: "错叉", en: "Cross", defaultColor: "#ef4444" },
  { id: "half-check", symbol: "✓/", zh: "半对", en: "Half", defaultColor: "#ef4444" },
  { id: "star", symbol: "★", zh: "星星", en: "Star", defaultColor: "#f59e0b" },
  { id: "question", symbol: "?", zh: "疑问", en: "Question", defaultColor: "#ef4444" },
  { id: "score", symbol: "100", zh: "分数/评语章", en: "Score Stamp", defaultColor: "#ef4444" },
];

export const QUICK_SCORE_LABELS = {
  zh: ["100", "95", "优", "良", "阅", "A+", "订正", "+5", "-2"],
  en: ["100", "A+", "A", "B+", "Good", "Great", "Fix", "+5", "-2"],
};

export const MAX_IMAGE_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_EXPORT_DIMENSION = 4096;

let uidCounter = 1;
export function createAnnotationId(prefix = "ann") {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter.toString(36)}`;
}

export function normalizeRotation(deg = 0) {
  const normalized = ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
  return normalized;
}

export function getRotatedDimensions(naturalWidth, naturalHeight, rotation = 0) {
  const rot = normalizeRotation(rotation);
  if (rot === 90 || rot === 270) {
    return { width: naturalHeight, height: naturalWidth };
  }
  return { width: naturalWidth, height: naturalHeight };
}

/**
 * Compute adaptive visual scale factor relative to a 1200px reference canvas
 * so strokes, stamps and labels look balanced on both small screenshots and 4K photos.
 */
export function computeImageScale(width, height) {
  const maxSide = Math.max(width || 0, height || 0);
  if (!maxSide) return 1;
  return Math.max(0.65, Math.min(4.2, maxSide / 1200));
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Rotate a single point by +90 or -90 (270) degrees when rotating the image canvas.
 */
export function rotatePoint(point, oldWidth, oldHeight, deltaDeg) {
  const delta = normalizeRotation(deltaDeg);
  if (delta === 90) {
    return { ...point, x: oldHeight - point.y, y: point.x };
  }
  if (delta === 270) {
    return { ...point, x: point.y, y: oldWidth - point.x };
  }
  if (delta === 180) {
    return { ...point, x: oldWidth - point.x, y: oldHeight - point.y };
  }
  return { ...point };
}

/**
 * Rotate all annotations in sync when the user rotates the base image 90 degrees.
 */
export function rotateAnnotations(annotations, oldWidth, oldHeight, deltaDeg) {
  const delta = normalizeRotation(deltaDeg);
  if (delta === 0) return annotations;
  return annotations.map((ann) => {
    if (ann.type === "pen" || ann.type === "highlighter") {
      return {
        ...ann,
        points: ann.points.map((pt) => rotatePoint(pt, oldWidth, oldHeight, delta)),
      };
    }
    if (
      ann.type === "line" ||
      ann.type === "arrow" ||
      ann.type === "rect" ||
      ann.type === "ellipse"
    ) {
      const p1 = rotatePoint({ x: ann.x1, y: ann.y1 }, oldWidth, oldHeight, delta);
      const p2 = rotatePoint({ x: ann.x2, y: ann.y2 }, oldWidth, oldHeight, delta);
      return { ...ann, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
    }
    if (ann.type === "stamp" || ann.type === "text") {
      const p = rotatePoint({ x: ann.x, y: ann.y }, oldWidth, oldHeight, delta);
      return { ...ann, x: p.x, y: p.y };
    }
    return ann;
  });
}

/**
 * Translate any annotation by (dx, dy) in logical image coordinates.
 */
export function translateAnnotation(ann, dx, dy) {
  if (!dx && !dy) return ann;
  if (ann.type === "pen" || ann.type === "highlighter") {
    return {
      ...ann,
      points: ann.points.map((pt) => ({ ...pt, x: pt.x + dx, y: pt.y + dy })),
    };
  }
  if (
    ann.type === "line" ||
    ann.type === "arrow" ||
    ann.type === "rect" ||
    ann.type === "ellipse"
  ) {
    return {
      ...ann,
      x1: ann.x1 + dx,
      y1: ann.y1 + dy,
      x2: ann.x2 + dx,
      y2: ann.y2 + dy,
    };
  }
  if (ann.type === "stamp" || ann.type === "text") {
    return {
      ...ann,
      x: ann.x + dx,
      y: ann.y + dy,
    };
  }
  return ann;
}

/**
 * Distance from point (px, py) to line segment (x1, y1)-(x2, y2).
 */
export function distanceToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    return Math.hypot(px - x1, py - y1);
  }
  const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

/**
 * Estimate text block dimensions cleanly without requiring a live DOM canvas
 * (can also take an optional canvas 2D context for exact glyph measurement).
 */
export function estimateTextMetrics(text, fontSize, ctx = null) {
  const lines = String(text || "").split("\n");
  const lineHeight = fontSize * 1.32;
  let maxWidth = fontSize;
  if (ctx) {
    ctx.save();
    ctx.font = `600 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
    for (const line of lines) {
      maxWidth = Math.max(maxWidth, ctx.measureText(line || " ").width);
    }
    ctx.restore();
  } else {
    for (const line of lines) {
      let w = 0;
      for (const ch of line) {
        w += ch.charCodeAt(0) > 255 ? fontSize * 1.02 : fontSize * 0.6;
      }
      maxWidth = Math.max(maxWidth, w);
    }
  }
  const padX = fontSize * 0.36;
  const padY = fontSize * 0.24;
  return {
    lines,
    lineHeight,
    contentWidth: maxWidth,
    contentHeight: lines.length * lineHeight,
    width: maxWidth + padX * 2,
    height: lines.length * lineHeight + padY * 2,
    padX,
    padY,
  };
}

/**
 * Compute axis-aligned bounding box { x, y, width, height } for an annotation.
 */
export function getAnnotationBounds(ann, ctx = null) {
  if (ann.type === "pen" || ann.type === "highlighter") {
    if (!ann.points || ann.points.length === 0) {
      return { x: 0, y: 0, width: 0, height: 0 };
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of ann.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
    const pad = (ann.width || 4) * 0.65;
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(1, maxX - minX + pad * 2),
      height: Math.max(1, maxY - minY + pad * 2),
    };
  }

  if (
    ann.type === "line" ||
    ann.type === "arrow" ||
    ann.type === "rect" ||
    ann.type === "ellipse"
  ) {
    const minX = Math.min(ann.x1, ann.x2);
    const minY = Math.min(ann.y1, ann.y2);
    const maxX = Math.max(ann.x1, ann.x2);
    const maxY = Math.max(ann.y1, ann.y2);
    const pad = (ann.width || 4) * (ann.type === "arrow" ? 1.8 : 0.7);
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(1, maxX - minX + pad * 2),
      height: Math.max(1, maxY - minY + pad * 2),
    };
  }

  if (ann.type === "stamp") {
    const size = ann.size || 64;
    if (ann.stampKind === "score") {
      const label = String(ann.label || "100");
      const textWidth = Math.max(size * 1.15, label.length * size * 0.56 + size * 0.55);
      const boxH = size * 0.92;
      return {
        x: ann.x - textWidth / 2,
        y: ann.y - boxH / 2,
        width: textWidth,
        height: boxH,
      };
    }
    const half = size * 0.58;
    return {
      x: ann.x - half,
      y: ann.y - half,
      width: half * 2,
      height: half * 2,
    };
  }

  if (ann.type === "text") {
    const m = estimateTextMetrics(ann.text, ann.fontSize || 28, ctx);
    return {
      x: ann.x - m.padX,
      y: ann.y - m.padY,
      width: m.width,
      height: m.height,
    };
  }

  return { x: 0, y: 0, width: 0, height: 0 };
}

/**
 * Determine whether point (px, py) hits an annotation within tolerance.
 */
export function hitTestAnnotation(ann, px, py, tolerance = 12, ctx = null) {
  const bounds = getAnnotationBounds(ann, ctx);
  if (
    px < bounds.x - tolerance ||
    px > bounds.x + bounds.width + tolerance ||
    py < bounds.y - tolerance ||
    py > bounds.y + bounds.height + tolerance
  ) {
    return false;
  }

  if (ann.type === "pen" || ann.type === "highlighter") {
    const pts = ann.points || [];
    if (pts.length === 0) return false;
    const hitDist = Math.max(tolerance, (ann.width || 4) * 0.65);
    if (pts.length === 1) {
      return Math.hypot(px - pts[0].x, py - pts[0].y) <= hitDist;
    }
    for (let i = 1; i < pts.length; i += 1) {
      if (distanceToSegment(px, py, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) <= hitDist) {
        return true;
      }
    }
    return false;
  }

  if (ann.type === "line" || ann.type === "arrow") {
    const hitDist = Math.max(tolerance, (ann.width || 4) * 1.1);
    return distanceToSegment(px, py, ann.x1, ann.y1, ann.x2, ann.y2) <= hitDist;
  }

  if (ann.type === "rect") {
    const minX = Math.min(ann.x1, ann.x2);
    const maxX = Math.max(ann.x1, ann.x2);
    const minY = Math.min(ann.y1, ann.y2);
    const maxY = Math.max(ann.y1, ann.y2);
    const hitDist = Math.max(tolerance, (ann.width || 4) * 0.9);
    const nearLeft = Math.abs(px - minX) <= hitDist && py >= minY - hitDist && py <= maxY + hitDist;
    const nearRight = Math.abs(px - maxX) <= hitDist && py >= minY - hitDist && py <= maxY + hitDist;
    const nearTop = Math.abs(py - minY) <= hitDist && px >= minX - hitDist && px <= maxX + hitDist;
    const nearBottom = Math.abs(py - maxY) <= hitDist && px >= minX - hitDist && px <= maxX + hitDist;
    return nearLeft || nearRight || nearTop || nearBottom;
  }

  if (ann.type === "ellipse") {
    const cx = (ann.x1 + ann.x2) / 2;
    const cy = (ann.y1 + ann.y2) / 2;
    const rx = Math.max(1, Math.abs(ann.x2 - ann.x1) / 2);
    const ry = Math.max(1, Math.abs(ann.y2 - ann.y1) / 2);
    const hitDist = Math.max(tolerance, (ann.width || 4) * 0.9);
    const nx = (px - cx) / rx;
    const ny = (py - cy) / ry;
    const r = Math.hypot(nx, ny);
    const approxDist = Math.abs(r - 1) * Math.min(rx, ry);
    return approxDist <= hitDist * 1.25;
  }

  if (ann.type === "stamp" || ann.type === "text") {
    return true;
  }

  return false;
}

/**
 * Find the topmost annotation under (px, py) (iterating from newest to oldest).
 */
export function findTopHitAnnotation(annotations, px, py, tolerance = 12, ctx = null) {
  for (let i = annotations.length - 1; i >= 0; i -= 1) {
    if (hitTestAnnotation(annotations[i], px, py, tolerance, ctx)) {
      return annotations[i];
    }
  }
  return null;
}

/**
 * Filter nearby points while drawing to keep strokes smooth and lightweight.
 */
export function shouldAppendStrokePoint(points, nextPoint, minDist = 1.6) {
  if (!points.length) return true;
  const last = points[points.length - 1];
  return Math.hypot(nextPoint.x - last.x, nextPoint.y - last.y) >= minDist;
}

/**
 * Count grading stamps so teachers/parents can see ✓ / ✗ / ✓/ tallies at a glance.
 */
export function countGradingStamps(annotations) {
  const counts = {
    total: annotations.length,
    check: 0,
    cross: 0,
    halfCheck: 0,
    star: 0,
  };
  for (const ann of annotations) {
    if (ann.type !== "stamp") continue;
    if (ann.stampKind === "check") counts.check += 1;
    else if (ann.stampKind === "cross") counts.cross += 1;
    else if (ann.stampKind === "half-check") counts.halfCheck += 1;
    else if (ann.stampKind === "star") counts.star += 1;
  }
  return counts;
}

/**
 * Draw a smooth freehand stroke with optional pressure-based width modulation.
 */
function drawSmoothStroke(ctx, ann) {
  const pts = ann.points || [];
  if (pts.length === 0) return;

  ctx.save();
  ctx.globalAlpha = ann.opacity ?? 1;
  ctx.strokeStyle = ann.color;
  ctx.fillStyle = ann.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (ann.type === "highlighter") {
    ctx.globalCompositeOperation = "multiply";
  }

  if (pts.length === 1) {
    const r = Math.max(1, (ann.width || 4) / 2);
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const usePressure =
    ann.type === "pen" &&
    ann.pressureSensitive &&
    (ann.opacity ?? 1) >= 0.99 &&
    pts.some((p) => typeof p.p === "number" && Math.abs(p.p - 0.5) > 0.04);

  if (!usePressure) {
    ctx.lineWidth = ann.width || 4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      for (let i = 1; i < pts.length - 1; i += 1) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Smooth variable-width stroke for Apple Pencil / stylus / velocity pen
  const baseWidth = ann.width || 4;
  let prevMidX = pts[0].x;
  let prevMidY = pts[0].y;
  for (let i = 1; i < pts.length; i += 1) {
    const curr = pts[i];
    const next = pts[i + 1] || curr;
    const midX = i === pts.length - 1 ? curr.x : (curr.x + next.x) / 2;
    const midY = i === pts.length - 1 ? curr.y : (curr.y + next.y) / 2;
    const pressure = clamp(curr.p ?? 0.5, 0.12, 1);
    ctx.lineWidth = Math.max(1, baseWidth * (0.48 + pressure * 0.96));
    ctx.beginPath();
    ctx.moveTo(prevMidX, prevMidY);
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
    ctx.stroke();
    prevMidX = midX;
    prevMidY = midY;
  }
  ctx.restore();
}

function drawStarPath(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStamp(ctx, ann) {
  const size = ann.size || 64;
  const cx = ann.x;
  const cy = ann.y;
  const strokeW = Math.max(2.6, size * 0.115);

  ctx.save();
  ctx.globalAlpha = ann.opacity ?? 1;
  ctx.strokeStyle = ann.color;
  ctx.fillStyle = ann.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = strokeW;

  if (ann.stampKind === "check") {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.42, cy + size * 0.02);
    ctx.quadraticCurveTo(cx - size * 0.22, cy + size * 0.24, cx - size * 0.1, cy + size * 0.36);
    ctx.quadraticCurveTo(cx + size * 0.14, cy - size * 0.06, cx + size * 0.52, cy - size * 0.38);
    ctx.stroke();
  } else if (ann.stampKind === "cross") {
    const d = size * 0.36;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  } else if (ann.stampKind === "half-check") {
    // Classic grading half-correct mark: check with a slash through its tail
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.44, cy + size * 0.04);
    ctx.quadraticCurveTo(cx - size * 0.24, cy + size * 0.25, cx - size * 0.12, cy + size * 0.36);
    ctx.quadraticCurveTo(cx + size * 0.12, cy - size * 0.06, cx + size * 0.48, cy - size * 0.36);
    ctx.stroke();

    ctx.lineWidth = Math.max(2.2, strokeW * 0.88);
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.02, cy - size * 0.16);
    ctx.lineTo(cx + size * 0.34, cy + size * 0.18);
    ctx.stroke();
  } else if (ann.stampKind === "star") {
    drawStarPath(ctx, cx, cy, size * 0.46, size * 0.2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, size * 0.045);
    ctx.stroke();
  } else if (ann.stampKind === "question") {
    ctx.font = `800 ${Math.round(size * 0.92)}px "SF Pro Display", "PingFang SC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", cx, cy + size * 0.04);
  } else if (ann.stampKind === "score") {
    const label = String(ann.label || "100");
    const fontSize = Math.round(size * 0.54);
    ctx.font = `800 ${fontSize}px "SF Pro Display", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const measured = ctx.measureText(label).width;
    const boxW = Math.max(size * 1.05, measured + size * 0.48);
    const boxH = size * 0.82;
    const rx = cx - boxW / 2;
    const ry = cy - boxH / 2;
    const radius = Math.min(14, boxH * 0.24);

    // Subtle light wash so score stays legible over dense ink
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.82)";
    ctx.beginPath();
    ctx.roundRect(rx, ry, boxW, boxH, radius);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = Math.max(2.2, size * 0.055);
    ctx.beginPath();
    ctx.roundRect(rx, ry, boxW, boxH, radius);
    ctx.stroke();

    ctx.fillText(label, cx, cy - size * 0.02);

    // Classic teacher double-underline accent under score
    const lineY = ry + boxH - size * 0.12;
    ctx.lineWidth = Math.max(1.6, size * 0.036);
    ctx.beginPath();
    ctx.moveTo(cx - measured * 0.46, lineY);
    ctx.lineTo(cx + measured * 0.46, lineY);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTextAnnotation(ctx, ann) {
  const fontSize = ann.fontSize || 28;
  const metrics = estimateTextMetrics(ann.text, fontSize, ctx);
  ctx.save();
  ctx.globalAlpha = ann.opacity ?? 1;
  ctx.font = `600 ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`;
  ctx.textBaseline = "top";
  ctx.textAlign = "left";

  if (ann.withBg) {
    const rx = ann.x - metrics.padX;
    const ry = ann.y - metrics.padY;
    const radius = Math.max(4, fontSize * 0.22);
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.beginPath();
    ctx.roundRect(rx, ry, metrics.width, metrics.height, radius);
    ctx.fill();
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = Math.max(1.2, fontSize * 0.055);
    ctx.globalAlpha = (ann.opacity ?? 1) * 0.45;
    ctx.stroke();
    ctx.globalAlpha = ann.opacity ?? 1;
  }

  ctx.fillStyle = ann.color;
  metrics.lines.forEach((line, idx) => {
    ctx.fillText(line, ann.x, ann.y + idx * metrics.lineHeight);
  });

  ctx.restore();
}

/**
 * Draw a single annotation onto a 2D canvas context in logical image coordinates.
 */
export function drawAnnotation(ctx, ann) {
  if (!ann) return;
  if (ann.type === "pen" || ann.type === "highlighter") {
    drawSmoothStroke(ctx, ann);
    return;
  }
  if (ann.type === "stamp") {
    drawStamp(ctx, ann);
    return;
  }
  if (ann.type === "text") {
    drawTextAnnotation(ctx, ann);
    return;
  }

  ctx.save();
  ctx.globalAlpha = ann.opacity ?? 1;
  ctx.strokeStyle = ann.color;
  ctx.fillStyle = ann.color;
  ctx.lineWidth = ann.width || 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (ann.type === "line") {
    ctx.beginPath();
    ctx.moveTo(ann.x1, ann.y1);
    ctx.lineTo(ann.x2, ann.y2);
    ctx.stroke();
  } else if (ann.type === "arrow") {
    const dx = ann.x2 - ann.x1;
    const dy = ann.y2 - ann.y1;
    const len = Math.hypot(dx, dy);
    const headLen = Math.min(len * 0.45, Math.max(14, (ann.width || 4) * 3.8));
    const angle = Math.atan2(dy, dx);
    const shaftEndX = len > headLen ? ann.x2 - Math.cos(angle) * headLen * 0.72 : ann.x1;
    const shaftEndY = len > headLen ? ann.y2 - Math.sin(angle) * headLen * 0.72 : ann.y1;

    ctx.beginPath();
    ctx.moveTo(ann.x1, ann.y1);
    ctx.lineTo(shaftEndX, shaftEndY);
    ctx.stroke();

    if (len >= 3) {
      ctx.beginPath();
      ctx.moveTo(ann.x2, ann.y2);
      ctx.lineTo(
        ann.x2 - headLen * Math.cos(angle - Math.PI / 6),
        ann.y2 - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        ann.x2 - headLen * Math.cos(angle + Math.PI / 6),
        ann.y2 - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fill();
    }
  } else if (ann.type === "rect") {
    const x = Math.min(ann.x1, ann.x2);
    const y = Math.min(ann.y1, ann.y2);
    const w = Math.abs(ann.x2 - ann.x1);
    const h = Math.abs(ann.y2 - ann.y1);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(10, Math.min(w, h) * 0.08));
    ctx.stroke();
  } else if (ann.type === "ellipse") {
    const cx = (ann.x1 + ann.x2) / 2;
    const cy = (ann.y1 + ann.y2) / 2;
    const rx = Math.abs(ann.x2 - ann.x1) / 2;
    const ry = Math.abs(ann.y2 - ann.y1) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draw the base image with rotation applied onto a canvas whose size matches
 * getRotatedDimensions(image.width, image.height, rotation).
 */
export function drawBaseImageRotated(ctx, image, naturalWidth, naturalHeight, rotation = 0) {
  const rot = normalizeRotation(rotation);
  const { width, height } = getRotatedDimensions(naturalWidth, naturalHeight, rot);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.drawImage(image, -naturalWidth / 2, -naturalHeight / 2, naturalWidth, naturalHeight);
  ctx.restore();
}

/**
 * Render the complete composite image (base photo + annotations) onto a target canvas
 * at full resolution (optionally capped by maxDimension for memory safety).
 */
export function renderCompositeToCanvas(
  canvas,
  { image, naturalWidth, naturalHeight, rotation = 0, annotations = [], backgroundFill = null },
  maxDimension = MAX_EXPORT_DIMENSION,
) {
  const { width: logicalW, height: logicalH } = getRotatedDimensions(
    naturalWidth,
    naturalHeight,
    rotation,
  );
  const maxSide = Math.max(logicalW, logicalH);
  const ratio = maxDimension && maxSide > maxDimension ? maxDimension / maxSide : 1;
  const targetW = Math.max(1, Math.round(logicalW * ratio));
  const targetH = Math.max(1, Math.round(logicalH * ratio));

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, targetW, targetH);

  if (backgroundFill) {
    ctx.fillStyle = backgroundFill;
    ctx.fillRect(0, 0, targetW, targetH);
  }

  ctx.save();
  if (ratio !== 1) {
    ctx.scale(ratio, ratio);
  }
  drawBaseImageRotated(ctx, image, naturalWidth, naturalHeight, rotation);
  for (const ann of annotations) {
    drawAnnotation(ctx, ann);
  }
  ctx.restore();

  return { width: targetW, height: targetH, scale: ratio };
}

/**
 * Generate a realistic sample worksheet image (zh or en) so users can try
 * red-pen grading immediately without searching for a local file.
 */
export function createDemoWorksheetDataUrl(language = "zh") {
  const canvas = document.createElement("canvas");
  const w = 1120;
  const h = 1440;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  // Warm notebook paper backdrop
  ctx.fillStyle = "#fdfcf8";
  ctx.fillRect(0, 0, w, h);

  // Subtle top header band
  ctx.fillStyle = "#f4f1e8";
  ctx.fillRect(0, 0, w, 136);
  ctx.strokeStyle = "#ded8c8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(56, 136);
  ctx.lineTo(w - 56, 136);
  ctx.stroke();

  // Faint horizontal paper rules
  ctx.strokeStyle = "rgba(180, 198, 220, 0.35)";
  ctx.lineWidth = 1.5;
  for (let y = 210; y < h - 70; y += 56) {
    ctx.beginPath();
    ctx.moveTo(56, y);
    ctx.lineTo(w - 56, y);
    ctx.stroke();
  }

  // Left margin line
  ctx.strokeStyle = "rgba(239, 130, 130, 0.32)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(118, 136);
  ctx.lineTo(118, h - 56);
  ctx.stroke();

  ctx.fillStyle = "#1f2937";
  ctx.textBaseline = "top";
  if (language === "en") {
    ctx.font = '700 36px "SF Pro Display", "Segoe UI", sans-serif';
    ctx.fillText("Weekly Math & Grammar Quiz (Demo)", 64, 34);
    ctx.font = '500 22px "SF Pro Text", "Segoe UI", sans-serif';
    ctx.fillStyle = "#4b5563";
    ctx.fillText("Name: Alex Chen      Date: Oct 24      Score: ________", 64, 88);

    const items = [
      {
        title: "Part 1. Mental Arithmetic",
        lines: [
          "1)  24 × 5 = 120",
          "2)  168 ÷ 6 = 26       (Check this answer!)",
          "3)  3.5 + 4.75 = 8.25",
          "4)  (18 + 12) × 4 = 120",
        ],
        y: 176,
      },
      {
        title: "Part 2. Word Problem",
        lines: [
          "A notebook costs $4.50 and a pen costs $1.80. Mia buys",
          "3 notebooks and 2 pens. How much does she pay in total?",
          "",
          "Solution: 4.50 × 3 + 1.80 × 2 = 13.50 + 3.60 = $16.10",
        ],
        y: 540,
      },
      {
        title: "Part 3. Sentence Proofreading",
        lines: [
          "\"Yesterday we go to the science museum and seen many",
          "interesting robots. Everybody were very excited.\"",
        ],
        y: 940,
      },
    ];

    for (const section of items) {
      ctx.fillStyle = "#111827";
      ctx.font = '700 26px "SF Pro Display", "Segoe UI", sans-serif';
      ctx.fillText(section.title, 140, section.y);
      ctx.font = '400 26px "Georgia", serif';
      ctx.fillStyle = "#1e3a5f";
      section.lines.forEach((line, i) => {
        ctx.fillText(line, 148, section.y + 54 + i * 56);
      });
    }
  } else {
    ctx.font = '700 36px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
    ctx.fillText("数学与语文课堂小测（示例作业图）", 64, 34);
    ctx.font = '500 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = "#4b5563";
    ctx.fillText("姓名：林小明      班级：五年级(2)班      得分：________", 64, 88);

    const items = [
      {
        title: "一、口算与脱式计算（每题 10 分）",
        lines: [
          "1） 24 × 5 = 120",
          "2） 168 ÷ 6 = 26",
          "3） 3.5 + 4.75 = 8.25",
          "4） (18 + 12) × 4 = 120",
        ],
        y: 176,
      },
      {
        title: "二、应用题（30 分）",
        lines: [
          "每本笔记本 4.5 元，每支签字笔 1.8 元。小华买了 3 本",
          "笔记本和 2 支签字笔，一共需要付多少元？",
          "",
          "解：4.5 × 3 + 1.8 × 2 = 13.5 + 3.6 = 16.1（元）",
          "答：一共需要付 16.1 元。",
        ],
        y: 540,
      },
      {
        title: "三、找出下面句子中的错别字并批改（30 分）",
        lines: [
          "“今天天气风和日历，我们一起去公园放风筝，大家玩",
          "得非常高兴，度过了难忘的一天。”",
        ],
        y: 980,
      },
    ];

    for (const section of items) {
      ctx.fillStyle = "#111827";
      ctx.font = '700 26px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(section.title, 140, section.y);
      ctx.font = '500 27px "Kaiti SC", "STKaiti", "PingFang SC", serif';
      ctx.fillStyle = "#1e3a5f";
      section.lines.forEach((line, i) => {
        ctx.fillText(line, 148, section.y + 54 + i * 56);
      });
    }
  }

  // Footer note
  ctx.fillStyle = "#9ca3af";
  ctx.font = '400 18px "PingFang SC", "Segoe UI", sans-serif';
  ctx.fillText(
    language === "en"
      ? "Tip: Try red pen, ✓/✗ stamps, highlighter, arrows, or paste your own screenshot (Ctrl/Cmd+V)."
      : "提示：可直接使用红笔、对勾/错叉印章、荧光笔批改，或按 Ctrl/Cmd+V 粘贴自己的图片。",
    140,
    h - 60,
  );

  return canvas.toDataURL("image/png");
}
