import { useEffect, useRef, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { downloadDataUrl, readFileAsDataUrl } from "../lib/tool-utils";

const EXPORT_FORMATS = [
  {
    mime: "image/png",
    extension: "png",
    label: { zh: "PNG（无损）", en: "PNG (Lossless)" },
    supportsAlpha: true,
    supportsQuality: false,
  },
  {
    mime: "image/jpeg",
    extension: "jpg",
    label: { zh: "JPEG（体积更小）", en: "JPEG (Smaller size)" },
    supportsAlpha: false,
    supportsQuality: true,
  },
  {
    mime: "image/webp",
    extension: "webp",
    label: { zh: "WebP（网页友好）", en: "WebP (Web friendly)" },
    supportsAlpha: true,
    supportsQuality: true,
  },
  {
    mime: "image/avif",
    extension: "avif",
    label: { zh: "AVIF（高压缩）", en: "AVIF (High compression)" },
    supportsAlpha: true,
    supportsQuality: true,
  },
];

const FALLBACK_EXPORT_MIME = "image/png";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

async function createCanvasResult(width, height, draw, options = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  draw(ctx, canvas);

  if (options.mimeType && options.supportsQuality) {
    return canvas.toDataURL(options.mimeType, options.quality);
  }

  return canvas.toDataURL(options.mimeType || FALLBACK_EXPORT_MIME);
}

function getAvailableExportFormats() {
  if (typeof document === "undefined") {
    return EXPORT_FORMATS.filter((format) => format.mime === FALLBACK_EXPORT_MIME);
  }

  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;

  const available = EXPORT_FORMATS.filter((format) => {
    try {
      const dataUrl = format.supportsQuality
        ? canvas.toDataURL(format.mime, 0.92)
        : canvas.toDataURL(format.mime);
      return dataUrl.startsWith(`data:${format.mime}`);
    } catch {
      return false;
    }
  });

  return available.length
    ? available
    : EXPORT_FORMATS.filter((format) => format.mime === FALLBACK_EXPORT_MIME);
}

function getExportFormat(mimeType) {
  return EXPORT_FORMATS.find((format) => format.mime === mimeType) || EXPORT_FORMATS[0];
}

function getMimeTypeFromDataUrl(dataUrl) {
  const match = /^data:([^;,]+)[;,]/.exec(dataUrl || "");
  return match?.[1] || "";
}

function getExtensionFromMimeType(mimeType) {
  if (mimeType === "image/jpeg") {
    return "jpg";
  }
  if (mimeType === "image/svg+xml") {
    return "svg";
  }
  if (mimeType === "image/webp") {
    return "webp";
  }
  if (mimeType === "image/avif") {
    return "avif";
  }
  return "png";
}

function getBaseFileName(filename) {
  return String(filename || "image-result").replace(/\.[^.]+$/, "") || "image-result";
}

function buildDownloadName(baseName, extension) {
  const safeBaseName = getBaseFileName(baseName).trim() || "image-result";
  return `${safeBaseName}.${extension}`;
}

function clampQuality(value) {
  if (!Number.isFinite(value)) {
    return 92;
  }
  return Math.min(100, Math.max(1, Math.round(value)));
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "-";
  }

  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const formatted = size >= 100 || unitIndex === 0 ? Math.round(size) : size.toFixed(1);
  return `${formatted} ${units[unitIndex]}`;
}

function getResultDownloadName(tool, resultData, sourceName, explicitName) {
  if (explicitName) {
    return explicitName;
  }

  const extension = getExtensionFromMimeType(getMimeTypeFromDataUrl(resultData));
  if (tool.id === "image-convert" && sourceName) {
    return buildDownloadName(sourceName, extension);
  }

  const baseName = sourceName
    ? `${getBaseFileName(sourceName)}-${tool.slug || tool.id}`
    : tool.slug || tool.id || "image-result";
  return buildDownloadName(baseName, extension);
}

