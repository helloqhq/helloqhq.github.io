// 屏幕 PPI 计算的纯计算逻辑：不依赖 DOM 或第三方库，可直接在 Node 下测试。

export const PPI_LIMITS = {
  maxPixels: 100000,
  maxDiagonalInches: 1000,
};

export const RESOLUTION_PRESETS = [
  { id: "hd-1366", width: 1366, height: 768, zh: "1366×768 笔记本", en: "1366×768 laptop" },
  { id: "fhd", width: 1920, height: 1080, zh: "1920×1080 全高清", en: "1920×1080 Full HD" },
  { id: "qhd", width: 2560, height: 1440, zh: "2560×1440 2K", en: "2560×1440 QHD" },
  { id: "uhd", width: 3840, height: 2160, zh: "3840×2160 4K", en: "3840×2160 4K" },
  { id: "ultrawide", width: 3440, height: 1440, zh: "3440×1440 带鱼屏", en: "3440×1440 ultrawide" },
  { id: "tablet", width: 1536, height: 2048, zh: "1536×2048 平板", en: "1536×2048 tablet" },
  { id: "phone", width: 1179, height: 2556, zh: "1179×2556 手机", en: "1179×2556 phone" },
];

const FIELD_LABELS = {
  width: { zh: "横向像素", en: "horizontal pixels" },
  height: { zh: "纵向像素", en: "vertical pixels" },
  diagonal: { zh: "屏幕对角线（英寸）", en: "screen diagonal (inches)" },
};

const FIELD_LIMITS = {
  width: PPI_LIMITS.maxPixels,
  height: PPI_LIMITS.maxPixels,
  diagonal: PPI_LIMITS.maxDiagonalInches,
};

function normalizeNumberText(raw) {
  return String(raw ?? "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, ".")
    .replace(/[\s\u3000]/g, "");
}

/** 解析单个输入框文本，只做格式校验；取值范围交给 calculatePpi 判断。 */
export function parsePpiNumber(raw) {
  let text = normalizeNumberText(raw);
  if (!text) {
    return { ok: false, error: "EMPTY", text };
  }
  // 千分位逗号只在严格分组时放行，避免把 1,5 静默读成 15。
  if (/[,，]/.test(text)) {
    if (!/^\d{1,3}([,，]\d{3})+(\.\d+)?$/.test(text)) {
      return { ok: false, error: "INVALID", text };
    }
    text = text.replace(/[,，]/g, "");
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(text)) {
    return { ok: false, error: "INVALID", text };
  }
  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { ok: false, error: "INVALID", text };
  }
  return { ok: true, value, text };
}

function gcd(left, right) {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b) {
    const rest = a % b;
    a = b;
    b = rest;
  }
  return a || 1;
}

/** 化简为最简整数比；像素带小数时先放大到整数再约分。 */
export function simplifyAspectRatio(width, height) {
  let w = width;
  let h = height;
  if (!Number.isInteger(w) || !Number.isInteger(h)) {
    let scaled = false;
    for (let scale = 1; scale <= 4; scale += 1) {
      const factor = 10 ** scale;
      const scaledWidth = w * factor;
      const scaledHeight = h * factor;
      if (Number.isInteger(scaledWidth) && Number.isInteger(scaledHeight)) {
        w = scaledWidth;
        h = scaledHeight;
        scaled = true;
        break;
      }
    }
    if (!scaled) {
      w = Math.round(w);
      h = Math.round(h);
    }
  }
  const divisor = gcd(w, h);
  return [w / divisor, h / divisor];
}

/**
 * 由横向像素、纵向像素与对角线英寸计算 PPI 及相关尺寸。
 * 非法输入返回 { ok: false, error, field }，不做任何静默修正。
 */
export function calculatePpi({ width, height, diagonal } = {}) {
  const entries = [
    ["width", width],
    ["height", height],
    ["diagonal", diagonal],
  ];

  for (const [field, value] of entries) {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false, error: "INVALID", field };
    }
    if (value <= 0) {
      return { ok: false, error: "NON_POSITIVE", field };
    }
    if (value > FIELD_LIMITS[field]) {
      return { ok: false, error: "TOO_LARGE", field };
    }
  }

  const diagonalPixels = Math.hypot(width, height);
  const ppi = diagonalPixels / diagonal;
  const dotPitchMm = 25.4 / ppi;
  const widthInches = width / ppi;
  const heightInches = height / ppi;
  const [ratioWidth, ratioHeight] = simplifyAspectRatio(width, height);

  return {
    ok: true,
    width,
    height,
    diagonal,
    diagonalPixels,
    ppi,
    dotPitchMm,
    widthInches,
    heightInches,
    widthCm: widthInches * 2.54,
    heightCm: heightInches * 2.54,
    areaSquareInches: widthInches * heightInches,
    megapixels: (width * height) / 1e6,
    aspectRatio: {
      width: ratioWidth,
      height: ratioHeight,
      text: `${ratioWidth}:${ratioHeight}`,
    },
  };
}

/** 直接用三个输入框文本计算，便于组件复用错误码。 */
export function calculatePpiFromText(widthText, heightText, diagonalText) {
  const fields = [
    ["width", widthText],
    ["height", heightText],
    ["diagonal", diagonalText],
  ];
  const values = {};
  for (const [field, raw] of fields) {
    const parsed = parsePpiNumber(raw);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error, field };
    }
    values[field] = parsed.value;
  }
  return calculatePpi(values);
}

/** 按固定小数位输出，避免界面出现 91.78779000000001 之类的长尾。 */
export function formatPpiValue(value, digits = 2) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "";
  }
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return (Object.is(rounded, -0) ? 0 : rounded).toFixed(digits);
}

export function ppiMessage(code, field, language) {
  const labels = FIELD_LABELS[field] || { zh: "输入值", en: "the value" };
  const limit = FIELD_LIMITS[field];
  const english = language === "en";
  const label = english ? labels.en : labels.zh;
  switch (code) {
    case "EMPTY":
      return english ? `Enter ${label}.` : `请输入${labels.zh}。`;
    case "NON_POSITIVE":
      return english
        ? `${label[0].toUpperCase()}${label.slice(1)} must be greater than 0.`
        : `${labels.zh}必须大于 0。`;
    case "TOO_LARGE":
      return english
        ? `${label[0].toUpperCase()}${label.slice(1)} must not exceed ${limit}.`
        : `${labels.zh}不能超过 ${limit}。`;
    case "INVALID":
    default:
      return english
        ? `${label[0].toUpperCase()}${label.slice(1)} must be a number.`
        : `${labels.zh}必须是数字。`;
  }
}
