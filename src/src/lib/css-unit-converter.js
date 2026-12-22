// CSS 像素与视口单位换算纯逻辑模块（纯函数，无 DOM 依赖，可供 Node 单测直接导入）

export const VIEWPORT_PRESETS = [
  { id: "mobile-375", zh: "iPhone 逻辑屏 (375×812)", en: "Mobile Logic (375×812)", width: 375, height: 812, rootFontSize: 16 },
  { id: "design-750", zh: "移动端设计稿 (750×1334)", en: "Mobile 2x Design (750×1334)", width: 750, height: 1334, rootFontSize: 16 },
  { id: "tablet-768", zh: "平板竖屏 (768×1024)", en: "Tablet (768×1024)", width: 768, height: 1024, rootFontSize: 16 },
  { id: "desktop-1440", zh: "桌面主流 (1440×900)", en: "Desktop (1440×900)", width: 1440, height: 900, rootFontSize: 16 },
  { id: "screen-1920", zh: "大屏 / 1080p (1920×1080)", en: "Full HD (1920×1080)", width: 1920, height: 1080, rootFontSize: 16 },
];

export const CSS_UNITS = [
  { id: "px", label: "px", zh: "像素 (CSS Pixel)", en: "Pixels" },
  { id: "rem", label: "rem", zh: "根元素字号倍数", en: "Root EM" },
  { id: "em", label: "em", zh: "父元素字号倍数", en: "Parent EM" },
  { id: "vw", label: "vw", zh: "视口宽度百分比", en: "Viewport Width %" },
  { id: "vh", label: "vh", zh: "视口高度百分比", en: "Viewport Height %" },
  { id: "vmin", label: "vmin", zh: "视口短边百分比", en: "Viewport Min %" },
  { id: "vmax", label: "vmax", zh: "视口长边百分比", en: "Viewport Max %" },
  { id: "rpx", label: "rpx", zh: "小程序响应式像素 (750基准)", en: "Mini-Program RPX (750)" },
  { id: "pt", label: "pt", zh: "印刷磅值 (Point)", en: "Points (1/72 in)" },
  { id: "percent", label: "%", zh: "相对父字号百分比", en: "Percent of Parent" },
];

export const DEFAULT_CSS_CONTEXT = {
  rootFontSize: 16,
  parentFontSize: 16,
  viewportWidth: 375,
  viewportHeight: 812,
  dpi: 96,
};

export const CSS_BATCH_SAMPLE = `/* 卡片容器示例样式 */
.card {
  width: 343px;
  padding: 20px 16px;
  margin: 0 auto 24px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  font-size: 16px;
  line-height: 24px;
  box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08);
}

.card__title {
  font-size: 20px;
  letter-spacing: 0.5px;
  margin-bottom: 8px;
}

@media (min-width: 768px) {
  .card {
    width: 640px;
    padding: 32px;
  }
}`;

function validatePositive(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function normalizeCssContext(ctx = {}) {
  return {
    rootFontSize: validatePositive(ctx.rootFontSize, DEFAULT_CSS_CONTEXT.rootFontSize),
    parentFontSize: validatePositive(ctx.parentFontSize, DEFAULT_CSS_CONTEXT.parentFontSize),
    viewportWidth: validatePositive(ctx.viewportWidth, DEFAULT_CSS_CONTEXT.viewportWidth),
    viewportHeight: validatePositive(ctx.viewportHeight, DEFAULT_CSS_CONTEXT.viewportHeight),
    dpi: validatePositive(ctx.dpi, DEFAULT_CSS_CONTEXT.dpi),
  };
}

export function formatCssNumber(value, precision = 4) {
  if (!Number.isFinite(value)) return "";
  const cleaned = Object.is(value, -0) || Math.abs(value) < 1e-12 ? 0 : value;
  const digits = Math.max(0, Math.min(8, Math.round(Number(precision) || 0)));
  const fixed = cleaned.toFixed(digits);
  if (!fixed.includes(".")) return fixed;
  return fixed.replace(/\.?0+$/, "");
}

export function toPx(value, unitId, rawContext = DEFAULT_CSS_CONTEXT) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new Error("INVALID_NUMBER");
  }
  const ctx = normalizeCssContext(rawContext);
  const vmin = Math.min(ctx.viewportWidth, ctx.viewportHeight);
  const vmax = Math.max(ctx.viewportWidth, ctx.viewportHeight);

  switch (unitId) {
    case "px":
      return num;
    case "rem":
      return num * ctx.rootFontSize;
    case "em":
      return num * ctx.parentFontSize;
    case "vw":
      return (num * ctx.viewportWidth) / 100;
    case "vh":
      return (num * ctx.viewportHeight) / 100;
    case "vmin":
      return (num * vmin) / 100;
    case "vmax":
      return (num * vmax) / 100;
    case "rpx":
      return (num * ctx.viewportWidth) / 750;
    case "pt":
      return (num * ctx.dpi) / 72;
    case "percent":
    case "%":
      return (num / 100) * ctx.parentFontSize;
    default:
      throw new Error(`UNSUPPORTED_UNIT:${unitId}`);
  }
}

