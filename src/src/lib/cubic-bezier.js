const COORDINATE_COUNT = 4;

export class BezierCurveError extends Error {
  constructor(code) {
    super(code);
    this.name = "BezierCurveError";
    this.code = code;
  }
}

// CSS 关键字对应的 cubic-bezier 取值。
export const CSS_KEYWORD_CURVES = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  "ease-in": [0.42, 0, 1, 1],
  "ease-out": [0, 0, 0.58, 1],
  "ease-in-out": [0.42, 0, 0.58, 1],
};

// 24 个 Penner 缓动近似值，取值与常见缓动曲线参考一致。
export const BEZIER_PRESETS = [
  { id: "linear", zh: "线性", en: "Linear", points: CSS_KEYWORD_CURVES.linear },
  { id: "ease", zh: "默认缓动", en: "Ease", points: CSS_KEYWORD_CURVES.ease },
  { id: "ease-in", zh: "缓入", en: "Ease In", points: CSS_KEYWORD_CURVES["ease-in"] },
  { id: "ease-out", zh: "缓出", en: "Ease Out", points: CSS_KEYWORD_CURVES["ease-out"] },
  { id: "ease-in-out", zh: "缓入缓出", en: "Ease In Out", points: CSS_KEYWORD_CURVES["ease-in-out"] },
  { id: "easeInQuad", zh: "二次方缓入", en: "Ease In Quad", points: [0.11, 0, 0.5, 0] },
  { id: "easeOutQuad", zh: "二次方缓出", en: "Ease Out Quad", points: [0.5, 1, 0.89, 1] },
  { id: "easeInOutQuad", zh: "二次方缓入缓出", en: "Ease In Out Quad", points: [0.45, 0, 0.55, 1] },
  { id: "easeInCubic", zh: "三次方缓入", en: "Ease In Cubic", points: [0.32, 0, 0.67, 0] },
  { id: "easeOutCubic", zh: "三次方缓出", en: "Ease Out Cubic", points: [0.33, 1, 0.68, 1] },
  { id: "easeInOutCubic", zh: "三次方缓入缓出", en: "Ease In Out Cubic", points: [0.65, 0, 0.35, 1] },
  { id: "easeInQuart", zh: "四次方缓入", en: "Ease In Quart", points: [0.5, 0, 0.75, 0] },
  { id: "easeOutQuart", zh: "四次方缓出", en: "Ease Out Quart", points: [0.25, 1, 0.5, 1] },
  { id: "easeInOutQuart", zh: "四次方缓入缓出", en: "Ease In Out Quart", points: [0.76, 0, 0.24, 1] },
  { id: "easeInQuint", zh: "五次方缓入", en: "Ease In Quint", points: [0.64, 0, 0.78, 0] },
  { id: "easeOutQuint", zh: "五次方缓出", en: "Ease Out Quint", points: [0.22, 1, 0.36, 1] },
  { id: "easeInOutQuint", zh: "五次方缓入缓出", en: "Ease In Out Quint", points: [0.83, 0, 0.17, 1] },
  { id: "easeInSine", zh: "正弦缓入", en: "Ease In Sine", points: [0.12, 0, 0.39, 0] },
  { id: "easeOutSine", zh: "正弦缓出", en: "Ease Out Sine", points: [0.61, 1, 0.88, 1] },
  { id: "easeInOutSine", zh: "正弦缓入缓出", en: "Ease In Out Sine", points: [0.37, 0, 0.63, 1] },
  { id: "easeInExpo", zh: "指数缓入", en: "Ease In Expo", points: [0.7, 0, 0.84, 0] },
  { id: "easeOutExpo", zh: "指数缓出", en: "Ease Out Expo", points: [0.16, 1, 0.3, 1] },
  { id: "easeInOutExpo", zh: "指数缓入缓出", en: "Ease In Out Expo", points: [0.87, 0, 0.13, 1] },
  { id: "easeInCirc", zh: "圆形缓入", en: "Ease In Circ", points: [0.55, 0, 1, 0.45] },
  { id: "easeOutCirc", zh: "圆形缓出", en: "Ease Out Circ", points: [0, 0.55, 0.45, 1] },
  { id: "easeInOutCirc", zh: "圆形缓入缓出", en: "Ease In Out Circ", points: [0.85, 0, 0.15, 1] },
  { id: "easeInBack", zh: "回弹缓入", en: "Ease In Back", points: [0.36, 0, 0.66, -0.56] },
  { id: "easeOutBack", zh: "回弹缓出", en: "Ease Out Back", points: [0.34, 1.56, 0.64, 1] },
  { id: "easeInOutBack", zh: "回弹缓入缓出", en: "Ease In Out Back", points: [0.68, -0.55, 0.265, 1.55] },
];

function fail(code) {
  throw new BezierCurveError(code);
}

/** 校验四个控制点坐标：x 必须落在 0–1，y 允许超出以表现回弹。合法时返回空字符串。 */
export function validateBezierPoints(points) {
  if (!Array.isArray(points) || points.length !== COORDINATE_COUNT) {
    return "invalidPoints";
  }
  if (points.some((value) => typeof value !== "number" || !Number.isFinite(value))) {
    return "invalidPoints";
  }
  const [x1, , x2] = points;
  if (x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) {
    return "xOutOfRange";
  }
  return "";
}

