import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Sparkles, Wand2 } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { downloadDataUrl } from "../lib/tool-utils";
import {
  INK_COLOR_PRESETS,
  estimatePaperThreshold,
  extractSignaturePixels,
  findSignatureBounds,
} from "../lib/signature-extractor";
import "./local-tools.css";
import "./bejson-batch8.css";

function createDemoSignatureDataUrl() {
  const c = document.createElement("canvas");
  c.width = 680;
  c.height = 280;
  const ctx = c.getContext("2d");
  // Simulate slightly warm-toned photo paper background
  const grad = ctx.createLinearGradient(0, 0, 680, 280);
  grad.addColorStop(0, "#f5f2eb");
  grad.addColorStop(1, "#e7e2d7");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 680, 280);

  // Subtle paper shadow
  ctx.fillStyle = "rgba(180, 170, 150, 0.08)";
  ctx.fillRect(0, 0, 680, 280);

  // Draw realistic cursive pen strokes
  ctx.strokeStyle = "#1f2937";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(110, 170);
  ctx.bezierCurveTo(130, 75, 200, 65, 195, 145);
  ctx.bezierCurveTo(190, 205, 240, 190, 275, 120);
  ctx.bezierCurveTo(300, 75, 310, 190, 355, 145);
  ctx.bezierCurveTo(385, 115, 415, 185, 455, 130);
  ctx.bezierCurveTo(485, 90, 520, 165, 570, 138);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(145, 208);
  ctx.quadraticCurveTo(340, 185, 545, 196);
  ctx.stroke();

  return c.toDataURL("image/png");
}

