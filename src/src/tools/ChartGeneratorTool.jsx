import { useMemo, useState } from "react";
import { ClipboardCopy, Download, FlaskConical, Image as ImageIcon } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadDataUrl, downloadTextFile } from "../lib/tool-utils";
import {
  CHART_DEMO_DATA,
  CHART_PALETTES,
  CHART_TYPES,
  chartErrorMessage,
  parseChartData,
  renderChartSvg,
  validateChartModel,
} from "../lib/chart-generator";
import "./local-tools.css";
import "./chart-generator.css";

const CHART_WIDTH = 720;
const CHART_HEIGHT = 420;

function svgToPngDataUrl(svgMarkup, scale = 2) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(CHART_WIDTH * scale);
      canvas.height = Math.round(CHART_HEIGHT * scale);
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(blobUrl);
      if (!context) {
        reject(new Error("Canvas is not available"));
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/png"));
    };

    image.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      reject(new Error("PNG export failed"));
    };

    image.src = blobUrl;
  });
}

export function ChartGeneratorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();

  const [type, setType] = useState("bar");
  const [dataText, setDataText] = useState(CHART_DEMO_DATA.bar);
  const [title, setTitle] = useState("");
  const [xLabel, setXLabel] = useState("");
  const [yLabel, setYLabel] = useState("");
  const [paletteId, setPaletteId] = useState("default");
  const [showLegend, setShowLegend] = useState(true);
  const [showValues, setShowValues] = useState(true);

  const parsed = useMemo(() => parseChartData(dataText), [dataText]);
  const errors = useMemo(() => {
    if (!parsed.ok) {
      return parsed.errors;
    }
    return validateChartModel(parsed, type);
  }, [parsed, type]);

  const svg = useMemo(() => {
    if (errors.length > 0) {
      return "";
    }
    return renderChartSvg(parsed, {
      type,
      title,
      xLabel,
      yLabel,
      paletteId,
      showLegend,
      showValues,
      language,
      width: CHART_WIDTH,
      height: CHART_HEIGHT,
    });
  }, [errors.length, parsed, type, title, xLabel, yLabel, paletteId, showLegend, showValues, language]);

  const previewUrl = useMemo(
    () => (svg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : ""),
    [svg],
  );

  async function copySvg() {
    if (!svg) {
      return;
    }
    try {
      await copyText(svg);
      toast(t("已复制 SVG 代码", "SVG markup copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  async function downloadPng() {
    if (!svg) {
      return;
    }
    try {
      const dataUrl = await svgToPngDataUrl(svg);
      downloadDataUrl(`chart-${type}.png`, dataUrl);
    } catch {
      toast(t("导出失败，请改用 SVG 下载。", "Export failed. Try downloading the SVG instead."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content chart-generator">
        <div className="chart-generator__types" role="tablist" aria-label={t("图表类型", "Chart type")}>
          {CHART_TYPES.map((item) => (
            <Button
              key={item.id}
              size="sm"
              role="tab"
              aria-selected={type === item.id}
              variant={type === item.id ? "primary" : "secondary"}
              onClick={() => setType(item.id)}
            >
              {english ? item.en : item.zh}
            </Button>
          ))}
        </div>

        <Field
          label={t("数据", "Data")}
          hint={t(
            "每行一条记录：首列是标签，其余列是数值。列之间用逗号、制表符或空格分隔；首行可以是表头。",
            "One record per line: the first column is the label, the rest are numbers. Separate columns with commas, tabs or spaces; the first row may be a header.",
          )}
          htmlFor="chart-data"
        >
          <Textarea
            id="chart-data"
            mono
            rows={8}
            value={dataText}
            onChange={(event) => setDataText(event.target.value)}
            aria-invalid={errors.length > 0}
            aria-describedby="chart-status"
          />
        </Field>

        <div className="local-tool__controls">
          <Field label={t("标题", "Title")} htmlFor="chart-title">
            <Input id="chart-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t("可选", "Optional")} />
          </Field>
          <Field label={t("横轴名称", "X axis label")} htmlFor="chart-x-label">
            <Input id="chart-x-label" value={xLabel} onChange={(event) => setXLabel(event.target.value)} placeholder={t("可选", "Optional")} />
          </Field>
          <Field label={t("纵轴名称", "Y axis label")} htmlFor="chart-y-label">
            <Input id="chart-y-label" value={yLabel} onChange={(event) => setYLabel(event.target.value)} placeholder={t("可选", "Optional")} />
          </Field>
        </div>

        <div className="chart-generator__options">
          <Field label={t("配色", "Palette")} htmlFor="chart-palette">
            <Select id="chart-palette" value={paletteId} onChange={(event) => setPaletteId(event.target.value)}>
              {CHART_PALETTES.map((palette) => (
                <option key={palette.id} value={palette.id}>
                  {english ? palette.en : palette.zh}
                </option>
              ))}
            </Select>
          </Field>
          <label className="chart-generator__check">
            <input type="checkbox" checked={showLegend} onChange={(event) => setShowLegend(event.target.checked)} />
            {t("显示图例", "Show legend")}
          </label>
          <label className="chart-generator__check">
            <input type="checkbox" checked={showValues} onChange={(event) => setShowValues(event.target.checked)} />
            {t("显示数值", "Show values")}
          </label>
        </div>

        <div className="button-row">
          <Button variant="outline" onClick={() => setDataText(CHART_DEMO_DATA[type])}>
            <FlaskConical size={16} />
            {t("示例数据", "Sample data")}
          </Button>
          <Button variant="ghost" onClick={() => setDataText("")}>
            {t("清空", "Clear")}
          </Button>
        </div>

        {errors.length > 0 ? (
          <ul id="chart-status" className="local-tool__error chart-generator__errors">
            {errors.slice(0, 4).map((error, index) => (
              <li key={`${error.code}-${error.line}-${index}`}>{chartErrorMessage(error, language)}</li>
            ))}
          </ul>
        ) : (
          <p id="chart-status" className="local-tool__note">
            {t(
              `已解析 ${parsed.rows.length} 行、${parsed.seriesCount} 个系列，图表在浏览器本地生成。`,
              `Parsed ${parsed.rows.length} rows and ${parsed.seriesCount} series. The chart is generated locally in your browser.`,
            )}
          </p>
        )}

        <div className="chart-generator__preview">
          {previewUrl ? (
            <img src={previewUrl} alt={t("生成的图表预览", "Generated chart preview")} width={CHART_WIDTH} height={CHART_HEIGHT} />
          ) : (
            <p className="local-tool__note">{t("修正数据后在此显示图表。", "The chart appears here once the data is valid.")}</p>
          )}
        </div>

        <div className="button-row">
          <Button disabled={!svg} onClick={downloadPng}>
            <ImageIcon size={16} />
            {t("下载 PNG", "Download PNG")}
          </Button>
          <Button
            variant="outline"
            disabled={!svg}
            onClick={() => downloadTextFile(`chart-${type}.svg`, svg, "image/svg+xml;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 SVG", "Download SVG")}
          </Button>
          <Button variant="outline" disabled={!svg} onClick={copySvg}>
            <ClipboardCopy size={16} />
            {t("复制 SVG", "Copy SVG")}
          </Button>
        </div>

        <p className="local-tool__note">
          {t(
            "数据只在本机解析与绘制，不会上传。饼图只使用第一列数值；散点图把前两列数值当作 x 与 y。",
            "Data is parsed and drawn on your device and never uploaded. Pie charts use the first numeric column only; scatter charts treat the first two numeric columns as x and y.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