export function assertBezierPoints(points) {
  const code = validateBezierPoints(points);
  if (code) {
    fail(code);
  }
  return points.map((value) => (Object.is(value, -0) ? 0 : value));
}

function coordinate(first, second, t) {
  const u = 1 - t;
  return 3 * first * u * u * t + 3 * second * u * t * t + t * t * t;
}

function derivative(first, second, t) {
  return 3 * first * (1 - t) * (1 - t) + 6 * (second - first) * (1 - t) * t + 3 * (1 - second) * t * t;
}

/** 求缓动函数在时间比例 x 处的进度 y，牛顿迭代失败时回退到二分法。 */
export function solveBezierY(points, x, epsilon = 1e-9) {
  const [x1, y1, x2, y2] = assertBezierPoints(points);
  if (x <= 0) {
    return 0;
  }
  if (x >= 1) {
    return 1;
  }
  let t = x;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const dx = coordinate(x1, x2, t) - x;
    if (Math.abs(dx) < epsilon) {
      return coordinate(y1, y2, t);
    }
    const slope = derivative(x1, x2, t);
    if (Math.abs(slope) < 1e-9) {
      break;
    }
    t -= dx / slope;
    if (t < 0 || t > 1) {
      break;
    }
  }
  let low = 0;
  let high = 1;
  t = x;
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const cx = coordinate(x1, x2, t);
    if (Math.abs(cx - x) < epsilon) {
      return coordinate(y1, y2, t);
    }
    if (cx < x) {
      low = t;
    } else {
      high = t;
    }
    t = (low + high) / 2;
  }
  return coordinate(y1, y2, t);
}

/** 生成可直接调用的进度函数，供预览或图表反复取值。 */
export function createBezierEvaluator(points) {
  assertBezierPoints(points);
  return (x) => solveBezierY(points, x);
}

function round(value, digits) {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatNumber(value, digits) {
  return String(round(value, digits));
}

/** 输出 cubic-bezier(...) 字符串，与 CSS 规范写法保持一致的空格。 */
export function formatBezierCss(points, digits = 4) {
  assertBezierPoints(points);
  return `cubic-bezier(${points.map((value) => formatNumber(value, digits)).join(", ")})`;
}

/** 解析关键字或 cubic-bezier(...) 文本，返回统一表示。 */
export function parseBezierCss(text) {
  const input = String(text ?? "").trim();
  if (!input) {
    fail("emptyInput");
  }
  const keyword = Object.keys(CSS_KEYWORD_CURVES).find((name) => name === input.toLowerCase());
  if (keyword) {
    return { points: [...CSS_KEYWORD_CURVES[keyword]], keyword };
  }
  const match = input.match(/^cubic-bezier\(\s*(.+?)\s*\)$/i);
  const body = match ? match[1] : input;
  const numbers = body.split(/[\s,]+/).filter(Boolean).map(Number);
  if (numbers.length !== COORDINATE_COUNT || numbers.some((value) => !Number.isFinite(value))) {
    fail("invalidPoints");
  }
  const code = validateBezierPoints(numbers);
  if (code) {
    fail(code);
  }
  return { points: numbers, keyword: "" };
}

/** 若取值与某个 CSS 关键字等价，返回该关键字，否则返回空字符串。 */
export function recognizeKeyword(points, tolerance = 1e-6) {
  const entry = Object.entries(CSS_KEYWORD_CURVES).find(([, curve]) =>
    curve.every((coordinateValue, index) => Math.abs(coordinateValue - points[index]) <= tolerance),
  );
  return entry ? entry[0] : "";
}

/** 进度随时间变化的采样，用于绘制进度曲线。 */
export function sampleProgress(points, steps = 64) {
  assertBezierPoints(points);
  const evaluate = createBezierEvaluator(points);
  const samples = [];
  for (let index = 0; index <= steps; index += 1) {
    const x = index / steps;
    samples.push({ x, y: evaluate(x) });
  }
  return samples;
}

/** 返回进度 y 的取值范围，用于为回弹曲线预留纵向空间。 */
export function getProgressRange(points, steps = 128) {
  const samples = sampleProgress(points, steps);
  let min = 0;
  let max = 1;
  for (const sample of samples) {
    min = Math.min(min, sample.y);
    max = Math.max(max, sample.y);
  }
  return { min, max };
}

/** 生成可复制的 CSS：transition、timing-function 与 animation 三种写法。 */
export function buildCssOutput(points, durationMs = 500) {
  const curve = formatBezierCss(points);
  const keyword = recognizeKeyword(points);
  const timing = keyword || curve;
  const duration = Math.max(1, Math.round(Number(durationMs) || 500));
  return {
    curve,
    keyword,
    timing,
    duration,
    transition: `transition: all ${duration}ms ${timing};`,
    timingFunction: `transition-timing-function: ${timing};`,
    animationTimingFunction: `animation-timing-function: ${timing};`,
    animation: `animation: move ${duration}ms ${timing} both;`,
  };
}

export function getPreset(points, tolerance = 1e-6) {
  return BEZIER_PRESETS.find((preset) => preset.points.every((value, index) => Math.abs(value - points[index]) <= tolerance)) || null;
}
