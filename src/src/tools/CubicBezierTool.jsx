import { useMemo, useRef, useState } from "react";
import { Copy, Play, RotateCcw } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  BEZIER_PRESETS,
  BezierCurveError,
  CSS_KEYWORD_CURVES,
  buildCssOutput,
  getPreset,
  getProgressRange,
  parseBezierCss,
  sampleProgress,
} from "../lib/cubic-bezier";
import "./local-tools.css";
import "./cubic-bezier.css";

const SIZE = 320;
const PAD = 26;
// 编辑器的纵向显示范围：常规曲线用较紧的范围，回弹曲线自动切换到更大的范围。
const COMPACT_RANGE = { min: -0.25, max: 1.25 };
const OVERSHOOT_RANGE = { min: -0.7, max: 1.7 };
const RANGE_MARGIN = 0.05;
const Y_MIN = Math.round((OVERSHOOT_RANGE.min + RANGE_MARGIN) * 100) / 100;
const Y_MAX = Math.round((OVERSHOOT_RANGE.max - RANGE_MARGIN) * 100) / 100;
const PROPERTIES = [
  { id: "translate", zh: "水平位移", en: "Translate X", keyframes: "bz-move-x" },
  { id: "width", zh: "宽度", en: "Width", keyframes: "bz-grow-width" },
  { id: "height", zh: "高度", en: "Height", keyframes: "bz-grow-height" },
  { id: "opacity", zh: "透明度", en: "Opacity", keyframes: "bz-fade" },
  { id: "scale", zh: "缩放", en: "Scale", keyframes: "bz-scale" },
];

const PRESET_GROUPS = [
  { id: "css", zh: "CSS 关键字", en: "CSS keywords", ids: ["linear", "ease", "ease-in", "ease-out", "ease-in-out"] },
  { id: "power", zh: "幂次缓动", en: "Power easing", match: (id) => /Quad|Cubic|Quart|Quint/.test(id) },
  { id: "other", zh: "正弦 / 指数 / 圆形 / 回弹", en: "Sine / Expo / Circ / Back", match: (id) => /Sine|Expo|Circ|Back/.test(id) },
];

