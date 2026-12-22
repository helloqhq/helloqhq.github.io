import { useEffect, useRef, useState } from "react";
import { Download, FileUp, Sparkles } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import { downloadDataUrl } from "../lib/tool-utils";
import {
  SHAPE_MODES,
  renderRoundedImage,
} from "../lib/image-rounded-corners";
import "./local-tools.css";
import "./bejson-batch8.css";

function createDemoImage() {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 480;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 640, 480);
  grad.addColorStop(0, "#1d4ed8");
  grad.addColorStop(0.5, "#7c3aed");
  grad.addColorStop(1, "#ec4899");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 480);

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.arc(520, 110, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(130, 390, 95, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("UTool Avatar", 320, 220);
  ctx.font = "22px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.fillText("Rounded Corners & Squircle", 320, 275);
  return c.toDataURL("image/png");
}

export function ImageRoundedCornersTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);
  const canvasRef = useRef(null);

  const [sourceImg, setSourceImg] = useState(null);
  const [fileName, setFileName] = useState("demo-avatar.png");
  const [shape, setShape] = useState("rounded");
  const [lockCorners, setLockCorners] = useState(true);
  const [radii, setRadii] = useState({ tl: 48, tr: 48, br: 48, bl: 48 });
  const [forceSquare, setForceSquare] = useState(false);
  const [borderWidth, setBorderWidth] = useState(0);
  const [borderColor, setBorderColor] = useState("#ffffff");
  const [exportFormat, setExportFormat] = useState("image/png");
  const [backdrop, setBackdrop] = useState("checker");
  const [outputDims, setOutputDims] = useState({ width: 0, height: 0 });

  function loadImageFromSrc(src, name) {
    const img = new Image();
    img.onload = () => {
      setSourceImg(img);
      setFileName(name);
    };
    img.src = src;
  }

  useEffect(() => {
    loadImageFromSrc(createDemoImage(), "demo-avatar.png");
  }, []);

  useEffect(() => {
    if (!sourceImg || !canvasRef.current) return;
    const dims = renderRoundedImage(canvasRef.current, sourceImg, {
      shape,
      radii,
      forceSquare,
      borderWidth,
      borderColor,
      bgColor: exportFormat === "image/jpeg" ? "#ffffff" : "transparent",
    });
    setOutputDims(dims);
  }, [sourceImg, shape, radii, forceSquare, borderWidth, borderColor, exportFormat]);

  function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      toast(t("请选择有效的图片文件。", "Please choose a valid image file."), "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => loadImageFromSrc(reader.result, file.name);
    reader.readAsDataURL(file);
  }

  function updateRadius(corner, value) {
    const num = Math.max(0, Number(value) || 0);
    if (lockCorners) {
      setRadii({ tl: num, tr: num, br: num, bl: num });
    } else {
      setRadii((prev) => ({ ...prev, [corner]: num }));
    }
  }

  function handleExport() {
    if (!canvasRef.current || !sourceImg) return;
    const ext = exportFormat === "image/webp" ? "webp" : exportFormat === "image/jpeg" ? "jpg" : "png";
    const base = fileName.replace(/\.[^.]+$/, "") || "rounded";
    const dataUrl = canvasRef.current.toDataURL(exportFormat, 0.94);
    downloadDataUrl(`${base}-${shape}.${ext}`, dataUrl);
    toast(t(`已导出 ${base}-${shape}.${ext}`, `Exported ${base}-${shape}.${ext}`), "success");
  }

  const maxRadius = sourceImg ? Math.round(Math.min(sourceImg.naturalWidth, sourceImg.naturalHeight) / 2) : 240;

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-actions">
          <Button onClick={() => fileRef.current?.click()}>
            <FileUp size={15} />
            {t("上传本地图片", "Upload Image")}
          </Button>
          <Button variant="secondary" onClick={() => loadImageFromSrc(createDemoImage(), "demo-avatar.png")}>
            <Sparkles size={15} />
            {t("恢复示例图", "Load Demo")}
          </Button>
          <Button variant="secondary" onClick={handleExport} disabled={!sourceImg}>
            <Download size={15} />
            {t("导出透明圆角图", "Export Image")}
          </Button>
          {outputDims.width > 0 && (
            <Badge>{outputDims.width} × {outputDims.height} px</Badge>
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
            <Field label={t("裁剪形状模式", "Mask Shape")}>
              <Select value={shape} onChange={(e) => setShape(e.target.value)}>
                {SHAPE_MODES.map((m) => (
                  <option key={m.id} value={m.id}>{language === "en" ? m.en : m.zh}</option>
                ))}
              </Select>
            </Field>

            {shape === "rounded" && (
              <>
                <label className="b8-checkbox">
                  <input type="checkbox" checked={lockCorners} onChange={(e) => setLockCorners(e.target.checked)} />
                  {t("四角同步联动圆角半径", "Lock all 4 corners together")}
                </label>

                {lockCorners ? (
                  <Field label={t(`圆角半径：${radii.tl} px`, `Corner Radius: ${radii.tl} px`)}>
                    <div className="b8-range-row">
                      <input
                        type="range"
                        min="0"
                        max={maxRadius}
                        value={radii.tl}
                        onChange={(e) => updateRadius("tl", e.target.value)}
                      />
                      <Input
                        mono
                        type="number"
                        min="0"
                        max={maxRadius}
                        value={radii.tl}
                        onChange={(e) => updateRadius("tl", e.target.value)}
                        style={{ width: 80 }}
                      />
                    </div>
                  </Field>
                ) : (
                  <div className="b8-grid-2">
                    {[
                      { k: "tl", zh: "左上角 (TL)", en: "Top-Left" },
                      { k: "tr", zh: "右上角 (TR)", en: "Top-Right" },
                      { k: "bl", zh: "左下角 (BL)", en: "Bottom-Left" },
                      { k: "br", zh: "右下角 (BR)", en: "Bottom-Right" },
                    ].map((c) => (
                      <Field key={c.k} label={language === "en" ? c.en : c.zh}>
                        <Input
                          mono
                          type="number"
                          min="0"
                          max={maxRadius}
                          value={radii[c.k]}
                          onChange={(e) => updateRadius(c.k, e.target.value)}
                        />
                      </Field>
                    ))}
                  </div>
                )}

                <label className="b8-checkbox">
                  <input type="checkbox" checked={forceSquare} onChange={(e) => setForceSquare(e.target.checked)} />
                  {t("居中裁剪为 1:1 正方形", "Center-crop to 1:1 square")}
                </label>
              </>
            )}

            <div className="b8-grid-2">
              <Field label={t(`外描边宽度：${borderWidth} px`, `Border Width: ${borderWidth} px`)}>
                <input
                  type="range"
                  min="0"
                  max="40"
                  value={borderWidth}
                  onChange={(e) => setBorderWidth(Number(e.target.value))}
                />
              </Field>
              <Field label={t("描边颜色", "Border Color")}>
                <Input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} style={{ height: 38 }} />
              </Field>
            </div>

            <Field label={t("导出图片格式", "Export Format")}>
              <Select value={exportFormat} onChange={(e) => setExportFormat(e.target.value)}>
                <option value="image/png">{t("PNG（无损透明背景，推荐）", "PNG (Lossless Transparency)")}</option>
                <option value="image/webp">{t("WebP（体积更小，支持透明）", "WebP (Compact Transparency)")}</option>
                <option value="image/jpeg">{t("JPEG（自动填充白底）", "JPEG (White Background)")}</option>
              </Select>
            </Field>
          </div>

          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{t("实时透明效果预览", "Live Preview")}</h3>
              <div className="b8-pills">
                {[
                  { id: "checker", zh: "透明棋盘格", en: "Checker" },
                  { id: "light", zh: "纯白底", en: "White" },
                  { id: "dark", zh: "深色底", en: "Dark" },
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
              <canvas ref={canvasRef} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