export function ImageTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [imageData, setImageData] = useState("");
  const [resultData, setResultData] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 200, height: 200 });
  const [size, setSize] = useState({ width: 600, height: 400 });
  const [rotate, setRotate] = useState(90);
  const [flip, setFlip] = useState("horizontal");
  const [text, setText] = useState("在线工具箱");
  const [colors, setColors] = useState({ bg: "#2563EB", fg: "#FFFFFF" });
  const [samples, setSamples] = useState([]);
  const [picked, setPicked] = useState("#2563EB");
  const [drawing, setDrawing] = useState(false);
  const [brush, setBrush] = useState("#0f172a");
  const [fileInfo, setFileInfo] = useState(null);
  const [exportFormats] = useState(() => getAvailableExportFormats());
  const [convertMime, setConvertMime] = useState(FALLBACK_EXPORT_MIME);
  const [convertQuality, setConvertQuality] = useState(92);
  const [convertBackground, setConvertBackground] = useState("#FFFFFF");
  const [resultFilename, setResultFilename] = useState("");
  const canvasRef = useRef(null);

  const selectedExportFormat =
    exportFormats.find((format) => format.mime === convertMime) || exportFormats[0] || EXPORT_FORMATS[0];

  useEffect(() => {
    if (!exportFormats.some((format) => format.mime === convertMime) && exportFormats.length) {
      setConvertMime(exportFormats[0].mime);
    }
  }, [convertMime, exportFormats]);

  useEffect(() => {
    if (tool.id !== "drawing-board" || !canvasRef.current) {
      return undefined;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    return undefined;
  }, [tool.id]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const url = await readFileAsDataUrl(file);
      const image = await loadImage(url);
      setImageData(url);
      setResultData("");
      setSamples([]);
      setResultFilename("");
      setFileInfo({
        name: file.name,
        type: file.type || getMimeTypeFromDataUrl(url),
        size: file.size,
        width: image.width,
        height: image.height,
      });
      toast(t("图片已加载", "Image loaded"), "success");
    } catch (error) {
      toast(error.message || t("图片读取失败", "Could not read this image"), "error");
    }
  }

  async function runImageAction() {
    try {
      if (!imageData && tool.id !== "placeholder-image" && tool.id !== "text-to-image" && tool.id !== "drawing-board") {
        throw new Error(t("请先上传图片", "Upload an image first"));
      }

      if (tool.id === "image-convert") {
        const image = await loadImage(imageData);
        const format = selectedExportFormat || getExportFormat(FALLBACK_EXPORT_MIME);
        const quality = clampQuality(convertQuality) / 100;
        const nextFileName = buildDownloadName(fileInfo?.name || "image-result", format.extension);
        setResultData(
          await createCanvasResult(
            image.width,
            image.height,
            (ctx, canvas) => {
              if (!format.supportsAlpha) {
                ctx.fillStyle = convertBackground;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }
              ctx.drawImage(image, 0, 0);
            },
            {
              mimeType: format.mime,
              quality,
              supportsQuality: format.supportsQuality,
            },
          ),
        );
        setResultFilename(nextFileName);
      } else if (tool.id === "image-crop") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(crop.width, crop.height, (ctx) => {
            ctx.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
          }),
        );
        setResultFilename("");
      } else if (tool.id === "image-resize") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(size.width, size.height, (ctx) => {
            ctx.drawImage(image, 0, 0, size.width, size.height);
          }),
        );
        setResultFilename("");
      } else if (tool.id === "image-rotate") {
        const image = await loadImage(imageData);
        const radians = (rotate * Math.PI) / 180;
        const sin = Math.abs(Math.sin(radians));
        const cos = Math.abs(Math.cos(radians));
        const width = Math.round(image.width * cos + image.height * sin);
        const height = Math.round(image.width * sin + image.height * cos);
        setResultData(
          await createCanvasResult(width, height, (ctx, canvas) => {
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate(radians);
            ctx.drawImage(image, -image.width / 2, -image.height / 2);
          }),
        );
        setResultFilename("");
      } else if (tool.id === "image-flip") {
        const image = await loadImage(imageData);
        setResultData(
          await createCanvasResult(image.width, image.height, (ctx) => {
            if (flip === "horizontal") {
              ctx.translate(image.width, 0);
              ctx.scale(-1, 1);
            } else {
              ctx.translate(0, image.height);
              ctx.scale(1, -1);
            }
            ctx.drawImage(image, 0, 0);
          }),
        );
        setResultFilename("");
      } else if (tool.id === "text-to-image") {
        setResultData(
          await createCanvasResult(size.width, size.height, (ctx, canvas) => {
            ctx.fillStyle = colors.bg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = colors.fg;
            ctx.font = `700 ${Math.max(24, canvas.width / 12)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            wrapCanvasText(ctx, text, canvas.width / 2, canvas.height / 2, canvas.width * 0.78, canvas.width / 10);
          }),
        );
        setResultFilename("");
      } else if (tool.id === "placeholder-image") {
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="0 0 ${size.width} ${size.height}"><rect width="100%" height="100%" fill="${colors.bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${colors.fg}" font-family="Arial, sans-serif" font-size="${Math.max(24, size.width / 10)}">${text || `${size.width}×${size.height}`}</text></svg>`;
        setResultData(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        setResultFilename("");
      } else if (tool.id === "nine-grid") {
        const image = await loadImage(imageData);
        const width = Math.floor(image.width / 3);
        const height = Math.floor(image.height / 3);
        const next = [];
        for (let row = 0; row < 3; row += 1) {
          for (let col = 0; col < 3; col += 1) {
            next.push(
              await createCanvasResult(width, height, (ctx) => {
                ctx.drawImage(
                  image,
                  col * width,
                  row * height,
                  width,
                  height,
                  0,
                  0,
                  width,
                  height,
                );
              }),
            );
          }
        }
        setSamples(next);
        setResultData("");
        setResultFilename("");
      }

      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleCanvasPick(event) {
    if (tool.id !== "color-picker" || !canvasRef.current || !imageData) {
      return;
    }
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) * (canvas.width / rect.width));
    const y = Math.floor((event.clientY - rect.top) * (canvas.height / rect.height));
    const ctx = canvas.getContext("2d");
    const pixel = ctx.getImageData(x, y, 1, 1).data;
    const color = `#${[pixel[0], pixel[1], pixel[2]].map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
    setPicked(color);
  }

  useEffect(() => {
    if ((tool.id !== "color-picker" && tool.id !== "drawing-board") || !canvasRef.current) {
      return undefined;
    }
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (tool.id === "color-picker" && imageData) {
      loadImage(imageData).then((image) => {
        canvas.width = image.width;
        canvas.height = image.height;
        ctx.drawImage(image, 0, 0);
      });
    }
    return undefined;
  }, [imageData, tool.id]);

  function pointer(event) {
    if (tool.id !== "drawing-board" || !canvasRef.current) {
      return null;
    }
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function startDraw(event) {
    if (tool.id !== "drawing-board") {
      return;
    }
    const ctx = canvasRef.current.getContext("2d");
    const point = pointer(event);
    if (!point) {
      return;
    }
    ctx.strokeStyle = brush;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    setDrawing(true);
  }

  function moveDraw(event) {
    if (!drawing || tool.id !== "drawing-board") {
      return;
    }
    const ctx = canvasRef.current.getContext("2d");
    const point = pointer(event);
    if (!point) {
      return;
    }
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  function stopDraw() {
    setDrawing(false);
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function clearGenerated() {
    setResultData("");
    setSamples([]);
    setResultFilename("");
  }

  const resultDownloadName = resultData
    ? getResultDownloadName(
        tool,
        resultData,
        fileInfo?.name,
        tool.id === "image-convert" ? resultFilename : "",
      )
    : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {tool.id === "image-convert"
            ? t(
                "上传图片后可在浏览器本地转换为 PNG、JPEG、WebP 或当前浏览器支持的其他导出格式，无需经过服务器。",
                "Convert images locally in the browser to PNG, JPEG, WebP, or any other export formats your browser supports without sending files to a server.",
              )
            : t(
                "所有图片操作都在浏览器本地完成，适合快速裁切、改尺寸、出图和取色。",
                "All image operations stay in the browser, making them suitable for quick crops, resizing, exports and color picking.",
              )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id !== "placeholder-image" && tool.id !== "text-to-image" && tool.id !== "drawing-board" ? (
          <Field label={t("上传图片", "Upload image")}>
            <Input type="file" accept="image/*" onChange={handleFile} />
          </Field>
        ) : null}

        {tool.id === "image-convert" ? (
          <>
            {fileInfo ? (
              <StatGrid
                items={[
                  { label: t("文件名", "File"), value: fileInfo.name },
                  { label: t("原始格式", "Source format"), value: fileInfo.type || "-" },
                  { label: t("尺寸", "Dimensions"), value: `${fileInfo.width} × ${fileInfo.height}` },
                  { label: t("文件大小", "File size"), value: formatBytes(fileInfo.size) },
                ]}
              />
            ) : null}

            <div className="two-column">
              <Field
                label={t("输出格式", "Output format")}
                hint={t("只显示当前浏览器可导出的格式", "Only formats your browser can export are shown")}
              >
                <Select value={selectedExportFormat.mime} onChange={(event) => setConvertMime(event.target.value)}>
                  {exportFormats.map((format) => (
                    <option key={format.mime} value={format.mime}>
                      {format.label[language]}
                    </option>
                  ))}
                </Select>
              </Field>

              {selectedExportFormat.supportsQuality ? (
                <Field
                  label={t("压缩质量", "Compression quality")}
                  hint={t("1 到 100，越高越清晰，体积也通常更大", "1 to 100. Higher values are usually clearer and larger.")}
                >
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    value={convertQuality}
                    onChange={(event) => setConvertQuality(clampQuality(Number(event.target.value)))}
                  />
                </Field>
              ) : null}
            </div>

            {!selectedExportFormat.supportsAlpha ? (
              <Field
                label={t("透明底填充色", "Background fill")}
                hint={t("JPEG 不支持透明通道，透明区域会用该颜色填充", "JPEG does not support transparency. Transparent areas will use this color.")}
              >
                <Input type="color" value={convertBackground} onChange={(event) => setConvertBackground(event.target.value)} />
              </Field>
            ) : null}

            <p className="helper-text">
              {t(
                `当前浏览器支持导出：${exportFormats.map((format) => format.label.zh).join(" / ")}。GIF、SVG 和动图会按当前渲染结果导出，动画仅保留首帧。`,
                `Browser export support: ${exportFormats.map((format) => format.label.en).join(" / ")}. GIF, SVG and animated images are exported from the rendered frame, so animation keeps only the first frame.`,
              )}
            </p>
          </>
        ) : null}

        {tool.id === "image-crop" ? (
          <div className="quad-grid">
            {["x", "y", "width", "height"].map((key) => (
              <Field key={key} label={key}>
                <Input
                  type="number"
                  value={crop[key]}
                  onChange={(event) => setCrop((current) => ({ ...current, [key]: Number(event.target.value) }))}
                />
              </Field>
            ))}
          </div>
        ) : null}

        {tool.id === "image-resize" || tool.id === "text-to-image" || tool.id === "placeholder-image" ? (
          <div className="two-column">
            <Field label={t("宽度", "Width")}>
              <Input
                type="number"
                value={size.width}
                onChange={(event) => setSize((current) => ({ ...current, width: Number(event.target.value) }))}
              />
            </Field>
            <Field label={t("高度", "Height")}>
              <Input
                type="number"
                value={size.height}
                onChange={(event) => setSize((current) => ({ ...current, height: Number(event.target.value) }))}
              />
            </Field>
          </div>
        ) : null}

        {tool.id === "image-rotate" ? (
          <Field label={t("旋转角度", "Rotate angle")}>
            <Input type="number" value={rotate} onChange={(event) => setRotate(Number(event.target.value))} />
          </Field>
        ) : null}

        {tool.id === "image-flip" ? (
          <Field label={t("翻转方向", "Flip direction")}>
            <Select value={flip} onChange={(event) => setFlip(event.target.value)}>
              <option value="horizontal">{t("水平翻转", "Horizontal")}</option>
              <option value="vertical">{t("垂直翻转", "Vertical")}</option>
            </Select>
          </Field>
        ) : null}

        {tool.id === "text-to-image" || tool.id === "placeholder-image" ? (
          <>
            <Field label={t("文字内容", "Text")}>
              <Textarea size="lg" value={text} onChange={(event) => setText(event.target.value)} />
            </Field>
            <div className="two-column">
              <Field label={t("背景色", "Background color")}>
                <Input type="color" value={colors.bg} onChange={(event) => setColors((current) => ({ ...current, bg: event.target.value }))} />
              </Field>
              <Field label={t("文字色", "Text color")}>
                <Input type="color" value={colors.fg} onChange={(event) => setColors((current) => ({ ...current, fg: event.target.value }))} />
              </Field>
            </div>
          </>
        ) : null}

        {tool.id === "drawing-board" ? (
          <>
            <div className="button-row">
              <Input type="color" value={brush} onChange={(event) => setBrush(event.target.value)} style={{ width: 60, padding: 4 }} />
              <Button variant="outline" onClick={clearCanvas}>
                {t("清空画布", "Clear canvas")}
              </Button>
              <Button
                onClick={() => {
                  const dataUrl = canvasRef.current.toDataURL("image/png");
                  downloadDataUrl("drawing.png", dataUrl);
                }}
              >
                {t("下载 PNG", "Download PNG")}
              </Button>
            </div>
            <div className="canvas-wrap">
              <canvas
                ref={canvasRef}
                width="900"
                height="480"
                style={{ width: "100%", display: "block", cursor: "crosshair" }}
                onMouseDown={startDraw}
                onMouseMove={moveDraw}
                onMouseUp={stopDraw}
                onMouseLeave={stopDraw}
              />
            </div>
          </>
        ) : null}

        {tool.id === "color-picker" ? (
          <>
            <div className="canvas-wrap">
              <canvas
                ref={canvasRef}
                onClick={handleCanvasPick}
                style={{ width: "100%", display: "block", cursor: "crosshair" }}
              />
            </div>
            <div className="button-row">
              <Input type="color" value={picked} readOnly style={{ width: 60, padding: 4 }} />
              <Input mono value={picked} readOnly />
              <Button
                variant="outline"
                onClick={() =>
                  navigator.clipboard
                    .writeText(picked)
                    .then(() => toast(t("已复制", "Copied"), "success"))
                    .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                }
              >
                {t("复制颜色", "Copy color")}
              </Button>
            </div>
          </>
        ) : null}

        {tool.id !== "drawing-board" && tool.id !== "color-picker" ? (
          <div className="button-row">
            <Button onClick={runImageAction}>
              {tool.id === "nine-grid"
                ? t("切分九宫格", "Create 9-grid")
                : tool.id === "image-convert"
                  ? t("开始转换", "Convert image")
                  : t("生成结果", "Generate result")}
            </Button>
            <Button variant="outline" onClick={clearGenerated}>
              {t("清空结果", "Clear result")}
            </Button>
            {resultData ? (
              <Button variant="outline" onClick={() => downloadDataUrl(resultDownloadName, resultData)}>
                {tool.id === "image-convert" ? t("下载转换结果", "Download converted file") : t("下载结果", "Download result")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {imageData && tool.id !== "color-picker" && tool.id !== "drawing-board" ? (
          <div className="canvas-wrap">
            <img src={imageData} alt="source" />
          </div>
        ) : null}

        {resultData ? (
          <div className="canvas-wrap">
            <img src={resultData} alt="result" />
          </div>
        ) : null}

        {samples.length ? (
          <div className="three-column">
            {samples.map((sample, index) => (
              <div key={sample} className="tool-seo">
                <div className="canvas-wrap">
                  <img src={sample} alt={`grid-${index + 1}`} />
                </div>
                <Button variant="outline" onClick={() => downloadDataUrl(`grid-${index + 1}.png`, sample)}>
                  {t("下载切片", "Download slice")} {index + 1}
                </Button>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  });
  if (current) {
    lines.push(current);
  }
  const offset = ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y - offset + index * lineHeight);
  });
}
