import { useEffect, useRef, useState } from "react";
import {
  Badge,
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
let pdfRuntimePromise;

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

function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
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

function clampScale(value) {
  if (!Number.isFinite(value)) {
    return 1.5;
  }

  return Math.min(3, Math.max(0.5, Math.round(value * 100) / 100));
}

async function loadPdfRuntime() {
  if (!pdfRuntimePromise) {
    pdfRuntimePromise = Promise.all([
      import("pdfjs-dist/build/pdf.min.mjs"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjsLib, workerUrl]) => {
      const workerSrc = workerUrl.default || workerUrl;
      if (pdfjsLib.GlobalWorkerOptions.workerSrc !== workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
      }
      return pdfjsLib;
    });
  }

  return pdfRuntimePromise;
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
  const [pdfDocumentName, setPdfDocumentName] = useState("");
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfSourceSize, setPdfSourceSize] = useState(0);
  const [pdfFirstPageSize, setPdfFirstPageSize] = useState({ width: 0, height: 0 });
  const [pdfScale, setPdfScale] = useState(1.5);
  const [pdfPageRange, setPdfPageRange] = useState("");
  const [pdfPages, setPdfPages] = useState([]);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfRendering, setPdfRendering] = useState(false);
  const [pdfProgress, setPdfProgress] = useState({ current: 0, total: 0 });
  const [pdfError, setPdfError] = useState("");
  const canvasRef = useRef(null);
  const pdfDocumentRef = useRef(null);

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

  useEffect(
    () => () => {
      void destroyPdfDocument();
    },
    [],
  );

  async function destroyPdfDocument() {
    const current = pdfDocumentRef.current;
    pdfDocumentRef.current = null;
    if (current?.destroy) {
      try {
        await current.destroy();
      } catch {
        // Ignore PDF cleanup errors during replacement or unmount.
      }
    }
  }

  function clearPdfResults() {
    setPdfPages([]);
    setPdfError("");
    setPdfProgress({ current: 0, total: 0 });
  }

  function resetPdfSessionState() {
    clearPdfResults();
    setPdfDocumentName("");
    setPdfPageCount(0);
    setPdfSourceSize(0);
    setPdfFirstPageSize({ width: 0, height: 0 });
    setPdfPageRange("");
    setPdfLoading(false);
    setPdfRendering(false);
  }

  function parsePdfPageRangeInput(value) {
    if (!pdfPageCount) {
      return [];
    }

    const normalized = value.trim();
    if (!normalized) {
      return Array.from({ length: pdfPageCount }, (_, index) => index + 1);
    }

    const pageNumbers = new Set();
    const parts = normalized.split(",");

    for (const part of parts) {
      const chunk = part.trim();
      if (!chunk) {
        continue;
      }

      const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(chunk);
      if (!match) {
        throw new Error(t("页码范围格式不正确，请使用如 1-3,5 的写法。", "Invalid page range. Use a format like 1-3,5."));
      }

      const start = Number(match[1]);
      const end = match[2] ? Number(match[2]) : start;
      if (start < 1 || end < 1 || start > pdfPageCount || end > pdfPageCount) {
        throw new Error(
          t(`页码超出范围，当前文档共 ${pdfPageCount} 页。`, `Page range exceeds the document. This file has ${pdfPageCount} pages.`),
        );
      }

      const from = Math.min(start, end);
      const to = Math.max(start, end);
      for (let pageNumber = from; pageNumber <= to; pageNumber += 1) {
        pageNumbers.add(pageNumber);
      }
    }

    if (!pageNumbers.size) {
      throw new Error(t("请至少输入一个页码。", "Enter at least one page number."));
    }

    return Array.from(pageNumbers).sort((left, right) => left - right);
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      await destroyPdfDocument();
      resetPdfSessionState();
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

  async function handlePdfFile(event) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setPdfLoading(true);
    setPdfError("");
    clearPdfResults();

    try {
      await destroyPdfDocument();
      setImageData("");
      setResultData("");
      setSamples([]);
      setFileInfo(null);
      setResultFilename("");

      const pdfjsLib = await loadPdfRuntime();
      const buffer = await readFileAsArrayBuffer(file);
      const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
      const pdfDocument = await loadingTask.promise;
      pdfDocumentRef.current = pdfDocument;

      const firstPage = await pdfDocument.getPage(1);
      const viewport = firstPage.getViewport({ scale: 1 });
      firstPage.cleanup?.();

      setPdfDocumentName(file.name);
      setPdfPageCount(pdfDocument.numPages);
      setPdfSourceSize(file.size);
      setPdfFirstPageSize({
        width: Math.round(viewport.width),
        height: Math.round(viewport.height),
      });
      setPdfPageRange("");
      toast(t("PDF 已加载，可开始渲染页面。", "PDF loaded. You can render pages now."), "success");
    } catch (error) {
      await destroyPdfDocument();
      resetPdfSessionState();
      setPdfError(error.message || t("PDF 读取失败。", "Could not read this PDF."));
      toast(error.message || t("PDF 读取失败。", "Could not read this PDF."), "error");
    } finally {
      setPdfLoading(false);
    }
  }

  async function renderPdfPages() {
    if (!pdfDocumentRef.current || !pdfPageCount) {
      throw new Error(t("请先上传 PDF 文件。", "Upload a PDF first."));
    }

    const selectedPages = parsePdfPageRangeInput(pdfPageRange);
    const format = selectedExportFormat || getExportFormat(FALLBACK_EXPORT_MIME);
    const scale = clampScale(pdfScale);
    const quality = clampQuality(convertQuality) / 100;
    const baseName = getBaseFileName(pdfDocumentName || "pdf-pages");
    const nextPages = [];

    clearPdfResults();
    setPdfRendering(true);
    setPdfProgress({ current: 0, total: selectedPages.length });

    try {
      for (let index = 0; index < selectedPages.length; index += 1) {
        const pageNumber = selectedPages[index];
        setPdfProgress({ current: index + 1, total: selectedPages.length });

        const page = await pdfDocumentRef.current.getPage(pageNumber);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error(t("当前浏览器不支持 Canvas 渲染。", "This browser does not support canvas rendering."));
        }

        if (!format.supportsAlpha) {
          context.fillStyle = convertBackground;
          context.fillRect(0, 0, canvas.width, canvas.height);
        }

        await page.render({
          canvasContext: context,
          viewport,
          background: format.supportsAlpha ? "rgba(255,255,255,0)" : convertBackground,
        }).promise;
        page.cleanup?.();

        const dataUrl = format.supportsQuality
          ? canvas.toDataURL(format.mime, quality)
          : canvas.toDataURL(format.mime);
        const filename = buildDownloadName(
          `${baseName}-page-${String(pageNumber).padStart(2, "0")}`,
          format.extension,
        );

        nextPages.push({
          pageNumber,
          width: canvas.width,
          height: canvas.height,
          filename,
          dataUrl,
        });
      }

      setPdfPages(nextPages);
      setPdfProgress({ current: nextPages.length, total: nextPages.length });
      toast(
        t(`已生成 ${nextPages.length} 张图片。`, `${nextPages.length} image${nextPages.length > 1 ? "s" : ""} generated.`),
        "success",
      );
    } catch (error) {
      setPdfError(error.message || t("PDF 渲染失败。", "Failed to render the PDF."));
      throw error;
    } finally {
      setPdfRendering(false);
    }
  }

  function downloadAllPdfPages() {
    if (!pdfPages.length) {
      return;
    }

    pdfPages.forEach((page) => {
      downloadDataUrl(page.filename, page.dataUrl);
    });
    toast(
      t("已触发全部页面下载，浏览器可能会提示允许多文件下载。", "Started downloads for all pages. Your browser may ask for multi-file permission."),
      "success",
    );
  }

  async function runImageAction() {
    try {
      if (tool.id === "pdf-to-image") {
        await renderPdfPages();
        return;
      }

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
    clearPdfResults();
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
    <Card className={tool.id === "pdf-to-image" ? "card--pdf-image-tool" : ""}>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {tool.id === "pdf-to-image"
            ? t(
                "在浏览器本地把 PDF 页面渲染成 PNG、JPEG、WebP 或其他当前浏览器支持的图片格式，可选择页码范围与清晰度。",
                "Render PDF pages locally in the browser into PNG, JPEG, WebP, or any other image formats supported by your browser, with page range and quality controls.",
              )
            : tool.id === "image-convert"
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
        {tool.id === "pdf-to-image" ? (
          <div className="pdf-image-tool">
            <div className="pdf-image-tool__badges">
              <Badge tone="success">{t("浏览器本地处理", "Local in-browser processing")}</Badge>
              <Badge>{t("支持页码范围", "Page range supported")}</Badge>
              <Badge>{t("支持多格式导出", "Multi-format export")}</Badge>
            </div>

            <div className="pdf-image-tool__panel">
              <Field
                label={t("上传 PDF", "Upload PDF")}
                hint={t("文件只在当前浏览器中解析，不会上传服务器。", "The file stays in this browser and is never uploaded to a server.")}
              >
                <Input type="file" accept=".pdf,application/pdf" onChange={handlePdfFile} disabled={pdfLoading || pdfRendering} />
              </Field>

              {pdfDocumentName ? (
                <StatGrid
                  items={[
                    { label: t("文件名", "File"), value: pdfDocumentName },
                    { label: t("页数", "Pages"), value: pdfPageCount || "-" },
                    {
                      label: t("首页尺寸", "First page"),
                      value:
                        pdfFirstPageSize.width && pdfFirstPageSize.height
                          ? `${pdfFirstPageSize.width} × ${pdfFirstPageSize.height}`
                          : "-",
                    },
                    { label: t("文件大小", "File size"), value: formatBytes(pdfSourceSize) },
                  ]}
                />
              ) : null}

              <div className="two-column">
                <Field
                  label={t("输出格式", "Output format")}
                  hint={t("仅显示当前浏览器可导出的图片格式", "Only formats your browser can export are shown")}
                >
                  <Select
                    value={selectedExportFormat.mime}
                    onChange={(event) => setConvertMime(event.target.value)}
                    disabled={pdfLoading || pdfRendering}
                  >
                    {exportFormats.map((format) => (
                      <option key={format.mime} value={format.mime}>
                        {format.label[language]}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label={t("渲染倍率", "Render scale")}
                  hint={t("0.5 到 3，倍率越高越清晰，图片也越大", "From 0.5 to 3. Higher scales create sharper and larger images")}
                >
                  <Input
                    type="number"
                    min="0.5"
                    max="3"
                    step="0.25"
                    value={pdfScale}
                    onChange={(event) => setPdfScale(clampScale(Number(event.target.value)))}
                    disabled={pdfLoading || pdfRendering}
                  />
                </Field>
              </div>

              <div className="two-column">
                <Field
                  label={t("页码范围", "Page range")}
                  hint={t("留空则导出全部页面，例如 1-3,5", "Leave empty to export all pages, for example 1-3,5")}
                >
                  <Input
                    mono
                    value={pdfPageRange}
                    onChange={(event) => setPdfPageRange(event.target.value)}
                    placeholder={t("全部页面", "All pages")}
                    disabled={pdfLoading || pdfRendering || !pdfPageCount}
                  />
                </Field>

                {selectedExportFormat.supportsQuality ? (
                  <Field
                    label={t("压缩质量", "Compression quality")}
                    hint={t("1 到 100，越高越清晰，体积也更大", "1 to 100. Higher values are clearer and larger")}
                  >
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={convertQuality}
                      onChange={(event) => setConvertQuality(clampQuality(Number(event.target.value)))}
                      disabled={pdfLoading || pdfRendering}
                    />
                  </Field>
                ) : (
                  <Field
                    label={t("压缩质量", "Compression quality")}
                    hint={t("当前格式使用无损或固定导出策略。", "The current format uses lossless or fixed export settings.")}
                  >
                    <Input value={t("当前格式无需设置", "Not needed for this format")} readOnly />
                  </Field>
                )}
              </div>

              {!selectedExportFormat.supportsAlpha ? (
                <Field
                  label={t("透明底填充色", "Background fill")}
                  hint={t("JPEG 不支持透明通道，透明区域会用该颜色填充", "JPEG does not support transparency. Transparent areas will use this color.")}
                >
                  <Input
                    type="color"
                    value={convertBackground}
                    onChange={(event) => setConvertBackground(event.target.value)}
                    disabled={pdfLoading || pdfRendering}
                  />
                </Field>
              ) : null}

              <div className="button-row pdf-image-tool__actions">
                <Button onClick={runImageAction} disabled={pdfLoading || pdfRendering || !pdfPageCount}>
                  {pdfLoading
                    ? t("加载中...", "Loading...")
                    : pdfRendering
                      ? t("渲染中...", "Rendering...")
                      : t("渲染图片", "Render images")}
                </Button>
                <Button variant="outline" onClick={clearGenerated} disabled={pdfRendering}>
                  {t("清空结果", "Clear result")}
                </Button>
                {pdfPages.length ? (
                  <Button variant="outline" onClick={downloadAllPdfPages}>
                    {t("下载全部页面", "Download all pages")}
                  </Button>
                ) : null}
              </div>

              {pdfRendering ? (
                <p className="helper-text">
                  {t(
                    `正在渲染第 ${pdfProgress.current} / ${pdfProgress.total} 页，请稍候。`,
                    `Rendering page ${pdfProgress.current} / ${pdfProgress.total}. Please wait.`,
                  )}
                </p>
              ) : null}

              {pdfError ? <p className="helper-text pdf-image-tool__error">{pdfError}</p> : null}
            </div>

            {pdfPages.length ? (
              <div className="pdf-image-tool__grid">
                {pdfPages.map((page) => (
                  <article className="pdf-image-tool__page" key={page.filename}>
                    <div className="pdf-image-tool__page-meta">
                      <div className="pdf-image-tool__page-text">
                        <div className="pdf-image-tool__page-title">{t(`第 ${page.pageNumber} 页`, `Page ${page.pageNumber}`)}</div>
                        <div className="pdf-image-tool__page-subtitle">{`${page.width} × ${page.height}`}</div>
                      </div>
                      <Badge tone="success">{selectedExportFormat.extension.toUpperCase()}</Badge>
                    </div>
                    <div className="canvas-wrap">
                      <img src={page.dataUrl} alt={t(`PDF 第 ${page.pageNumber} 页`, `PDF page ${page.pageNumber}`)} />
                    </div>
                    <div className="pdf-image-tool__page-footer">
                      <div className="pdf-image-tool__filename">{page.filename}</div>
                      <Button variant="outline" onClick={() => downloadDataUrl(page.filename, page.dataUrl)}>
                        {t("下载本页", "Download page")}
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="result-block pdf-image-tool__empty">
                <strong>{t("上传 PDF 后点击“渲染图片”", 'Upload a PDF and click "Render images"')}</strong>
                <p>
                  {t(
                    "支持整份文档导出，也支持只转换指定页码。对于大文件，建议先用页码范围分批导出。",
                    "You can export the full document or only selected pages. For large files, render a smaller page range first.",
                  )}
                </p>
              </div>
            )}
          </div>
        ) : tool.id !== "placeholder-image" && tool.id !== "text-to-image" && tool.id !== "drawing-board" ? (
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

        {tool.id !== "drawing-board" && tool.id !== "color-picker" && tool.id !== "pdf-to-image" ? (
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

        {imageData && tool.id !== "color-picker" && tool.id !== "drawing-board" && tool.id !== "pdf-to-image" ? (
          <div className="canvas-wrap">
            <img src={imageData} alt="source" />
          </div>
        ) : null}

        {resultData && tool.id !== "pdf-to-image" ? (
          <div className="canvas-wrap">
            <img src={resultData} alt="result" />
          </div>
        ) : null}

        {samples.length && tool.id !== "pdf-to-image" ? (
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