export function SignatureExtractorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);
  const previewCanvasRef = useRef(null);

  const [sourceData, setSourceData] = useState(null); // { imageData, width, height, name }
  const [threshold, setThreshold] = useState(185);
  const [feather, setFeather] = useState(26);
  const [strength, setStrength] = useState(1.3);
  const [inkPreset, setInkPreset] = useState("black");
  const [customInkHex, setCustomInkHex] = useState("#111827");
  const [autoCrop, setAutoCrop] = useState(true);
  const [cropPadding, setCropPadding] = useState(20);
  const [backdrop, setBackdrop] = useState("checker");
  const [stats, setStats] = useState({ width: 0, height: 0, coverage: 0 });

  function loadImageFromSrc(src, name) {
    const img = new Image();
    img.onload = () => {
      const maxDim = 2200;
      let w = img.naturalWidth;
      let h = img.naturalHeight;
      if (Math.max(w, h) > maxDim) {
        const s = maxDim / Math.max(w, h);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const ctx = off.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      const suggestedThreshold = estimatePaperThreshold(imageData.data, w, h);
      setThreshold(suggestedThreshold);
      setSourceData({ imageData, width: w, height: h, name });
    };
    img.src = src;
  }

  useEffect(() => {
    loadImageFromSrc(createDemoSignatureDataUrl(), "demo-signature.png");
  }, []);

  useEffect(() => {
    if (!sourceData || !previewCanvasRef.current) return;
    const presetObj = INK_COLOR_PRESETS.find((p) => p.id === inkPreset);
    const keepOriginalColor = inkPreset === "original";
    const inkHex = inkPreset === "custom" ? customInkHex : presetObj?.hex || "#111827";

    const extracted = extractSignaturePixels(sourceData.imageData.data, sourceData.width, sourceData.height, {
      threshold,
      feather,
      strength,
      inkHex,
      keepOriginalColor,
    });

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = sourceData.width;
    fullCanvas.height = sourceData.height;
    const fullCtx = fullCanvas.getContext("2d");
    const outImgData = fullCtx.createImageData(sourceData.width, sourceData.height);
    outImgData.data.set(extracted.rgba);
    fullCtx.putImageData(outImgData, 0, 0);

    const bounds = autoCrop
      ? findSignatureBounds(extracted.rgba, sourceData.width, sourceData.height, cropPadding)
      : { x: 0, y: 0, width: sourceData.width, height: sourceData.height, empty: false };

    const outCanvas = previewCanvasRef.current;
    outCanvas.width = bounds.width;
    outCanvas.height = bounds.height;
    const outCtx = outCanvas.getContext("2d");
    outCtx.clearRect(0, 0, bounds.width, bounds.height);
    outCtx.drawImage(fullCanvas, bounds.x, bounds.y, bounds.width, bounds.height, 0, 0, bounds.width, bounds.height);

    setStats({ width: bounds.width, height: bounds.height, coverage: extracted.inkCoveragePercent });
  }, [sourceData, threshold, feather, strength, inkPreset, customInkHex, autoCrop, cropPadding]);

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      toast(t("请选择有效的签名照片（JPG/PNG/WebP）。", "Please select a valid image file."), "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => loadImageFromSrc(reader.result, file.name);
    reader.readAsDataURL(file);
  }

  function handleAutoThreshold() {
    if (!sourceData) return;
    const suggested = estimatePaperThreshold(sourceData.imageData.data, sourceData.width, sourceData.height);
    setThreshold(suggested);
    toast(t(`已自动校准纸张阈值：${suggested}`, `Auto-calibrated threshold: ${suggested}`), "success");
  }

  function handleDownload() {
    if (!previewCanvasRef.current || !sourceData) return;
    const base = sourceData.name.replace(/\.[^.]+$/, "") || "signature";
    downloadDataUrl(`${base}-transparent.png`, previewCanvasRef.current.toDataURL("image/png"));
    toast(t("已导出透明背景 PNG 签名", "Exported transparent PNG signature"), "success");
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-actions">
          <Button onClick={() => fileRef.current?.click()}>
            <FileUp size={15} />
            {t("上传手写签名照片", "Upload Signature Photo")}
          </Button>
          <Button variant="secondary" onClick={handleAutoThreshold} disabled={!sourceData}>
            <Wand2 size={15} />
            {t("自动去纸底校准", "Auto Paper Threshold")}
          </Button>
          <Button variant="secondary" onClick={() => loadImageFromSrc(createDemoSignatureDataUrl(), "demo-signature.png")}>
            <Sparkles size={15} />
            {t("加载示例签名", "Load Demo")}
          </Button>
          <Button onClick={handleDownload} disabled={!sourceData}>
            <Download size={15} />
            {t("导出透明 PNG", "Export Transparent PNG")}
          </Button>
          {stats.width > 0 && (
            <Badge>{stats.width} × {stats.height} px · {t("笔迹占比", "Ink")} {stats.coverage}%</Badge>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <div className="b8-grid-2 b8-grid-2--sidebar">
          <div className="b8-panel">
            <Field label={t(`去底亮度阈值：${threshold}`, `Paper Removal Threshold: ${threshold}`)} hint={t("调高保留更多浅笔迹，调低去除纸面阴影", "Higher keeps lighter strokes; lower removes paper shadow")}>
              <div className="b8-range-row">
                <input type="range" min="40" max="245" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>{threshold}</span>
              </div>
            </Field>

            <Field label={t(`边缘羽化平滑度：${feather}`, `Edge Anti-Alias Feather: ${feather}`)}>
              <div className="b8-range-row">
                <input type="range" min="0" max="80" value={feather} onChange={(e) => setFeather(Number(e.target.value))} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>{feather}</span>
              </div>
            </Field>

            <Field label={t(`笔迹加深力度：${strength.toFixed(1)}×`, `Stroke Darkness Boost: ${strength.toFixed(1)}×`)}>
              <div className="b8-range-row">
                <input type="range" min="0.6" max="2.5" step="0.1" value={strength} onChange={(e) => setStrength(Number(e.target.value))} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem" }}>{strength.toFixed(1)}×</span>
              </div>
            </Field>

            <Field label={t("笔迹墨水重着色", "Ink Recolor")}>
              <div className="b8-pills">
                {INK_COLOR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`b8-pill ${inkPreset === p.id ? "b8-tab--active" : ""}`}
                    onClick={() => setInkPreset(p.id)}
                  >
                    {language === "en" ? p.en : p.zh}
                  </button>
                ))}
                <button
                  type="button"
                  className={`b8-pill ${inkPreset === "custom" ? "b8-tab--active" : ""}`}
                  onClick={() => setInkPreset("custom")}
                >
                  {t("自定义色", "Custom")}
                </button>
              </div>
            </Field>

            {inkPreset === "custom" && (
              <Field label={t("选择自定义墨水颜色", "Pick Custom Ink Color")}>
                <Input type="color" value={customInkHex} onChange={(e) => setCustomInkHex(e.target.value)} style={{ height: 38 }} />
              </Field>
            )}

            <div className="b8-checkbox-row">
              <label className="b8-checkbox">
                <input type="checkbox" checked={autoCrop} onChange={(e) => setAutoCrop(e.target.checked)} />
                {t("自动裁切多余透明白边", "Auto-crop transparent margins")}
              </label>
            </div>

            {autoCrop && (
              <Field label={t(`裁切留白边距：${cropPadding} px`, `Crop Padding: ${cropPadding} px`)}>
                <input type="range" min="0" max="80" value={cropPadding} onChange={(e) => setCropPadding(Number(e.target.value))} />
              </Field>
            )}
          </div>

          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{t("透明电子签名预览（可直接插入 Word / PDF 合同）", "Transparent Signature Preview")}</h3>
              <div className="b8-pills">
                {[
                  { id: "checker", zh: "透明棋盘格", en: "Checker" },
                  { id: "light", zh: "合同白纸", en: "Paper" },
                  { id: "dark", zh: "深色背景", en: "Dark" },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    className={`b8-pill ${backdrop === bg.id ? "b8-tab--active" : ""}`}
                    onClick={() => setBackdrop(bg.id)}
                  >
                    {language === "en" ? bg.en : bg.zh}
                  </button>
                ))}
              </div>
            </div>
            <div className={`b8-checkerboard ${backdrop === "light" ? "b8-checkerboard--light" : backdrop === "dark" ? "b8-checkerboard--dark" : ""}`}>
              <canvas ref={previewCanvasRef} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