function round(value) {
  const rounded = Math.round(value * 10000) / 10000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// 回弹曲线需要更大的纵向范围才能同时容纳控制点与曲线。
function choosePlotRange(points) {
  const [, y1, , y2] = points;
  const range = getProgressRange(points, 64);
  const low = Math.min(y1, y2, range.min);
  const high = Math.max(y1, y2, range.max);
  return low < COMPACT_RANGE.min + RANGE_MARGIN || high > COMPACT_RANGE.max - RANGE_MARGIN ? OVERSHOOT_RANGE : COMPACT_RANGE;
}

function toSvgX(x) {
  return PAD + x * (SIZE - 2 * PAD);
}

function toSvgY(y, range) {
  return SIZE - PAD - ((y - range.min) / (range.max - range.min)) * (SIZE - 2 * PAD);
}

export function CubicBezierTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();
  const svgRef = useRef(null);
  const dragRef = useRef(null);

  const [points, setPoints] = useState(() => [...CSS_KEYWORD_CURVES["ease-in-out"]]);
  const [duration, setDuration] = useState(800);
  const [propertyId, setPropertyId] = useState("translate");
  const [loop, setLoop] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [playing, setPlaying] = useState(false);
  // 拖动期间冻结显示范围，避免控制点在屏幕上跳动。
  const [dragRange, setDragRange] = useState(null);
  const [showProgress, setShowProgress] = useState(true);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");

  const plotRange = useMemo(() => dragRange || choosePlotRange(points), [dragRange, points]);
  const preset = getPreset(points);
  const css = useMemo(() => buildCssOutput(points, duration), [points, duration]);
  const progressPath = useMemo(() => {
    const samples = sampleProgress(points, 80);
    return samples
      .map((sample, index) => `${index === 0 ? "M" : "L"}${toSvgX(sample.x).toFixed(2)},${toSvgY(sample.y, plotRange).toFixed(2)}`)
      .join(" ");
  }, [points, plotRange]);
  const timingPath = `M${toSvgX(0)},${toSvgY(0, plotRange)} C${toSvgX(points[0])},${toSvgY(points[1], plotRange)} ${toSvgX(
    points[2],
  )},${toSvgY(points[3], plotRange)} ${toSvgX(1)},${toSvgY(1, plotRange)}`;
  const gridLines = useMemo(() => {
    const lines = [];
    const step = plotRange.max - plotRange.min > 2 ? 0.5 : 0.25;
    for (let value = Math.ceil(plotRange.min / step) * step; value <= plotRange.max + 1e-9; value += step) {
      const y = toSvgY(round(value), plotRange);
      lines.push({ y, value: round(value), major: Math.abs(value - Math.round(value)) < 1e-9 });
    }
    for (let value = 0; value <= 1.0001; value += 0.25) {
      lines.push({ x: toSvgX(value), value: round(value), major: Math.abs(value * 2 - Math.round(value * 2)) < 1e-9 });
    }
    return lines;
  }, [plotRange]);

  const property = PROPERTIES.find((item) => item.id === propertyId) || PROPERTIES[0];
  const animationStyle = {
    // 首次进入时保持静止，用户点击播放后再启动动画。
    animationName: playing ? property.keyframes : "none",
    animationDuration: `${css.duration}ms`,
    animationTimingFunction: css.timing,
    animationIterationCount: loop ? "infinite" : 1,
    animationFillMode: "both",
  };

  function commitPoints(next) {
    setPoints(next.map(round));
  }

  function updatePoint(index, value) {
    const clamped = index === 0 || index === 2 ? clamp(value, 0, 1) : clamp(value, Y_MIN, Y_MAX);
    commitPoints(points.map((current, currentIndex) => (currentIndex === index ? clamped : current)));
  }

  function beginDrag(event, index) {
    event.preventDefault();
    dragRef.current = { index };
    setDragRange(plotRange);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag || !dragRange || !svgRef.current) {
      return;
    }
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = ((event.clientX - rect.left) / rect.width) * SIZE;
    const svgY = ((event.clientY - rect.top) / rect.height) * SIZE;
    const ratio = SIZE - 2 * PAD;
    const xValue = clamp((svgX - PAD) / ratio, 0, 1);
    const yValue = clamp(
      dragRange.max - ((svgY - PAD) / ratio) * (dragRange.max - dragRange.min),
      dragRange.min + RANGE_MARGIN,
      dragRange.max - RANGE_MARGIN,
    );
    // drag.index 是该控制点 x 坐标在数组中的位置，y 坐标紧随其后。
    commitPoints(points.map((current, index) => (index === drag.index ? xValue : index === drag.index + 1 ? yValue : current)));
  }

  function endDrag() {
    dragRef.current = null;
    setDragRange(null);
  }

  function nudge(event, index) {
    const isHorizontal = event.key === "ArrowLeft" || event.key === "ArrowRight";
    if (!isHorizontal && event.key !== "ArrowUp" && event.key !== "ArrowDown") {
      return;
    }
    event.preventDefault();
    const delta = (event.shiftKey ? 0.1 : 0.01) * (event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1);
    const target = index + (isHorizontal ? 0 : 1);
    updatePoint(target, points[target] + delta);
  }

  function applyImport() {
    try {
      const parsed = parseBezierCss(importText);
      if (parsed.points[1] < Y_MIN || parsed.points[1] > Y_MAX || parsed.points[3] < Y_MIN || parsed.points[3] > Y_MAX) {
        setImportError(t(`两个 y 坐标需在 ${Y_MIN} 到 ${Y_MAX} 之间。`, `Both y coordinates must be between ${Y_MIN} and ${Y_MAX}.`));
        return;
      }
      commitPoints(parsed.points.map((value, index) => (index === 0 || index === 2 ? value : round(value))));
      setImportError("");
      setImportText("");
      toast(t("已应用曲线", "Curve applied"), "success");
    } catch (error) {
      const code = error instanceof BezierCurveError ? error.code : "invalidPoints";
      setImportError(
        code === "xOutOfRange"
          ? t("两个 x 坐标必须位于 0 到 1 之间。", "Both x coordinates must be between 0 and 1.")
          : t("请输入关键字或 cubic-bezier(x1, y1, x2, y2)。", "Enter a keyword or cubic-bezier(x1, y1, x2, y2)."),
      );
    }
  }

  function buildSnippet() {
    return [
      `/* ${t("过渡", "Transition")} */`,
      css.transition,
      css.timingFunction,
      "",
      `/* ${t("关键帧动画", "Keyframe animation")} */`,
      `@keyframes move {`,
      `  from { ${propertyId === "opacity" ? "opacity: 0" : "transform: translateX(0)"}; }`,
      `  to { ${propertyId === "opacity" ? "opacity: 1" : "transform: translateX(100%)"}; }`,
      `}`,
      css.animation,
    ].join("\n");
  }

  async function copyCss() {
    try {
      await copyText([css.transition, css.timingFunction, css.animationTimingFunction].join("\n"));
      toast(t("已复制 CSS", "CSS copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  const coordinateInputs = [
    ["x1", 0],
    ["y1", 1],
    ["x2", 2],
    ["y2", 3],
  ];

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="bz-tool__topbar">
          <Field label={t("预设曲线", "Preset")} htmlFor="bz-preset" className="bz-tool__preset">
            <Select
              id="bz-preset"
              value={preset ? preset.id : "custom"}
              onChange={(e) => {
                const next = BEZIER_PRESETS.find((item) => item.id === e.target.value);
                if (next) {
                  commitPoints(next.points);
                }
              }}
            >
              {PRESET_GROUPS.map((group) => (
                <optgroup key={group.id} label={english ? group.en : group.zh}>
                  {BEZIER_PRESETS.filter((item) => (group.ids ? group.ids.includes(item.id) : group.match(item.id))).map(
                    (item) => (
                      <option key={item.id} value={item.id}>
                        {english ? item.en : item.zh}
                      </option>
                    ),
                  )}
                </optgroup>
              ))}
              {preset ? null : <option value="custom">{t("自定义", "Custom")}</option>}
            </Select>
          </Field>
          <div className="bz-tool__curve">{css.curve}</div>
          <div className="button-row">
            <Button variant="ghost" size="sm" onClick={() => commitPoints(CSS_KEYWORD_CURVES["ease-in-out"])}>
              <RotateCcw size={15} />
              {t("重置", "Reset")}
            </Button>
          </div>
        </div>

        <div className="bz-tool__layout">
          <div className="bz-tool__editor">
            <svg
              ref={svgRef}
              className="bz-tool__svg"
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              role="img"
              aria-label={t("贝塞尔曲线编辑器，可拖动两个控制点", "Bezier curve editor. Drag the two control points")}
            >
              <rect x={PAD} y={PAD} width={SIZE - 2 * PAD} height={SIZE - 2 * PAD} className="bz-tool__plot" />
              {gridLines
                .filter((line) => line.y !== undefined)
                .map((line) => (
                  <line
                    key={`h${line.value}`}
                    x1={PAD}
                    x2={SIZE - PAD}
                    y1={line.y}
                    y2={line.y}
                    className={line.major ? "bz-tool__grid bz-tool__grid--major" : "bz-tool__grid"}
                  />
                ))}
              {gridLines
                .filter((line) => line.x !== undefined)
                .map((line) => (
                  <line
                    key={`v${line.value}`}
                    y1={PAD}
                    y2={SIZE - PAD}
                    x1={line.x}
                    x2={line.x}
                    className={line.major ? "bz-tool__grid bz-tool__grid--major" : "bz-tool__grid"}
                  />
                ))}
              <path
                d={`M${toSvgX(0)},${toSvgY(0, plotRange)} L${toSvgX(1)},${toSvgY(1, plotRange)}`}
                className="bz-tool__linear"
              />
              {showProgress ? <path d={progressPath} className="bz-tool__progress" /> : null}
              <path d={timingPath} className="bz-tool__curve-path" />
              <line
                x1={toSvgX(0)}
                y1={toSvgY(0, plotRange)}
                x2={toSvgX(points[0])}
                y2={toSvgY(points[1], plotRange)}
                className="bz-tool__arm"
              />
              <line
                x1={toSvgX(1)}
                y1={toSvgY(1, plotRange)}
                x2={toSvgX(points[2])}
                y2={toSvgY(points[3], plotRange)}
                className="bz-tool__arm"
              />
              {[0, 2].map((index) => (
                <circle
                  key={index}
                  cx={toSvgX(points[index])}
                  cy={toSvgY(points[index + 1], plotRange)}
                  r={9}
                  className="bz-tool__handle"
                  role="slider"
                  tabIndex={0}
                  aria-label={t(`控制点 ${index === 0 ? "1" : "2"}`, `Control point ${index === 0 ? "1" : "2"}`)}
                  aria-valuetext={`${points[index]}, ${points[index + 1]}`}
                  onPointerDown={(event) => beginDrag(event, index)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onKeyDown={(event) => nudge(event, index)}
                />
              ))}
              <circle cx={toSvgX(0)} cy={toSvgY(0, plotRange)} r={5} className="bz-tool__endpoint" />
              <circle cx={toSvgX(1)} cy={toSvgY(1, plotRange)} r={5} className="bz-tool__endpoint" />
            </svg>
            <p className="local-tool__note">
              {t("拖动圆点调整两个控制点；选中圆点后可用方向键微调，Shift 加速。", "Drag the handles to move the two control points. Focus a handle and use arrow keys to fine-tune; hold Shift for larger steps.")}
            </p>
          </div>

          <div className="bz-tool__side">
            <div className="bz-tool__coords">
              {coordinateInputs.map(([label, index]) => (
                <Field key={label} label={label} htmlFor={`bz-${label}`}>
                  <Input
                    id={`bz-${label}`}
                    type="number"
                    step={0.01}
                    min={index === 0 || index === 2 ? 0 : Y_MIN}
                    max={index === 0 || index === 2 ? 1 : Y_MAX}
                    value={points[index]}
                    onChange={(e) => {
                      const value = Number(e.target.value);
                      if (Number.isFinite(value)) {
                        updatePoint(index, value);
                      }
                    }}
                  />
                </Field>
              ))}
            </div>

            <Field
              label={t("导入曲线", "Import curve")}
              hint={t("支持 ease-in 等关键字或 cubic-bezier(...) 写法", "Accepts keywords such as ease-in or cubic-bezier(...)")}
              htmlFor="bz-import"
            >
              <div className="bz-tool__import">
                <Input
                  id="bz-import"
                  value={importText}
                  placeholder="cubic-bezier(0.68, -0.55, 0.265, 1.55)"
                  onChange={(e) => {
                    setImportText(e.target.value);
                    setImportError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      applyImport();
                    }
                  }}
                />
                <Button variant="secondary" onClick={applyImport} disabled={!importText.trim()}>
                  {t("应用", "Apply")}
                </Button>
              </div>
            </Field>
            {importError ? <p role="status" className="local-tool__error">{importError}</p> : null}

            <div className="bz-tool__preview-settings">
              <Field label={t("时长（毫秒）", "Duration (ms)")} htmlFor="bz-duration">
                <Input
                  id="bz-duration"
                  type="number"
                  min={50}
                  max={20000}
                  step={50}
                  value={duration}
                  onChange={(e) => {
                    const value = Number(e.target.value);
                    setDuration(Number.isFinite(value) ? clamp(value, 50, 20000) : 800);
                  }}
                />
              </Field>
              <Field label={t("预览属性", "Preview property")} htmlFor="bz-property">
                <Select id="bz-property" value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
                  {PROPERTIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {english ? item.en : item.zh}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="button-row">
              <Button
                onClick={() => {
                  setPlaying(true);
                  setPlayKey((key) => key + 1);
                }}
              >
                <Play size={15} />
                {t("播放", "Play")}
              </Button>
              <Button
                variant={loop ? "primary" : "secondary"}
                onClick={() => {
                  setLoop((value) => !value);
                  setPlaying(true);
                }}
                aria-pressed={loop}
              >
                {t("循环对比", "Loop compare")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => setShowProgress((value) => !value)}
                aria-pressed={showProgress}
              >
                {t("进度曲线", "Progress curve")}
              </Button>
            </div>

            <div className={`bz-tool__stage bz-tool__stage--${propertyId}`} key={`${playKey}-${propertyId}-${loop}`}>
              <div className="bz-tool__track">
                <span className="bz-tool__track-label">linear</span>
                <span className="bz-tool__dot bz-tool__dot--linear" style={{ ...animationStyle, animationTimingFunction: "linear" }} />
              </div>
              <div className="bz-tool__track">
                <span className="bz-tool__track-label">{css.keyword || "cubic-bezier"}</span>
                <span className="bz-tool__dot" style={animationStyle} />
              </div>
            </div>
          </div>
        </div>

        <div className="local-tool__section">
          <h2>{t("生成的 CSS", "Generated CSS")}</h2>
          <pre className="bz-tool__code">{buildSnippet()}</pre>
          <div className="button-row">
            <Button onClick={copyCss}>
              <Copy size={15} />
              {t("复制 CSS", "Copy CSS")}
            </Button>
          </div>
          <p className="local-tool__note">
            {t(
              "曲线中横轴为时间、纵轴为进度；带颜色的细线是随时间变化的实际进度，虚线为 linear 对照。y 坐标可以超出 0–1 以产生回弹，x 坐标必须位于 0–1。",
              "The horizontal axis is time and the vertical axis is progress. The thin coloured line is the actual progress over time; the dashed line is linear for comparison. y may exceed 0–1 for overshoot, while x must stay within 0–1.",
            )}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
