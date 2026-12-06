import test from "node:test";
import assert from "node:assert/strict";
import {
  BEZIER_PRESETS,
  BezierCurveError,
  CSS_KEYWORD_CURVES,
  buildCssOutput,
  createBezierEvaluator,
  formatBezierCss,
  getPreset,
  getProgressRange,
  parseBezierCss,
  recognizeKeyword,
  sampleProgress,
  solveBezierY,
  validateBezierPoints,
} from "../src/lib/cubic-bezier.js";

function errorCode(fn) {
  try {
    fn();
    return "";
  } catch (error) {
    return error instanceof BezierCurveError ? error.code : `unexpected:${error.name}`;
  }
}

// 独立参照：按参数 t 细分后线性插值求 y(x)。
function referenceY(points, x, steps = 200000) {
  const [x1, y1, x2, y2] = points;
  const coord = (a, b, t) => 3 * a * (1 - t) * (1 - t) * t + 3 * b * (1 - t) * t * t + t * t * t;
  let previousT = 0;
  let previousX = 0;
  for (let index = 1; index <= steps; index += 1) {
    const t = index / steps;
    const currentX = coord(x1, x2, t);
    if (currentX >= x) {
      const ratio = (x - previousX) / (currentX - previousX || 1);
      return coord(y1, y2, previousT + (t - previousT) * ratio);
    }
    previousT = t;
    previousX = currentX;
  }
  return 1;
}

test("cubic bezier presets contain the 29 reference curves and all are valid", () => {
  assert.equal(BEZIER_PRESETS.length, 29);
  assert.equal(new Set(BEZIER_PRESETS.map((preset) => preset.id)).size, 29);
  for (const preset of BEZIER_PRESETS) {
    assert.equal(validateBezierPoints(preset.points), "", preset.id);
    assert.ok(preset.zh && preset.en, preset.id);
  }
  for (const [keyword, points] of Object.entries(CSS_KEYWORD_CURVES)) {
    assert.deepEqual(BEZIER_PRESETS.find((preset) => preset.id === keyword).points, points);
  }
  assert.deepEqual(BEZIER_PRESETS.find((preset) => preset.id === "easeOutBack").points, [0.34, 1.56, 0.64, 1]);
  assert.deepEqual(BEZIER_PRESETS.find((preset) => preset.id === "easeInBack").points, [0.36, 0, 0.66, -0.56]);
});

test("solver returns the identity for linear curves and clamps the endpoints", () => {
  for (let index = 0; index <= 100; index += 1) {
    const x = index / 100;
    assert.ok(Math.abs(solveBezierY(CSS_KEYWORD_CURVES.linear, x) - x) < 1e-9, `x=${x}`);
  }
  assert.equal(solveBezierY(CSS_KEYWORD_CURVES.ease, 0), 0);
  assert.equal(solveBezierY(CSS_KEYWORD_CURVES.ease, 1), 1);
  assert.equal(solveBezierY(CSS_KEYWORD_CURVES.ease, -0.5), 0);
  assert.equal(solveBezierY(CSS_KEYWORD_CURVES.ease, 1.5), 1);
  // 默认 ease 在一半时间处已完成约 80% 的进度。
  const mid = solveBezierY(CSS_KEYWORD_CURVES.ease, 0.5);
  assert.ok(mid > 0.8 && mid < 0.81, `ease(0.5)=${mid}`);
});

test("solver agrees with a parameter-sweep reference including overshooting curves", () => {
  const curves = [
    CSS_KEYWORD_CURVES.ease,
    CSS_KEYWORD_CURVES["ease-in-out"],
    [0.11, 0, 0.5, 0],
    [0.68, -0.55, 0.265, 1.55],
    [0.55, 0, 1, 0.45],
    [0, 0, 0.58, 1],
    [0.9, 0, 0.1, 1],
  ];
  for (const points of curves) {
    const evaluate = createBezierEvaluator(points);
    for (let index = 1; index < 50; index += 1) {
      const x = index / 50;
      const expected = referenceY(points, x);
      assert.ok(Math.abs(evaluate(x) - expected) < 1e-5, `${points.join(",")} x=${x}: ${evaluate(x)} vs ${expected}`);
    }
  }
  // ease-in-out 关于中心对称。
  const inOut = createBezierEvaluator(CSS_KEYWORD_CURVES["ease-in-out"]);
  assert.ok(Math.abs(inOut(0.2) + inOut(0.8) - 1) < 1e-9);
});

test("point validation rejects malformed input and x coordinates outside 0-1", () => {
  assert.equal(validateBezierPoints([0.25, 0.1, 0.25, 1]), "");
  assert.equal(validateBezierPoints([0.36, 0, 0.66, -0.56]), "");
  assert.equal(validateBezierPoints([0.25, 0.1, 0.25]), "invalidPoints");
  assert.equal(validateBezierPoints([0.25, 0.1, 0.25, 1, 2]), "invalidPoints");
  assert.equal(validateBezierPoints("0.25,0.1,0.25,1"), "invalidPoints");
  assert.equal(validateBezierPoints([0.25, Number.NaN, 0.25, 1]), "invalidPoints");
  assert.equal(validateBezierPoints([0.25, 0.1, 1.25, 1]), "xOutOfRange");
  assert.equal(validateBezierPoints([-0.1, 0.1, 0.25, 1]), "xOutOfRange");
  assert.equal(errorCode(() => solveBezierY([1.2, 0, 0.5, 1], 0.5)), "xOutOfRange");
  assert.equal(errorCode(() => formatBezierCss([0.1, 0, 0.2])), "invalidPoints");
});