export function fromPx(pxValue, unitId, rawContext = DEFAULT_CSS_CONTEXT) {
  if (!Number.isFinite(pxValue)) {
    throw new Error("INVALID_NUMBER");
  }
  const ctx = normalizeCssContext(rawContext);
  const vmin = Math.min(ctx.viewportWidth, ctx.viewportHeight);
  const vmax = Math.max(ctx.viewportWidth, ctx.viewportHeight);

  switch (unitId) {
    case "px":
      return pxValue;
    case "rem":
      return pxValue / ctx.rootFontSize;
    case "em":
      return pxValue / ctx.parentFontSize;
    case "vw":
      return (pxValue / ctx.viewportWidth) * 100;
    case "vh":
      return (pxValue / ctx.viewportHeight) * 100;
    case "vmin":
      return (pxValue / vmin) * 100;
    case "vmax":
      return (pxValue / vmax) * 100;
    case "rpx":
      return (pxValue / ctx.viewportWidth) * 750;
    case "pt":
      return (pxValue * 72) / ctx.dpi;
    case "percent":
    case "%":
      return (pxValue / ctx.parentFontSize) * 100;
    default:
      throw new Error(`UNSUPPORTED_UNIT:${unitId}`);
  }
}

export function convertAllCssUnits(rawValue, fromUnit, rawContext = DEFAULT_CSS_CONTEXT, precision = 4) {
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    return { empty: true, px: null, values: [] };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    throw new Error("INVALID_NUMBER");
  }
  const ctx = normalizeCssContext(rawContext);
  const px = toPx(num, fromUnit, ctx);
  const values = CSS_UNITS.map((unit) => {
    const val = fromPx(px, unit.id, ctx);
    const formatted = formatCssNumber(val, precision);
    return {
      ...unit,
      value: val,
      formatted,
      cssText: `${formatted}${unit.label}`,
    };
  });
  return { empty: false, px, values };
}

/**
 * 批量转换整段 CSS 代码中的尺寸单位（例如 px -> rem / vw / vh / em / rpx，或 rem/vw -> px）。
 * 会跳过注释 (/* ... *\/)、引号字符串、url(...)，并支持忽略 @media 括号内断点与最小阈值（如 1px 边框）。
 */
export function convertCssCodeUnits(cssText, options = {}) {
  const source = String(cssText ?? "");
  const fromUnit = options.fromUnit || "px";
  const toUnit = options.toUnit || "rem";
  const precision = options.precision ?? 4;
  const ignoreThreshold = Number(options.ignoreThreshold ?? 0);
  const skipMediaQueries = options.skipMediaQueries !== false;
  const ctx = normalizeCssContext(options.context);

  if (fromUnit === toUnit) {
    return { output: source, replacedCount: 0, skippedCount: 0 };
  }

  const fromLabel = fromUnit === "percent" ? "%" : fromUnit;
  const toLabel = toUnit === "percent" ? "%" : toUnit;

  // Tokenize comments, strings, @media headers, and code segments
  const tokenRe = /(\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|@media[^{;]*)/gi;
  const escapedFrom = fromLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const valueRe = new RegExp(
    `(^|[^a-zA-Z0-9_.-])(-?(?:\\d+\\.?\\d*|\\.\\d+))${escapedFrom}(?![a-zA-Z0-9_%-])`,
    "gi",
  );

  let replacedCount = 0;
  let skippedCount = 0;
  let result = "";
  let lastIndex = 0;

  function transformSegment(segment) {
    return segment.replace(valueRe, (full, prefix, numStr) => {
      const numeric = Number(numStr);
      if (!Number.isFinite(numeric)) return full;
      if (numeric === 0) {
        skippedCount += 1;
        return full;
      }
      if (ignoreThreshold > 0 && Math.abs(numeric) <= ignoreThreshold) {
        skippedCount += 1;
        return full;
      }
      const px = toPx(numeric, fromUnit, ctx);
      const converted = fromPx(px, toUnit, ctx);
      const formatted = formatCssNumber(converted, precision);
      replacedCount += 1;
      return `${prefix}${formatted}${toLabel}`;
    });
  }

  let match;
  while ((match = tokenRe.exec(source)) !== null) {
    const before = source.slice(lastIndex, match.index);
    if (before) {
      result += transformSegment(before);
    }
    const token = match[0];
    if (/^@media/i.test(token) && !skipMediaQueries) {
      result += transformSegment(token);
    } else {
      result += token;
    }
    lastIndex = match.index + token.length;
  }

  const tail = source.slice(lastIndex);
  if (tail) {
    result += transformSegment(tail);
  }

  return { output: result, replacedCount, skippedCount };
}

export const QUICK_PX_SCALE = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40, 48, 64];

export function buildQuickScaleTable(rawContext = DEFAULT_CSS_CONTEXT, precision = 4) {
  const ctx = normalizeCssContext(rawContext);
  return QUICK_PX_SCALE.map((px) => ({
    px: `${px}px`,
    rem: `${formatCssNumber(fromPx(px, "rem", ctx), precision)}rem`,
    em: `${formatCssNumber(fromPx(px, "em", ctx), precision)}em`,
    vw: `${formatCssNumber(fromPx(px, "vw", ctx), precision)}vw`,
    rpx: `${formatCssNumber(fromPx(px, "rpx", ctx), precision)}rpx`,
    pt: `${formatCssNumber(fromPx(px, "pt", ctx), precision)}pt`,
  }));
}
