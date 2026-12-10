import { useMemo, useState } from "react";
import {
  BarChart3,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  LineChart,
  PieChart,
  Radar,
  ScatterChart,
} from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  CHART_EXAMPLES,
  CHART_PALETTES,
  buildChartModel,
  formatChartNumber,
  parseChartInput,
  renderChartSvgString,
} from "../lib/json-chart-studio";
import "./local-tools.css";
import "./json-chart-studio.css";

const CHART_TYPES = [
  { id: "bar", icon: BarChart3, label: { zh: "柱状图", en: "Bar" } },
  { id: "line", icon: LineChart, label: { zh: "折线图", en: "Line" } },
  { id: "pie", icon: PieChart, label: { zh: "饼图", en: "Pie" } },
  { id: "donut", icon: PieChart, label: { zh: "环形图", en: "Donut" } },
  { id: "radar", icon: Radar, label: { zh: "雷达图", en: "Radar" } },
  { id: "scatter", icon: ScatterChart, label: { zh: "散点图", en: "Scatter" } },
];

export function JsonChartStudioTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const langKey = language === "en" ? "en" : "zh";
  const toast = useToast();

  const [chartType, setChartType] = useState("bar");
  const [rawData, setRawData] = useState(CHART_EXAMPLES.bar.csv);
  const [title, setTitle] = useState(CHART_EXAMPLES.bar.title[langKey]);
  const [xLabel, setXLabel] = useState(CHART_EXAMPLES.bar.xLabel[langKey]);
  const [yLabel, setYLabel] = useState(CHART_EXAMPLES.bar.yLabel[langKey]);
  const [palette, setPalette] = useState("vibrant");
  const [showLegend, setShowLegend] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showValues, setShowValues] = useState(false);
  const [smooth, setSmooth] = useState(true);
  const [area, setArea] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [hoveredTip, setHoveredTip] = useState("");

  function switchChartType(nextType) {
    setChartType(nextType);
    setHoveredTip("");
  }

  function loadExampleForType(targetType = chartType) {
    const key = targetType === "donut" ? "pie" : targetType;
    const ex = CHART_EXAMPLES[key] || CHART_EXAMPLES.bar;
    setRawData(ex.csv);
    setTitle(ex.title[langKey]);
    setXLabel(ex.xLabel[langKey] || "");
    setYLabel(ex.yLabel[langKey] || "");
    setHoveredTip("");
  }

  const parsed = useMemo(() => {
    try {
      const data = parseChartInput(rawData);
      return { data, error: "" };
    } catch (err) {
      const code = err?.message;
      const msg =
        code === "EMPTY_DATA"
          ? t("请输入 CSV、TSV 或 JSON 数组数据。", "Enter CSV, TSV, or JSON array data.")
          : code === "INVALID_JSON" || code === "INVALID_JSON_ARRAY"
            ? t("JSON 格式需为非空对象数组，例如 [{\"类目\":\"A\",\"数值\":10}]。", "JSON must be a non-empty array of objects.")
            : code === "NEED_HEADER_AND_ROW"
              ? t("CSV/TSV 至少需要 1 行表头和 1 行数据。", "CSV/TSV needs at least 1 header row and 1 data row.")
              : code === "NEED_TWO_COLUMNS"
                ? t("至少需要 2 列（第 1 列为类目，第 2 列起为数值）。", "At least 2 columns are required (label + numeric series).")
                : t("数据列包含非数字内容，请检查逗号/制表符分隔格式。", "Numeric series contains an invalid number.");
      return { data: null, error: msg };
    }
  }, [rawData, language]);

  const model = useMemo(() => {
    if (!parsed.data) return null;
    return buildChartModel(parsed.data, {
      type: chartType,
      palette,
      title,
      xLabel,
      yLabel,
      showLegend,
      showGrid,
      showValues,
      smooth,
      area,
      stacked,
    });
  }, [parsed.data, chartType, palette, title, xLabel, yLabel, showLegend, showGrid, showValues, smooth, area, stacked]);

  const svgExportString = useMemo(() => {
    if (!model) return "";
    return renderChartSvgString(model);
  }, [model]);

  async function downloadPng() {
    if (!svgExportString || !model) return;
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = model.width * scale;
    canvas.height = model.height * scale;
    const ctx = canvas.getContext("2d");
    const blob = new Blob([svgExportString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = url;
      });
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (pngBlob) {
        const pngUrl = URL.createObjectURL(pngBlob);
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = `chart-${chartType}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        toast(t("已导出高清 PNG", "High-DPI PNG downloaded"), "success");
      }
    } catch {
      toast(t("导出 PNG 失败", "Failed to export PNG"), "error");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="chart-tool__types" role="tablist" aria-label={t("图表类型", "Chart types")}>
          {CHART_TYPES.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={chartType === item.id}
                className={`chart-tool__type-btn ${chartType === item.id ? "chart-tool__type-btn--active" : ""}`.trim()}
                onClick={() => switchChartType(item.id)}
              >
                <Icon size={15} />
                {item.label[langKey]}
              </button>
            );
          })}
        </div>

        <div className="chart-tool__layout">
          <div className="chart-tool__config">
            <Field label={t("图表标题", "Chart title")} htmlFor="chart-title">
              <Input
                id="chart-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("输入图表标题", "Enter chart title")}
              />
            </Field>

            <div className="chart-tool__options-grid">
              <Field label={t("配色主题", "Color palette")} htmlFor="chart-palette">
                <Select id="chart-palette" value={palette} onChange={(e) => setPalette(e.target.value)}>
                  {Object.entries(CHART_PALETTES).map(([id, item]) => (
                    <option key={id} value={id}>
                      {item.label[langKey]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("X 轴名称", "X-axis label")} htmlFor="chart-xlabel">
                <Input
                  id="chart-xlabel"
                  value={xLabel}
                  onChange={(e) => setXLabel(e.target.value)}
                  disabled={chartType === "pie" || chartType === "donut" || chartType === "radar"}
                />
              </Field>
            </div>

            <Field label={t("Y 轴名称", "Y-axis label")} htmlFor="chart-ylabel">
              <Input
                id="chart-ylabel"
                value={yLabel}
                onChange={(e) => setYLabel(e.target.value)}
                disabled={chartType === "pie" || chartType === "donut" || chartType === "radar"}
              />
            </Field>

            <div className="chart-tool__toggles">
              <label>
                <input type="checkbox" checked={showLegend} onChange={(e) => setShowLegend(e.target.checked)} />
                {t("显示图例", "Legend")}
              </label>
              <label>
                <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} />
                {t("网格线", "Grid")}
              </label>
              <label>
                <input type="checkbox" checked={showValues} onChange={(e) => setShowValues(e.target.checked)} />
                {t("数值标签", "Value labels")}
              </label>
              {chartType === "bar" ? (
                <label>
                  <input type="checkbox" checked={stacked} onChange={(e) => setStacked(e.target.checked)} />
                  {t("堆叠柱状", "Stacked")}
                </label>
              ) : null}
              {chartType === "line" ? (
                <>
                  <label>
                    <input type="checkbox" checked={smooth} onChange={(e) => setSmooth(e.target.checked)} />
                    {t("平滑曲线", "Smooth")}
                  </label>
                  <label>
                    <input type="checkbox" checked={area} onChange={(e) => setArea(e.target.checked)} />
                    {t("面积填充", "Area fill")}
                  </label>
                </>
              ) : null}
            </div>

            <Field
              label={t("图表数据（CSV / TSV 或 JSON 数组）", "Chart data (CSV / TSV or JSON array)")}
              htmlFor="chart-data-input"
            >
              <Textarea
                id="chart-data-input"
                mono
                rows={9}
                value={rawData}
                onChange={(e) => setRawData(e.target.value)}
                spellCheck={false}
                placeholder={t("第1列为类目，第2列起为数值序列", "First column as labels, remaining columns as numeric series")}
              />
            </Field>

            <div className="button-row">
              <Button type="button" variant="outline" size="sm" onClick={() => loadExampleForType(chartType)}>
                <FlaskConical size={15} />
                {t("当前图表示例", "Load example")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setRawData("")}>
                <Eraser size={15} />
                {t("清空", "Clear")}
              </Button>
            </div>
          </div>

          <div className="chart-tool__config">
            {parsed.error ? (
              <p role="status" className="local-tool__error">
                {parsed.error}
              </p>
            ) : null}

            {model ? (
              <>
                <div className="chart-tool__canvas-wrap">
                  <svg
                    className="chart-tool__svg"
                    viewBox={`0 0 ${model.width} ${model.height}`}
                    role="img"
                    aria-label={title || t("生成的图表预览", "Generated chart preview")}
                  >
                    <rect width={model.width} height={model.height} fill="var(--surface)" rx="12" />
                    {model.title ? (
                      <text
                        x={model.width / 2}
                        y="30"
                        textAnchor="middle"
                        fontSize="16"
                        fontWeight="600"
                        fill="var(--text)"
                      >
                        {model.title}
                      </text>
                    ) : null}

                    {(model.type === "pie" || model.type === "donut") && (
                      <>
                        {model.slices.map((s, idx) => (
                          <g
                            key={idx}
                            onMouseEnter={() => setHoveredTip(`${s.label}: ${s.value} (${s.percent}%)`)}
                            onMouseLeave={() => setHoveredTip("")}
                          >
                            <path d={s.d} fill={s.color} stroke="var(--surface)" strokeWidth="2" />
                            {s.showSliceText ? (
                              <text
                                x={s.lx}
                                y={s.ly}
                                textAnchor="middle"
                                dominantBaseline="central"
                                fontSize="11"
                                fontWeight="600"
                                fill="#ffffff"
                              >
                                {s.percent}%
                              </text>
                            ) : null}
                          </g>
                        ))}
                        {model.type === "donut" ? (
                          <text
                            x={model.cx}
                            y={model.cy}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize="18"
                            fontWeight="700"
                            fill="var(--text)"
                          >
                            {formatChartNumber(model.donutTotal)}
                          </text>
                        ) : null}
                      </>
                    )}

                    {model.type === "radar" && model.radar && (
                      <>
                        {model.radar.ringPolygons.map((ring, idx) => (
                          <polygon
                            key={idx}
                            points={ring.points}
                            fill="none"
                            stroke="var(--border-strong)"
                            strokeWidth="1"
                          />
                        ))}
                        {model.radar.axes.map((ax, idx) => (
                          <g key={idx}>
                            <line
                              x1={model.radar.cx}
                              y1={model.radar.cy}
                              x2={ax.x2}
                              y2={ax.y2}
                              stroke="var(--border-strong)"
                              strokeWidth="1"
                            />
                            <text
                              x={ax.lx}
                              y={ax.ly}
                              textAnchor={ax.anchor}
                              dominantBaseline="central"
                              fontSize="11"
                              fill="var(--text-muted)"
                            >
                              {ax.label}
                            </text>
                          </g>
                        ))}
                        {model.radar.polygons.map((poly, idx) => (
                          <g key={idx}>
                            <polygon
                              points={poly.pointsAttr}
                              fill={poly.color}
                              fillOpacity="0.22"
                              stroke={poly.color}
                              strokeWidth="2"
                            />
                            {poly.pts.map((p, pIdx) => (
                              <circle
                                key={pIdx}
                                cx={p.x}
                                cy={p.y}
                                r="4"
                                fill={poly.color}
                                onMouseEnter={() => setHoveredTip(`${p.seriesName} · ${p.category}: ${p.value}`)}
                                onMouseLeave={() => setHoveredTip("")}
                              />
                            ))}
                          </g>
                        ))}
                      </>
                    )}

                    {model.type !== "pie" && model.type !== "donut" && model.type !== "radar" && (
                      <>
                        {model.showGrid &&
                          model.gridLines.map((g, idx) => (
                            <line
                              key={idx}
                              x1={model.pad.left}
                              y1={g.y}
                              x2={model.pad.left + model.plotW}
                              y2={g.y}
                              stroke="var(--border)"
                              strokeWidth="1"
                              strokeDasharray={g.isZero ? undefined : "4 4"}
                            />
                          ))}
                        {model.gridLines.map((g, idx) => (
                          <text
                            key={idx}
                            x={model.pad.left - 8}
                            y={g.y}
                            textAnchor="end"
                            dominantBaseline="central"
                            fontSize="11"
                            fill="var(--text-muted)"
                          >
                            {g.value}
                          </text>
                        ))}
                        {model.xTicks.map((x, idx) => (
                          <text
                            key={idx}
                            x={x.x}
                            y={model.pad.top + model.plotH + 18}
                            textAnchor="middle"
                            fontSize="11"
                            fill="var(--text-muted)"
                          >
                            {x.label}
                          </text>
                        ))}
                        {model.xLabel ? (
                          <text
                            x={model.pad.left + model.plotW / 2}
                            y={model.pad.top + model.plotH + 38}
                            textAnchor="middle"
                            fontSize="12"
                            fill="var(--text-muted)"
                          >
                            {model.xLabel}
                          </text>
                        ) : null}
                        {model.yLabel ? (
                          <text
                            x="18"
                            y={model.pad.top + model.plotH / 2}
                            textAnchor="middle"
                            fontSize="12"
                            fill="var(--text-muted)"
                            transform={`rotate(-90 18 ${model.pad.top + model.plotH / 2})`}
                          >
                            {model.yLabel}
                          </text>
                        ) : null}
                        {model.bars.map((b, idx) => (
                          <g
                            key={idx}
                            onMouseEnter={() => setHoveredTip(`${b.seriesName} · ${b.category}: ${b.value}`)}
                            onMouseLeave={() => setHoveredTip("")}
                          >
                            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.color} rx="3" />
                            {model.showValues ? (
                              <text
                                x={b.x + b.w / 2}
                                y={b.y - 5}
                                textAnchor="middle"
                                fontSize="10"
                                fill="var(--text)"
                              >
                                {formatChartNumber(b.value)}
                              </text>
                            ) : null}
                          </g>
                        ))}
                        {model.areas.map((a, idx) => (
                          <path key={idx} d={a.d} fill={a.color} fillOpacity="0.16" />
                        ))}
                        {model.lines.map((l, idx) => (
                          <path
                            key={idx}
                            d={l.d}
                            fill="none"
                            stroke={l.color}
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        ))}
                        {model.points.map((p, idx) => (
                          <g
                            key={idx}
                            onMouseEnter={() => setHoveredTip(`${p.seriesName} · ${p.category}: ${p.value}`)}
                            onMouseLeave={() => setHoveredTip("")}
                          >
                            <circle cx={p.x} cy={p.y} r="4.5" fill={p.color} stroke="var(--surface)" strokeWidth="1.5" />
                            {model.showValues && model.type !== "scatter" ? (
                              <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize="10" fill="var(--text)">
                                {formatChartNumber(p.value)}
                              </text>
                            ) : null}
                          </g>
                        ))}
                      </>
                    )}

                    {model.showLegend && model.legendItems.length > 0 ? (
                      <g>
                        {(() => {
                          const itemW = Math.min(140, (model.width - 40) / model.legendItems.length);
                          const totalW = itemW * model.legendItems.length;
                          const startX = (model.width - totalW) / 2;
                          const ly = model.height - 18;
                          return model.legendItems.map((item, idx) => {
                            const ix = startX + idx * itemW;
                            return (
                              <g key={idx}>
                                <rect x={ix} y={ly - 9} width="10" height="10" rx="2" fill={item.color} />
                                <text x={ix + 15} y={ly} fontSize="11" fill="var(--text-muted)">
                                  {item.label.slice(0, 16)}
                                </text>
                              </g>
                            );
                          });
                        })()}
                      </g>
                    ) : null}
                  </svg>
                  <div className="chart-tool__tooltip" aria-live="polite">
                    {hoveredTip || t("鼠标悬停图表数据点可查看数值详情。", "Hover over chart elements to inspect values.")}
                  </div>
                </div>

                <div className="button-row">
                  <Button type="button" onClick={downloadPng}>
                    <Download size={16} />
                    {t("导出高清 PNG", "Download PNG")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => downloadTextFile(`chart-${chartType}.svg`, svgExportString, "image/svg+xml;charset=utf-8")}
                  >
                    <Download size={16} />
                    {t("导出矢量 SVG", "Download SVG")}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      copyText(svgExportString)
                        .then(() => toast(t("已复制 SVG 源码", "SVG code copied"), "success"))
                        .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                    }
                  >
                    <Copy size={16} />
                    {t("复制 SVG", "Copy SVG")}
                  </Button>
                </div>
              </>
            ) : null}
          </div>
        </div>

        <p className="local-tool__note">
          {t(
            "所有数据解析与 SVG/PNG 渲染均在浏览器本地完成，业务数据不会离开你的设备。",
            "All parsing and SVG/PNG rendering happen locally in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