test("CSS formatting and parsing round trip for curves and keywords", () => {
  assert.equal(formatBezierCss([0.25, 0.1, 0.25, 1]), "cubic-bezier(0.25, 0.1, 0.25, 1)");
  assert.equal(formatBezierCss([0.68, -0.55, 0.265, 1.55]), "cubic-bezier(0.68, -0.55, 0.265, 1.55)");
  assert.equal(formatBezierCss([0.123456, 0, 1, 1], 3), "cubic-bezier(0.123, 0, 1, 1)");
  assert.equal(formatBezierCss([-0, 0, 1, 1]), "cubic-bezier(0, 0, 1, 1)");

  assert.deepEqual(parseBezierCss("cubic-bezier(0.25, 0.1, 0.25, 1)"), { points: [0.25, 0.1, 0.25, 1], keyword: "" });
  assert.deepEqual(parseBezierCss("CUBIC-BEZIER(0.42,0,1,1)"), { points: [0.42, 0, 1, 1], keyword: "" });
  assert.deepEqual(parseBezierCss("0.36 0 0.66 -0.56"), { points: [0.36, 0, 0.66, -0.56], keyword: "" });
  assert.deepEqual(parseBezierCss("ease-in"), { points: [...CSS_KEYWORD_CURVES["ease-in"]], keyword: "ease-in" });
  assert.deepEqual(parseBezierCss(" Linear "), { points: [0, 0, 1, 1], keyword: "linear" });

  assert.equal(errorCode(() => parseBezierCss("")), "emptyInput");
  assert.equal(errorCode(() => parseBezierCss("cubic-bezier(0.5, 0.5, 0.5)")), "invalidPoints");
  assert.equal(errorCode(() => parseBezierCss("cubic-bezier(a, 0, 0.5, 1)")), "invalidPoints");
  assert.equal(errorCode(() => parseBezierCss("cubic-bezier(-0.5, 0, 0.5, 1)")), "xOutOfRange");
  assert.equal(errorCode(() => parseBezierCss("swing")), "invalidPoints");
});

test("keyword recognition and preset lookup match values within tolerance", () => {
  assert.equal(recognizeKeyword(CSS_KEYWORD_CURVES.ease), "ease");
  assert.equal(recognizeKeyword(CSS_KEYWORD_CURVES["ease-out"]), "ease-out");
  assert.equal(recognizeKeyword([0.25, 0.10000001, 0.25, 1]), "ease");
  assert.equal(recognizeKeyword([0.3, 0.1, 0.25, 1]), "");
  assert.equal(getPreset([0.11, 0, 0.5, 0]).id, "easeInQuad");
  assert.equal(getPreset([0.12, 0, 0.5, 0]), null);
});

test("progress sampling reports overshoot ranges", () => {
  const linearSamples = sampleProgress(CSS_KEYWORD_CURVES.linear, 4);
  assert.deepEqual(linearSamples.map((sample) => sample.x), [0, 0.25, 0.5, 0.75, 1]);
  linearSamples.forEach((sample) => assert.ok(Math.abs(sample.y - sample.x) < 1e-12, JSON.stringify(sample)));
  assert.deepEqual(getProgressRange(CSS_KEYWORD_CURVES.linear), { min: 0, max: 1 });
  const backIn = getProgressRange([0.36, 0, 0.66, -0.56]);
  // 回弹曲线的进度约为 -9.8%，曲线并不经过控制点本身。
  assert.ok(backIn.min < -0.09 && backIn.min > -0.11 && backIn.max <= 1, JSON.stringify(backIn));
  const backOut = getProgressRange([0.34, 1.56, 0.64, 1]);
  assert.ok(backOut.max > 1.09 && backOut.max < 1.11 && backOut.min >= 0, JSON.stringify(backOut));
  assert.equal(sampleProgress(CSS_KEYWORD_CURVES.ease, 10).length, 11);
});

test("CSS output covers transition, timing-function and animation forms", () => {
  const custom = buildCssOutput([0.68, -0.55, 0.265, 1.55], 800);
  assert.equal(custom.transition, "transition: all 800ms cubic-bezier(0.68, -0.55, 0.265, 1.55);");
  assert.equal(custom.timingFunction, "transition-timing-function: cubic-bezier(0.68, -0.55, 0.265, 1.55);");
  assert.equal(custom.animationTimingFunction, "animation-timing-function: cubic-bezier(0.68, -0.55, 0.265, 1.55);");
  assert.equal(custom.animation, "animation: move 800ms cubic-bezier(0.68, -0.55, 0.265, 1.55) both;");

  const linear = buildCssOutput(CSS_KEYWORD_CURVES.linear, 500);
  assert.equal(linear.transition, "transition: all 500ms linear;");
  assert.equal(linear.keyword, "linear");

  assert.equal(buildCssOutput(CSS_KEYWORD_CURVES.ease, 0).duration, 500);
  assert.equal(buildCssOutput(CSS_KEYWORD_CURVES.ease, "abc").duration, 500);
  assert.equal(buildCssOutput(CSS_KEYWORD_CURVES.ease, 333.6).duration, 334);
});
