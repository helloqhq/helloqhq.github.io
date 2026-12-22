import { useEffect, useMemo, useRef, useState } from "react";
import { Code2, Copy, Download, ImageDown, Sparkles, Upload, ZoomIn, ZoomOut } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  SVG_TEMPLATES,
  buildSvgDataUris,
  convertSvgToReactJsx,
  ensureSvgXmlns,
  formatSvgCode,
  inspectSvg,
  replaceSvgColor,
  sanitizeSvgCode,
  updateSvgDimensions,
} from "../lib/svg-editor";
import "./local-tools.css";
import "./svg-editor.css";

const MAX_SVG_FILE_BYTES = 2 * 1024 * 1024;

export function SvgEditorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [svgCode, setSvgCode] = useState(SVG_TEMPLATES[0].code);
  const [zoom, setZoom] = useState(100);
  const [canvasBg, setCanvasBg] = useState("checker");
  const [showOutline, setShowOutline] = useState(true);
  const [exportScale, setExportScale] = useState(2);
  const [exportFormat, setExportFormat] = useState("png");
  const [exportTab, setExportTab] = useState("datauri");
  const [componentName, setComponentName] = useState("CustomIcon");
  const [exporting, setExporting] = useState(false);

  const sanitizedSvg = useMemo(() => sanitizeSvgCode(svgCode), [svgCode]);
  const info = useMemo(() => inspectSvg(sanitizedSvg), [sanitizedSvg]);
  const dataUris = useMemo(() => (info.valid ? buildSvgDataUris(sanitizedSvg) : { utf8: "", base64: "", cssBackground: "" }), [info.valid, sanitizedSvg]);
  const reactCode = useMemo(() => (info.valid ? convertSvgToReactJsx(sanitizedSvg, componentName) : ""), [info.valid, sanitizedSvg, componentName]);

  const [previewBlobUrl, setPreviewBlobUrl] = useState("");
  useEffect(() => {
    if (!info.valid) {
      setPreviewBlobUrl("");
      return undefined;
    }
    const ready = ensureSvgXmlns(sanitizedSvg);
    const blob = new Blob([ready], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    setPreviewBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [info.valid, sanitizedSvg]);

  async function handleCopy(text, label) {
    if (!text) return;
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function handleFormat() {
    if (!svgCode.trim()) return;
    setSvgCode(formatSvgCode(svgCode, 2));
    toast(t("已格式化 SVG 源码", "SVG formatted"), "success");
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_SVG_FILE_BYTES) {
      toast(t("SVG 文件不能超过 2 MB。", "SVG file exceeds 2 MB limit."), "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      setSvgCode(content);
      toast(t(`已载入 ${file.name}`, `Loaded ${file.name}`), "success");
    };
    reader.onerror = () => {
      toast(t("文件读取失败。", "Failed to read file."), "error");
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function handleDimensionUpdate(dimKey, rawVal) {
    const num = Math.max(1, Math.min(8192, Math.round(Number(rawVal) || 0)));
    if (!num) return;
    setSvgCode((prev) => updateSvgDimensions(prev, { [dimKey]: num }));
  }

  function handleColorSwap(oldHex, nextHex) {
    setSvgCode((prev) => replaceSvgColor(prev, oldHex, nextHex));
  }

  function handleDownloadSvg() {
    if (!info.valid) return;
    downloadTextFile("graphic.svg", ensureSvgXmlns(sanitizedSvg), "image/svg+xml;charset=utf-8");
    toast(t("已下载 graphic.svg", "Downloaded graphic.svg"), "success");
  }

  function handleExportRaster() {
    if (!info.valid || exporting) return;
    const width = Math.max(1, Math.min(4096, Math.round((info.width || 256) * exportScale)));
    const height = Math.max(1, Math.min(4096, Math.round((info.height || 256) * exportScale)));
    const ready = ensureSvgXmlns(sanitizedSvg);
    const blob = new Blob([ready], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    setExporting(true);

    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (exportFormat === "jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = exportFormat === "webp" ? "image/webp" : exportFormat === "jpeg" ? "image/jpeg" : "image/png";
        canvas.toBlob(
          (outBlob) => {
            URL.revokeObjectURL(url);
            setExporting(false);
            if (!outBlob) {
              toast(t("栅格导出失败。", "Raster export failed."), "error");
              return;
            }
            const dlUrl = URL.createObjectURL(outBlob);
            const a = document.createElement("a");
            a.href = dlUrl;
            a.download = `graphic-${width}x${height}.${exportFormat === "jpeg" ? "jpg" : exportFormat}`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(dlUrl), 1000);
            toast(t(`已导出 ${width}×${height} ${exportFormat.toUpperCase()}`, `Exported ${width}×${height} ${exportFormat.toUpperCase()}`), "success");
          },
          mime,
          0.95,
        );
      } catch {
        URL.revokeObjectURL(url);
        setExporting(false);
        toast(t("导出图片时发生错误。", "Failed to rasterize SVG."), "error");
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setExporting(false);
      toast(t("SVG 渲染失败，请检查语法。", "Failed to render SVG. Check syntax."), "error");
    };
    img.src = url;
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="svg-editor__toolbar">
          <div className="svg-editor__templates">
            {SVG_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="svg-editor__template-btn"
                onClick={() => setSvgCode(tpl.code)}
              >
                {language === "en" ? tpl.en : tpl.zh}
              </button>
            ))}
          </div>
          <div className="svg-editor__top-actions">
            <input
              ref={fileInputRef}
              type="file"
              accept=".svg,image/svg+xml"
              className="svg-editor__file-input"
              onChange={handleFileChange}
            />
            <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Upload size={14} />
              {t("打开 .svg", "Open .svg")}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleFormat}>
              <Sparkles size={14} />
              {t("格式化", "Format")}
            </Button>
            <Button variant="primary" size="sm" onClick={handleDownloadSvg} disabled={!info.valid}>
              <Download size={14} />
              {t("下载 SVG", "Download SVG")}
            </Button>
          </div>
        </div>

        <div className="svg-editor__workspace">
          <div className="svg-editor__code-pane">
            <Field
              label={t("SVG 源码编辑器", "SVG Source Code")}
              hint={t(`${info.byteLength} 字节 · ${info.elementCount} 个图形元素`, `${info.byteLength} bytes · ${info.elementCount} shapes`)}
            >
              <Textarea
                mono
                size="lg"
                className="svg-editor__textarea"
                value={svgCode}
                onChange={(e) => setSvgCode(e.target.value)}
                spellCheck={false}
                placeholder="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>...</svg>"
              />
            </Field>

            {info.valid && info.colors.length > 0 ? (
              <div className="svg-editor__palette-bar">
                <span className="svg-editor__palette-label">
                  {t("提取配色（点击实时替换）", "Detected Colors (Click to Replace)")}
                </span>
                <div className="svg-editor__swatches">
                  {info.colors.map((hex) => (
                    <label key={hex} className="svg-editor__swatch" title={t(`替换 ${hex}`, `Replace ${hex}`)}>
                      <input
                        type="color"
                        value={hex}
                        onChange={(e) => handleColorSwap(hex, e.target.value)}
                      />
                      <span className="svg-editor__swatch-dot" style={{ backgroundColor: hex }} />
                      <code>{hex}</code>
                    </label>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="svg-editor__preview-pane">
            <div className="svg-editor__preview-bar">
              <div className="svg-editor__bg-switcher">
                {[
                  { id: "checker", zh: "透明", en: "Checker" },
                  { id: "light", zh: "浅色", en: "Light" },
                  { id: "dark", zh: "深色", en: "Dark" },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    className={`svg-editor__mini-btn ${canvasBg === bg.id ? "svg-editor__mini-btn--active" : ""}`}
                    onClick={() => setCanvasBg(bg.id)}
                  >
                    {language === "en" ? bg.en : bg.zh}
                  </button>
                ))}
                <button
                  type="button"
                  className={`svg-editor__mini-btn ${showOutline ? "svg-editor__mini-btn--active" : ""}`}
                  onClick={() => setShowOutline((v) => !v)}
                >
                  {t("边界框", "Bounds")}
                </button>
              </div>
              <div className="svg-editor__zoom">
                <button type="button" className="svg-editor__mini-btn" onClick={() => setZoom((z) => Math.max(25, z - 25))} aria-label={t("缩小", "Zoom out")}>
                  <ZoomOut size={14} />
                </button>
                <span className="svg-editor__zoom-val">{zoom}%</span>
                <button type="button" className="svg-editor__mini-btn" onClick={() => setZoom((z) => Math.min(400, z + 25))} aria-label={t("放大", "Zoom in")}>
                  <ZoomIn size={14} />
                </button>
                <button type="button" className="svg-editor__mini-btn" onClick={() => setZoom(100)}>
                  1:1
                </button>
              </div>
            </div>

            <div className={`svg-editor__stage svg-editor__stage--${canvasBg}`}>
              {info.valid && previewBlobUrl ? (
                <div
                  className={`svg-editor__canvas-frame ${showOutline ? "svg-editor__canvas-frame--outlined" : ""}`}
                  style={{ transform: `scale(${zoom / 100})` }}
                >
                  <img
                    src={previewBlobUrl}
                    alt={t("SVG 实时预览", "Live SVG preview")}
                    width={info.width || undefined}
                    height={info.height || undefined}
                    className="svg-editor__img"
                  />
                </div>
              ) : (
                <p className="local-tool__error">
                  {t("未检测到有效的 <svg>...</svg> 根节点，请检查源码。", "Invalid SVG: missing <svg>...</svg> root element.")}
                </p>
              )}
            </div>

            <div className="svg-editor__meta-row">
              <Badge>{t(`尺寸 ${info.width} × ${info.height} px`, `Size ${info.width} × ${info.height} px`)}</Badge>
              {info.viewBox ? <Badge>{`viewBox="${info.viewBox}"`}</Badge> : null}
              <div className="svg-editor__dim-inputs">
                <label>
                  W
                  <Input
                    mono
                    type="number"
                    min="1"
                    max="4096"
                    value={info.width || ""}
                    onChange={(e) => handleDimensionUpdate("width", e.target.value)}
                  />
                </label>
                <label>
                  H
                  <Input
                    mono
                    type="number"
                    min="1"
                    max="4096"
                    value={info.height || ""}
                    onChange={(e) => handleDimensionUpdate("height", e.target.value)}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <section className="local-tool__section">
          <div className="svg-editor__export-head">
            <h3>{t("多格式导出（PNG / WebP / Data URI / React JSX）", "Export (PNG / WebP / Data URI / React JSX)")}</h3>
            <div className="svg-editor__raster-controls">
              <Select value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
                <option value="png">PNG ({t("透明背景", "Transparent")})</option>
                <option value="webp">WebP</option>
                <option value="jpeg">JPEG ({t("白底", "White BG")})</option>
              </Select>
              <Select value={exportScale} onChange={(e) => setExportScale(Number(e.target.value))}>
                <option value={1}>1x ({info.width}×{info.height})</option>
                <option value={2}>2x ({info.width * 2}×{info.height * 2})</option>
                <option value={3}>3x ({info.width * 3}×{info.height * 3})</option>
                <option value={4}>4x ({info.width * 4}×{info.height * 4})</option>
              </Select>
              <Button variant="primary" size="sm" onClick={handleExportRaster} disabled={!info.valid || exporting}>
                <ImageDown size={14} />
                {exporting ? t("导出中...", "Exporting...") : t(`导出 ${exportFormat.toUpperCase()}`, `Export ${exportFormat.toUpperCase()}`)}
              </Button>
            </div>
          </div>

          <div className="svg-editor__export-tabs">
            <button
              type="button"
              className={`svg-editor__mini-btn ${exportTab === "datauri" ? "svg-editor__mini-btn--active" : ""}`}
              onClick={() => setExportTab("datauri")}
            >
              CSS Data URI (UTF-8 / Base64)
            </button>
            <button
              type="button"
              className={`svg-editor__mini-btn ${exportTab === "jsx" ? "svg-editor__mini-btn--active" : ""}`}
              onClick={() => setExportTab("jsx")}
            >
              <Code2 size={13} />
              React JSX {t("组件", "Component")}
            </button>
          </div>

          {exportTab === "datauri" ? (
            <div className="svg-editor__uri-grid">
              <Field label="CSS background-image (UTF-8)">
                <div className="svg-editor__copy-row">
                  <Input mono readOnly value={dataUris.cssBackground} />
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(dataUris.cssBackground, "CSS Data URI")}>
                    <Copy size={14} />
                  </Button>
                </div>
              </Field>
              <Field label="Base64 Data URI">
                <div className="svg-editor__copy-row">
                  <Input mono readOnly value={dataUris.base64} />
                  <Button variant="secondary" size="sm" onClick={() => handleCopy(dataUris.base64, "Base64 URI")}>
                    <Copy size={14} />
                  </Button>
                </div>
              </Field>
            </div>
          ) : (
            <div className="svg-editor__jsx-box">
              <div className="svg-editor__jsx-bar">
                <Field label={t("组件名称", "Component Name")}>
                  <Input mono value={componentName} onChange={(e) => setComponentName(e.target.value)} />
                </Field>
                <Button variant="secondary" size="sm" onClick={() => handleCopy(reactCode, "React JSX")}>
                  <Copy size={14} />
                  {t("复制 JSX 组件", "Copy JSX")}
                </Button>
              </div>
              <Textarea mono readOnly value={reactCode} className="svg-editor__jsx-code" />
            </div>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
