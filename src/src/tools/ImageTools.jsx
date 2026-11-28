import { useEffect, useMemo, useRef, useState } from "react";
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
  Modal,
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

const PLACEHOLDER_SVG_EXPORT_FORMAT = {
  mime: "image/svg+xml",
  extension: "svg",
  label: { zh: "SVG（可缩放）", en: "SVG (Scalable)" },
  supportsAlpha: true,
  supportsQuality: false,
};

const FALLBACK_EXPORT_MIME = "image/png";
const DEFAULT_IMAGE_PDF_FILENAME = "images-to-pdf.pdf";
const DEFAULT_BATCH_IMAGE_ZIP_FILENAME = "compressed-images.zip";
const MAX_PDF_IMAGE_LONG_EDGE = 2480;
const PDF_PAGE_PRESETS = [
  {
    id: "a4",
    width: 595.28,
    height: 841.89,
    label: { zh: "A4", en: "A4" },
  },
  {
    id: "letter",
    width: 612,
    height: 792,
    label: { zh: "Letter", en: "Letter" },
  },
];
let pdfRuntimePromise;
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);

  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value >>> 0;
  }

  return table;
})();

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

function resolveCompressionMime(preferredMime, formats) {
  const matchedPreferred = formats.find((format) => format.mime === preferredMime && format.supportsQuality);
  if (matchedPreferred) {
    return matchedPreferred.mime;
  }

  const webp = formats.find((format) => format.mime === "image/webp");
  if (webp) {
    return webp.mime;
  }

  const jpeg = formats.find((format) => format.mime === "image/jpeg");
  if (jpeg) {
    return jpeg.mime;
  }

  return formats.find((format) => format.supportsQuality)?.mime || formats[0]?.mime || FALLBACK_EXPORT_MIME;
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

function readBlobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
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

function clampMarginMm(value) {
  if (!Number.isFinite(value)) {
    return 12;
  }

  return Math.min(40, Math.max(0, Math.round(value * 10) / 10));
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

function formatCompressionDelta(originalBytes, resultBytes, language) {
  if (!Number.isFinite(originalBytes) || originalBytes <= 0 || !Number.isFinite(resultBytes) || resultBytes <= 0) {
    return "-";
  }

  const delta = ((originalBytes - resultBytes) / originalBytes) * 100;
  const formatted = `${Math.abs(delta).toFixed(Math.abs(delta) >= 10 ? 0 : 1)}%`;

  if (delta > 0) {
    return language === "en" ? `${formatted} smaller` : `减小 ${formatted}`;
  }

  if (delta < 0) {
    return language === "en" ? `${formatted} larger` : `增大 ${formatted}`;
  }

  return language === "en" ? "No size change" : "大小无变化";
}

function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildPdfName(baseName) {
  return `${getBaseFileName(baseName || "images-to-pdf")}.pdf`;
}

function buildZipName(baseName) {
  return `${getBaseFileName(baseName || "compressed-images")}.zip`;
}

function mmToPoints(value) {
  return (value / 25.4) * 72;
}

function getPdfPagePreset(pageSizeId) {
  return PDF_PAGE_PRESETS.find((preset) => preset.id === pageSizeId) || PDF_PAGE_PRESETS[0];
}

function getPdfPageDimensions(pageSizeId, orientation, imageWidth, imageHeight) {
  const preset = getPdfPagePreset(pageSizeId);
  let width = preset.width;
  let height = preset.height;
  const resolvedOrientation =
    orientation === "auto"
      ? imageWidth > imageHeight
        ? "landscape"
        : "portrait"
      : orientation;

  if (resolvedOrientation === "landscape" && height > width) {
    [width, height] = [height, width];
  }

  if (resolvedOrientation === "portrait" && width > height) {
    [width, height] = [height, width];
  }

  return { width, height, orientation: resolvedOrientation };
}

function formatPdfNumber(value) {
  const rounded = Math.round(value * 1000) / 1000;
  if (Number.isInteger(rounded)) {
    return String(rounded);
  }
  return String(rounded).replace(/(?:\.0+|(\.\d+?)0+)$/, "$1");
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }
        reject(new Error("Canvas export returned an empty result."));
      },
      mimeType,
      quality,
    );
  });
}

function getDosDateTime(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());

  return {
    date: (((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()) & 0xffff,
    time: ((date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2)) & 0xffff,
  };
}

function computeCrc32(bytes) {
  let crc = 0xffffffff;

  for (let index = 0; index < bytes.length; index += 1) {
    crc = CRC32_TABLE[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function writeZipUint16(view, offset, value) {
  view.setUint16(offset, value, true);
}

function writeZipUint32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true);
}

async function buildZipBlobFromFiles(files) {
  const encoder = new TextEncoder();
  const localChunks = [];
  const centralChunks = [];
  let localSize = 0;
  let centralSize = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const dataBytes = new Uint8Array(await file.blob.arrayBuffer());
    const crc32 = computeCrc32(dataBytes);
    const { date, time } = getDosDateTime(file.lastModified ? new Date(file.lastModified) : new Date());
    const localHeader = new Uint8Array(30);
    const localView = new DataView(localHeader.buffer);

    writeZipUint32(localView, 0, 0x04034b50);
    writeZipUint16(localView, 4, 20);
    writeZipUint16(localView, 6, 0x0800);
    writeZipUint16(localView, 8, 0);
    writeZipUint16(localView, 10, time);
    writeZipUint16(localView, 12, date);
    writeZipUint32(localView, 14, crc32);
    writeZipUint32(localView, 18, dataBytes.length);
    writeZipUint32(localView, 22, dataBytes.length);
    writeZipUint16(localView, 26, nameBytes.length);
    writeZipUint16(localView, 28, 0);

    localChunks.push(localHeader, nameBytes, dataBytes);

    const centralHeader = new Uint8Array(46);
    const centralView = new DataView(centralHeader.buffer);

    writeZipUint32(centralView, 0, 0x02014b50);
    writeZipUint16(centralView, 4, 20);
    writeZipUint16(centralView, 6, 20);
    writeZipUint16(centralView, 8, 0x0800);
    writeZipUint16(centralView, 10, 0);
    writeZipUint16(centralView, 12, time);
    writeZipUint16(centralView, 14, date);
    writeZipUint32(centralView, 16, crc32);
    writeZipUint32(centralView, 20, dataBytes.length);
    writeZipUint32(centralView, 24, dataBytes.length);
    writeZipUint16(centralView, 28, nameBytes.length);
    writeZipUint16(centralView, 30, 0);
    writeZipUint16(centralView, 32, 0);
    writeZipUint16(centralView, 34, 0);
    writeZipUint16(centralView, 36, 0);
    writeZipUint32(centralView, 38, 0);
    writeZipUint32(centralView, 42, localSize);

    centralChunks.push(centralHeader, nameBytes);
    localSize += localHeader.length + nameBytes.length + dataBytes.length;
    centralSize += centralHeader.length + nameBytes.length;
  }

  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  writeZipUint32(endView, 0, 0x06054b50);
  writeZipUint16(endView, 4, 0);
  writeZipUint16(endView, 6, 0);
  writeZipUint16(endView, 8, files.length);
  writeZipUint16(endView, 10, files.length);
  writeZipUint32(endView, 12, centralSize);
  writeZipUint32(endView, 16, localSize);
  writeZipUint16(endView, 20, 0);

  return new Blob([...localChunks, ...centralChunks, endRecord], { type: "application/zip" });
}

async function prepareImagePdfPage(item, options) {
  const image = await loadImage(item.dataUrl);
  const page = getPdfPageDimensions(options.pageSize, options.orientation, image.width, image.height);
  const margin = Math.min(
    mmToPoints(clampMarginMm(options.marginMm)),
    Math.max(0, Math.min(page.width, page.height) / 2 - 18),
  );
  const safeWidth = Math.max(24, page.width - margin * 2);
  const safeHeight = Math.max(24, page.height - margin * 2);
  const fitScale = Math.min(safeWidth / image.width, safeHeight / image.height);
  const drawWidth = Math.max(1, image.width * fitScale);
  const drawHeight = Math.max(1, image.height * fitScale);
  const exportScale = Math.min(1, MAX_PDF_IMAGE_LONG_EDGE / Math.max(image.width, image.height));
  const rasterWidth = Math.max(1, Math.round(image.width * exportScale));
  const rasterHeight = Math.max(1, Math.round(image.height * exportScale));
  const canvas = document.createElement("canvas");
  canvas.width = rasterWidth;
  canvas.height = rasterHeight;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("This browser does not support canvas rendering.");
  }

  context.fillStyle = options.background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  const jpegBlob = await canvasToBlob(canvas, "image/jpeg", clampQuality(options.quality) / 100);
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());

  return {
    pageWidth: page.width,
    pageHeight: page.height,
    x: (page.width - drawWidth) / 2,
    y: (page.height - drawHeight) / 2,
    drawWidth,
    drawHeight,
    imageWidth: rasterWidth,
    imageHeight: rasterHeight,
    imageBytes: jpegBytes,
  };
}

async function buildPdfBlobFromImages(items, options, onProgress) {
  const encoder = new TextEncoder();
  const pages = [];

  for (let index = 0; index < items.length; index += 1) {
    if (onProgress) {
      onProgress(index + 1, items.length);
    }

    pages.push(await prepareImagePdfPage(items[index], options));
    await new Promise((resolve) => window.setTimeout(resolve, 0));
  }

  const objects = [];
  const pageObjectIds = [];
  let nextObjectId = 3;

  for (let index = 0; index < pages.length; index += 1) {
    const page = pages[index];
    const imageObjectId = nextObjectId;
    const contentObjectId = nextObjectId + 1;
    const pageObjectId = nextObjectId + 2;
    nextObjectId += 3;

    const contentStream = [
      "q",
      `${formatPdfNumber(page.drawWidth)} 0 0 ${formatPdfNumber(page.drawHeight)} ${formatPdfNumber(page.x)} ${formatPdfNumber(page.y)} cm`,
      `/Im${index + 1} Do`,
      "Q",
    ].join("\n");
    const contentBytes = encoder.encode(contentStream);

    objects.push({
      id: imageObjectId,
      body:
        `<< /Type /XObject /Subtype /Image /Width ${page.imageWidth} /Height ${page.imageHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.imageBytes.length} >>`,
      stream: page.imageBytes,
    });
    objects.push({
      id: contentObjectId,
      body: `<< /Length ${contentBytes.length} >>`,
      stream: contentBytes,
    });
    objects.push({
      id: pageObjectId,
      body:
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${formatPdfNumber(page.pageWidth)} ${formatPdfNumber(page.pageHeight)}] ` +
        `/Resources << /ProcSet [/PDF /ImageC] /XObject << /Im${index + 1} ${imageObjectId} 0 R >> >> ` +
        `/Contents ${contentObjectId} 0 R >>`,
    });
    pageObjectIds.push(pageObjectId);
  }

  objects.unshift({
    id: 2,
    body: `<< /Type /Pages /Count ${pageObjectIds.length} /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(" ")}] >>`,
  });
  objects.unshift({
    id: 1,
    body: "<< /Type /Catalog /Pages 2 0 R >>",
  });

  const sortedObjects = objects.sort((left, right) => left.id - right.id);
  const maxObjectId = sortedObjects[sortedObjects.length - 1]?.id || 0;
  const chunks = [
    new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]),
  ];
  const offsets = new Array(maxObjectId + 1).fill(0);
  let offset = chunks[0].length;

  function pushChunk(value) {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    chunks.push(bytes);
    offset += bytes.length;
  }

  sortedObjects.forEach((object) => {
    offsets[object.id] = offset;
    pushChunk(`${object.id} 0 obj\n${object.body}\n`);
    if (object.stream) {
      pushChunk("stream\n");
      pushChunk(object.stream);
      pushChunk("\nendstream\n");
    }
    pushChunk("endobj\n");
  });

  const xrefOffset = offset;
  pushChunk(`xref\n0 ${maxObjectId + 1}\n`);
  pushChunk("0000000000 65535 f \n");

  for (let objectId = 1; objectId <= maxObjectId; objectId += 1) {
    pushChunk(`${String(offsets[objectId]).padStart(10, "0")} 00000 n \n`);
  }

  pushChunk(`trailer\n<< /Size ${maxObjectId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: "application/pdf" });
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

function escapeSvgText(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&apos;";
      default:
        return character;
    }
  });
}

function createPlaceholderSvg(width, height, label, colors) {
  const fontSize = Math.max(24, width / 10);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="${colors.bg}"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${colors.fg}" font-family="Arial, sans-serif" font-size="${fontSize}">${escapeSvgText(label)}</text></svg>`;
}

function resetBatchCompressItemState(item) {
  return {
    ...item,
    status: "idle",
    resultSize: 0,
    resultName: "",
    error: "",
  };
}

function buildBatchCompressEstimateSignature(items) {
  return items.map((item) => `${item.id}:${item.size}:${item.dataUrl.length}`).join("|");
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
  const [text, setText] = useState("U途工具");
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
  const [placeholderMime, setPlaceholderMime] = useState(PLACEHOLDER_SVG_EXPORT_FORMAT.mime);
  const [placeholderQuality, setPlaceholderQuality] = useState(92);
  const [compressMime, setCompressMime] = useState("image/webp");
  const [compressQuality, setCompressQuality] = useState(82);
  const [compressBackground, setCompressBackground] = useState("#FFFFFF");
  const [compressedSize, setCompressedSize] = useState(0);
  const [imagePreview, setImagePreview] = useState(null);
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
  const [imagePdfItems, setImagePdfItems] = useState([]);
  const [imagePdfFilename, setImagePdfFilename] = useState(DEFAULT_IMAGE_PDF_FILENAME);
  const [imagePdfPageSize, setImagePdfPageSize] = useState(PDF_PAGE_PRESETS[0].id);
  const [imagePdfOrientation, setImagePdfOrientation] = useState("auto");
  const [imagePdfMarginMm, setImagePdfMarginMm] = useState(12);
  const [imagePdfQuality, setImagePdfQuality] = useState(88);
  const [imagePdfBackground, setImagePdfBackground] = useState("#FFFFFF");
  const [imagePdfLoading, setImagePdfLoading] = useState(false);
  const [imagePdfExporting, setImagePdfExporting] = useState(false);
  const [imagePdfProgress, setImagePdfProgress] = useState({ current: 0, total: 0 });
  const [imagePdfError, setImagePdfError] = useState("");
  const [batchCompressItems, setBatchCompressItems] = useState([]);
  const [batchCompressFilename, setBatchCompressFilename] = useState(DEFAULT_BATCH_IMAGE_ZIP_FILENAME);
  const [batchCompressLoading, setBatchCompressLoading] = useState(false);
  const [batchCompressExporting, setBatchCompressExporting] = useState(false);
  const [batchCompressProgress, setBatchCompressProgress] = useState({ current: 0, total: 0 });
  const [batchCompressError, setBatchCompressError] = useState("");
  const [batchCompressZipBlob, setBatchCompressZipBlob] = useState(null);
  const [batchCompressEstimates, setBatchCompressEstimates] = useState({});
  const [batchCompressEstimating, setBatchCompressEstimating] = useState(false);
  const canvasRef = useRef(null);
  const pdfDocumentRef = useRef(null);

  const selectedExportFormat =
    exportFormats.find((format) => format.mime === convertMime) || exportFormats[0] || EXPORT_FORMATS[0];
  const placeholderExportFormats = useMemo(
    () => [PLACEHOLDER_SVG_EXPORT_FORMAT, ...exportFormats],
    [exportFormats],
  );
  const selectedPlaceholderFormat =
    placeholderExportFormats.find((format) => format.mime === placeholderMime) || PLACEHOLDER_SVG_EXPORT_FORMAT;
  const selectedCompressionFormat =
    exportFormats.find((format) => format.mime === compressMime) ||
    exportFormats.find((format) => format.supportsQuality) ||
    exportFormats[0] ||
    EXPORT_FORMATS[0];
  const batchCompressEstimateSignature = useMemo(
    () => buildBatchCompressEstimateSignature(batchCompressItems),
    [batchCompressItems],
  );
  const compressionChangeLabel = useMemo(
    () => formatCompressionDelta(fileInfo?.size, compressedSize, language),
    [compressedSize, fileInfo?.size, language],
  );
  const imagePdfStats = useMemo(() => {
    if (!imagePdfItems.length) {
      return [];
    }

    const totalSize = imagePdfItems.reduce((sum, item) => sum + item.size, 0);
    const preset = getPdfPagePreset(imagePdfPageSize);
    const orientationLabel =
      imagePdfOrientation === "auto"
        ? t("自动", "Auto")
        : imagePdfOrientation === "landscape"
          ? t("横向", "Landscape")
          : t("纵向", "Portrait");

    return [
      { label: t("图片数量", "Images"), value: String(imagePdfItems.length) },
      { label: t("页数", "Pages"), value: String(imagePdfItems.length) },
      { label: t("总大小", "Total size"), value: formatBytes(totalSize) },
      { label: t("纸张", "Paper"), value: `${preset.label[language]} · ${orientationLabel}` },
    ];
  }, [imagePdfItems, imagePdfOrientation, imagePdfPageSize, language]);
  const batchCompressStats = useMemo(() => {
    if (!batchCompressItems.length) {
      return [];
    }

    const originalSize = batchCompressItems.reduce((sum, item) => sum + item.size, 0);
    const compressedItems = batchCompressItems.filter((item) => item.resultSize > 0);
    const compressedSize = compressedItems.reduce((sum, item) => sum + item.resultSize, 0);
    const estimatedItems = batchCompressItems.filter((item) => batchCompressEstimates[item.id]?.resultSize > 0);
    const estimatedSize = estimatedItems.reduce((sum, item) => sum + batchCompressEstimates[item.id].resultSize, 0);
    const hasActualResults = compressedItems.length > 0;
    const hasCompleteEstimates =
      batchCompressItems.length > 0 &&
      batchCompressItems.every((item) => batchCompressEstimates[item.id]?.resultSize > 0);
    const stats = [
      { label: t("图片数量", "Images"), value: String(batchCompressItems.length) },
      { label: t("原始总大小", "Original total"), value: formatBytes(originalSize) },
      {
        label: hasActualResults ? t("压缩后总大小", "Compressed total") : t("预估压缩后总大小", "Estimated compressed total"),
        value: hasActualResults ? formatBytes(compressedSize) : hasCompleteEstimates ? `≈ ${formatBytes(estimatedSize)}` : "-",
      },
      {
        label: hasActualResults ? t("整体变化", "Overall change") : t("预估整体变化", "Estimated overall change"),
        value: hasActualResults
          ? formatCompressionDelta(originalSize, compressedSize, language)
          : hasCompleteEstimates
            ? formatCompressionDelta(originalSize, estimatedSize, language)
            : "-",
      },
    ];

    if (batchCompressZipBlob) {
      stats.push({ label: t("ZIP 大小", "ZIP size"), value: formatBytes(batchCompressZipBlob.size) });
    }

    return stats;
  }, [batchCompressEstimates, batchCompressItems, batchCompressZipBlob, language]);
  const batchCompressEstimateComplete = useMemo(() => {
    if (!batchCompressItems.length) {
      return false;
    }

    return batchCompressItems.every((item) => Boolean(batchCompressEstimates[item.id]));
  }, [batchCompressEstimates, batchCompressItems]);
  const batchCompressEstimateHasError = useMemo(
    () => batchCompressItems.some((item) => Boolean(batchCompressEstimates[item.id]?.error)),
    [batchCompressEstimates, batchCompressItems],
  );
  const batchCompressEstimateMessage = useMemo(() => {
    if (!batchCompressItems.length) {
      return "";
    }

    if (batchCompressEstimating) {
      return t(
        "正在按当前输出格式与质量预估压缩体积，请稍候。",
        "Estimating the compressed size with the current format and quality.",
      );
    }

    if (batchCompressEstimateHasError) {
      return t(
        "部分图片暂时无法预估，仍可继续尝试实际压缩。",
        "Some images could not be estimated yet. You can still continue with the actual compression.",
      );
    }

    if (batchCompressEstimateComplete) {
      return t(
        "预估值基于当前设置在浏览器本地试算，最终 ZIP 体积会因打包开销略有差异。",
        "Estimates are calculated locally with the current settings. The final ZIP can be slightly larger because of archive overhead.",
      );
    }

    return "";
  }, [batchCompressEstimateComplete, batchCompressEstimateHasError, batchCompressEstimating, batchCompressItems.length, language]);

  useEffect(() => {
    if (!exportFormats.some((format) => format.mime === convertMime) && exportFormats.length) {
      setConvertMime(exportFormats[0].mime);
    }
  }, [convertMime, exportFormats]);

  useEffect(() => {
    if (!exportFormats.some((format) => format.mime === compressMime) && exportFormats.length) {
      setCompressMime(resolveCompressionMime("", exportFormats));
    }
  }, [compressMime, exportFormats]);

  useEffect(() => {
    if (!imagePdfItems.length) {
      setImagePdfFilename(DEFAULT_IMAGE_PDF_FILENAME);
    }
  }, [imagePdfItems.length]);

  useEffect(() => {
    if (!batchCompressItems.length) {
      setBatchCompressFilename(DEFAULT_BATCH_IMAGE_ZIP_FILENAME);
      setBatchCompressZipBlob(null);
    }
  }, [batchCompressItems.length]);

  useEffect(() => {
    setBatchCompressItems((current) => {
      if (!current.some((item) => item.status !== "idle" || item.resultSize > 0 || item.resultName || item.error)) {
        return current;
      }

      return current.map((item) => resetBatchCompressItemState(item));
    });
    setBatchCompressZipBlob(null);
    setBatchCompressError("");
    setBatchCompressProgress({ current: 0, total: 0 });
  }, [compressBackground, compressMime, compressQuality]);

  useEffect(() => {
    if (!batchCompressItems.length) {
      setBatchCompressEstimates({});
      setBatchCompressEstimating(false);
      return undefined;
    }

    let cancelled = false;
    setBatchCompressEstimates({});
    setBatchCompressEstimating(true);

    async function estimateBatchCompression() {
      for (let index = 0; index < batchCompressItems.length; index += 1) {
        const item = batchCompressItems[index];

        try {
          const { blob } = await exportCompressedImage(item.dataUrl);

          if (cancelled) {
            return;
          }

          setBatchCompressEstimates((current) => ({
            ...current,
            [item.id]: { resultSize: blob.size, error: "" },
          }));
        } catch (error) {
          if (cancelled) {
            return;
          }

          setBatchCompressEstimates((current) => ({
            ...current,
            [item.id]: {
              resultSize: 0,
              error: error.message || t("预估失败，可继续尝试实际压缩。", "Estimate failed. You can still try the actual compression."),
            },
          }));
        }

        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }

      if (!cancelled) {
        setBatchCompressEstimating(false);
      }
    }

    void estimateBatchCompression();

    return () => {
      cancelled = true;
    };
  }, [batchCompressEstimateSignature, compressBackground, compressMime, compressQuality]);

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
      setCompressedSize(0);
      setFileInfo({
        name: file.name,
        type: file.type || getMimeTypeFromDataUrl(url),
        size: file.size,
        width: image.width,
        height: image.height,
      });
      if (tool.id === "image-compress") {
        setCompressMime(resolveCompressionMime(file.type || getMimeTypeFromDataUrl(url), exportFormats));
      }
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

  function clearImagePdfQueue() {
    setImagePdfItems([]);
    setImagePdfFilename(DEFAULT_IMAGE_PDF_FILENAME);
    setImagePdfError("");
    setImagePdfProgress({ current: 0, total: 0 });
  }

  async function handleImagePdfFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) {
      return;
    }

    setImagePdfLoading(true);
    setImagePdfError("");

    try {
      const nextItems = await Promise.all(
        files.map(async (file, index) => {
          const dataUrl = await readFileAsDataUrl(file);
          const image = await loadImage(dataUrl);

          return {
            id: `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`,
            name: file.name,
            type: file.type || getMimeTypeFromDataUrl(dataUrl),
            size: file.size,
            width: image.width,
            height: image.height,
            dataUrl,
          };
        }),
      );

      setImagePdfItems((current) => [...current, ...nextItems]);
      setImagePdfFilename((current) => {
        if (current && current !== DEFAULT_IMAGE_PDF_FILENAME) {
          return current;
        }
        return files.length === 1 ? buildPdfName(files[0].name) : DEFAULT_IMAGE_PDF_FILENAME;
      });
      toast(
        t(`已加入 ${nextItems.length} 张图片。`, `${nextItems.length} image${nextItems.length > 1 ? "s" : ""} added.`),
        "success",
      );
    } catch (error) {
      setImagePdfError(error.message || t("图片读取失败。", "Failed to load the selected images."));
      toast(error.message || t("图片读取失败。", "Failed to load the selected images."), "error");
    } finally {
      event.target.value = "";
      setImagePdfLoading(false);
    }
  }

  function moveImagePdfItem(itemId, direction) {
    setImagePdfItems((current) => {
      const index = current.findIndex((item) => item.id === itemId);
      const nextIndex = index + direction;

      if (index === -1 || nextIndex < 0 || nextIndex >= current.length) {
        return current;
      }

      const nextItems = [...current];
      const [item] = nextItems.splice(index, 1);
      nextItems.splice(nextIndex, 0, item);
      return nextItems;
    });
  }

  function removeImagePdfItem(itemId) {
    setImagePdfItems((current) => current.filter((item) => item.id !== itemId));
  }

  async function exportImagesToPdf() {
    if (!imagePdfItems.length) {
      toast(t("请先上传至少一张图片。", "Upload at least one image first."), "error");
      return;
    }

    setImagePdfExporting(true);
    setImagePdfError("");
    setImagePdfProgress({ current: 0, total: imagePdfItems.length });

    try {
      const blob = await buildPdfBlobFromImages(
        imagePdfItems,
        {
          pageSize: imagePdfPageSize,
          orientation: imagePdfOrientation,
          marginMm: imagePdfMarginMm,
          quality: imagePdfQuality,
          background: imagePdfBackground,
        },
        (current, total) => setImagePdfProgress({ current, total }),
      );

      downloadBlob(buildPdfName(imagePdfFilename), blob);
      setImagePdfProgress({ current: imagePdfItems.length, total: imagePdfItems.length });
      toast(
        t(`已导出 ${imagePdfItems.length} 页 PDF。`, `Exported a ${imagePdfItems.length}-page PDF.`),
        "success",
      );
    } catch (error) {
      setImagePdfError(error.message || t("PDF 导出失败。", "Failed to export the PDF."));
      toast(error.message || t("PDF 导出失败。", "Failed to export the PDF."), "error");
    } finally {
      setImagePdfExporting(false);
    }
  }

  async function exportCompressedImage(sourceDataUrl) {
    const image = await loadImage(sourceDataUrl);
    const format = selectedCompressionFormat || getExportFormat(FALLBACK_EXPORT_MIME);
    const quality = clampQuality(compressQuality) / 100;
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error(t("当前浏览器不支持 Canvas 导出。", "This browser does not support canvas export."));
    }

    if (!format.supportsAlpha) {
      context.fillStyle = compressBackground;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.drawImage(image, 0, 0, image.width, image.height);

    return {
      blob: await canvasToBlob(canvas, format.mime, format.supportsQuality ? quality : undefined),
      format,
      width: image.width,
      height: image.height,
    };
  }

  function clearBatchCompressQueue() {
    setBatchCompressItems([]);
    setBatchCompressZipBlob(null);
    setBatchCompressError("");
    setBatchCompressProgress({ current: 0, total: 0 });
    setImagePreview(null);
  }

  function removeBatchCompressItem(itemId) {
    setBatchCompressItems((current) =>
      current
        .filter((item) => item.id !== itemId)
        .map((item) => resetBatchCompressItemState(item)),
    );
    setBatchCompressZipBlob(null);
    setBatchCompressError("");
    setBatchCompressProgress({ current: 0, total: 0 });
  }

  async function handleBatchCompressFiles(event) {
    const files = Array.from(event.target.files || []);
    if (!files.length) {
      return;
    }

    setBatchCompressLoading(true);
    setBatchCompressError("");

    try {
      const nextItems = await Promise.all(
        files.map(async (file, index) => {
          const dataUrl = await readFileAsDataUrl(file);
          const image = await loadImage(dataUrl);

          return {
            id: `${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`,
            name: file.name,
            type: file.type || getMimeTypeFromDataUrl(dataUrl),
            size: file.size,
            width: image.width,
            height: image.height,
            dataUrl,
            status: "idle",
            resultSize: 0,
            resultName: "",
            error: "",
          };
        }),
      );

      setBatchCompressItems((current) => [...current.map((item) => resetBatchCompressItemState(item)), ...nextItems]);
      setBatchCompressZipBlob(null);
      setBatchCompressProgress({ current: 0, total: 0 });
      setBatchCompressFilename((current) => {
        if (current && current !== DEFAULT_BATCH_IMAGE_ZIP_FILENAME) {
          return current;
        }
        return files.length === 1 ? buildZipName(files[0].name) : DEFAULT_BATCH_IMAGE_ZIP_FILENAME;
      });
      toast(
        t(`已加入 ${nextItems.length} 张图片。`, `${nextItems.length} image${nextItems.length > 1 ? "s" : ""} added.`),
        "success",
      );
    } catch (error) {
      setBatchCompressError(error.message || t("图片读取失败。", "Failed to load the selected images."));
      toast(error.message || t("图片读取失败。", "Failed to load the selected images."), "error");
    } finally {
      event.target.value = "";
      setBatchCompressLoading(false);
    }
  }

  async function compressBatchImages() {
    if (!batchCompressItems.length) {
      toast(t("请先上传至少一张图片。", "Upload at least one image first."), "error");
      return;
    }

    const nextItems = [];
    const zipEntries = [];

    setBatchCompressExporting(true);
    setBatchCompressError("");
    setBatchCompressZipBlob(null);
    setBatchCompressProgress({ current: 0, total: batchCompressItems.length });

    try {
      for (let index = 0; index < batchCompressItems.length; index += 1) {
        const item = batchCompressItems[index];
        setBatchCompressProgress({ current: index + 1, total: batchCompressItems.length });

        try {
          const { blob, format } = await exportCompressedImage(item.dataUrl);
          const resultName = buildDownloadName(item.name, format.extension);

          zipEntries.push({
            name: resultName,
            blob,
            lastModified: Date.now(),
          });
          nextItems.push({
            ...item,
            status: "done",
            resultSize: blob.size,
            resultName,
            error: "",
          });
        } catch (error) {
          nextItems.push({
            ...item,
            status: "error",
            resultSize: 0,
            resultName: "",
            error: error.message || t("压缩失败。", "Compression failed."),
          });
        }

        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }

      setBatchCompressItems(nextItems);

      if (!zipEntries.length) {
        throw new Error(t("没有成功压缩的图片。", "No images were compressed successfully."));
      }

      const zipBlob = await buildZipBlobFromFiles(zipEntries);
      const zipName = buildZipName(batchCompressFilename);
      setBatchCompressZipBlob(zipBlob);
      setBatchCompressProgress({ current: batchCompressItems.length, total: batchCompressItems.length });
      downloadBlob(zipName, zipBlob);

      if (zipEntries.length !== batchCompressItems.length) {
        setBatchCompressError(
          t(
            `其中 ${batchCompressItems.length - zipEntries.length} 张图片压缩失败，已跳过并继续导出 ZIP。`,
            `${batchCompressItems.length - zipEntries.length} image${batchCompressItems.length - zipEntries.length > 1 ? "s were" : " was"} skipped because compression failed.`,
          ),
        );
      }

      toast(
        t(`已压缩 ${zipEntries.length} 张图片并打包为 ZIP。`, `Compressed ${zipEntries.length} image${zipEntries.length > 1 ? "s" : ""} into one ZIP.`),
        "success",
      );
    } catch (error) {
      if (nextItems.length) {
        setBatchCompressItems(nextItems);
      }
      setBatchCompressError(error.message || t("批量压缩失败。", "Batch compression failed."));
      toast(error.message || t("批量压缩失败。", "Batch compression failed."), "error");
    } finally {
      setBatchCompressExporting(false);
    }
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

      if (tool.id === "image-compress") {
        const { blob, format } = await exportCompressedImage(imageData);
        const dataUrl = await readBlobAsDataUrl(blob);
        const nextFileName = buildDownloadName(fileInfo?.name || "image-compressed", format.extension);

        setResultData(dataUrl);
        setCompressedSize(blob.size);
        setResultFilename(nextFileName);
      } else if (tool.id === "image-convert") {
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
        const label = text || `${size.width}×${size.height}`;
        if (selectedPlaceholderFormat.mime === PLACEHOLDER_SVG_EXPORT_FORMAT.mime) {
          const svg = createPlaceholderSvg(size.width, size.height, label, colors);
          setResultData(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
        } else {
          const quality = clampQuality(placeholderQuality) / 100;
          setResultData(
            await createCanvasResult(
              size.width,
              size.height,
              (ctx, canvas) => {
                ctx.fillStyle = colors.bg;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = colors.fg;
                ctx.font = `${Math.max(24, canvas.width / 10)}px Arial, sans-serif`;
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillText(label, canvas.width / 2, canvas.height / 2);
              },
              {
                mimeType: selectedPlaceholderFormat.mime,
                quality,
                supportsQuality: selectedPlaceholderFormat.supportsQuality,
              },
            ),
          );
        }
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
    setCompressedSize(0);
    setImagePreview(null);
    clearPdfResults();
  }

  const resultDownloadName = resultData
    ? getResultDownloadName(
        tool,
        resultData,
        fileInfo?.name,
        tool.id === "image-convert" || tool.id === "image-compress" ? resultFilename : "",
      )
    : "";

  return (
    <Card
      className={
        tool.id === "image-to-pdf"
          ? "card--image-pdf-tool"
          : tool.id === "batch-image-compress"
            ? "card--batch-image-compress-tool"
          : tool.id === "image-compress"
            ? "card--image-compress-tool"
            : tool.id === "pdf-to-image"
              ? "card--pdf-image-tool"
             : ""
      }
    >
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        {tool.id !== "batch-image-compress" ? (
          <CardDescription>
            {tool.id === "image-to-pdf"
              ? t(
                  "按顺序上传多张图片，在浏览器本地合并为单个 PDF，可设置纸张尺寸、方向、边距和压缩质量。",
                  "Upload multiple images in order and merge them into a single PDF locally in the browser, with paper size, orientation, margin, and compression controls.",
                )
              : tool.id === "pdf-to-image"
              ? t(
                  "在浏览器本地把 PDF 页面渲染成 PNG、JPEG、WebP 或其他当前浏览器支持的图片格式，可选择页码范围与清晰度。",
                  "Render PDF pages locally in the browser into PNG, JPEG, WebP, or any other image formats supported by your browser, with page range and quality controls.",
                )
              : tool.id === "image-convert"
              ? t(
                  "上传图片后可在浏览器本地转换为 PNG、JPEG、WebP 或当前浏览器支持的其他导出格式，无需经过服务器。",
                  "Convert images locally in the browser to PNG, JPEG, WebP, or any other export formats your browser supports without sending files to a server.",
                )
              : tool.id === "image-compress"
              ? t(
                  "在浏览器本地压缩单张图片，支持调整输出格式、压缩质量和透明底色，便于快速减小体积并预览结果。",
                  "Compress a single image locally in the browser with output format, quality, and transparency controls for quick size reduction and preview.",
                )
              : t(
                  "所有图片操作都在浏览器本地完成，适合快速裁切、改尺寸、出图和取色。",
                  "All image operations stay in the browser, making them suitable for quick crops, resizing, exports and color picking.",
                )}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id === "image-to-pdf" ? (
          <div className="image-pdf-tool">
            <div className="image-pdf-tool__badges">
              <Badge tone="success">{t("浏览器本地处理", "Local in-browser processing")}</Badge>
              <Badge>{t("多图合并单个 PDF", "Merge multiple images into one PDF")}</Badge>
              <Badge>{t("支持调整顺序", "Reorder before export")}</Badge>
            </div>

            <div className="image-pdf-tool__layout">
              <section className="image-pdf-tool__panel">
                <Field
                  label={t("上传图片", "Upload images")}
                  hint={t("可一次选择多张图片，也可以分批继续添加；文件只在本地浏览器中处理。", "Select multiple images at once or add more in batches. Files stay in this browser only.")}
                >
                  <Input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagePdfFiles}
                    disabled={imagePdfLoading || imagePdfExporting}
                  />
                </Field>

                {imagePdfStats.length ? <StatGrid items={imagePdfStats} /> : null}

                <Field
                  label={t("PDF 文件名", "PDF filename")}
                  hint={t("自动补全 .pdf 后缀", "The .pdf extension is added automatically")}
                >
                  <Input
                    mono
                    value={imagePdfFilename}
                    onChange={(event) => setImagePdfFilename(event.target.value)}
                    disabled={imagePdfExporting}
                    placeholder={DEFAULT_IMAGE_PDF_FILENAME}
                  />
                </Field>

                <div className="two-column">
                  <Field label={t("纸张尺寸", "Paper size")}>
                    <Select
                      value={imagePdfPageSize}
                      onChange={(event) => setImagePdfPageSize(event.target.value)}
                      disabled={imagePdfExporting}
                    >
                      {PDF_PAGE_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label[language]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label={t("页面方向", "Page orientation")}>
                    <Select
                      value={imagePdfOrientation}
                      onChange={(event) => setImagePdfOrientation(event.target.value)}
                      disabled={imagePdfExporting}
                    >
                      <option value="auto">{t("自动", "Auto")}</option>
                      <option value="portrait">{t("纵向", "Portrait")}</option>
                      <option value="landscape">{t("横向", "Landscape")}</option>
                    </Select>
                  </Field>
                </div>

                <div className="two-column">
                  <Field
                    label={t("页面边距 (mm)", "Page margin (mm)")}
                    hint={t("0 到 40 mm", "From 0 to 40 mm")}
                  >
                    <Input
                      type="number"
                      min="0"
                      max="40"
                      step="0.5"
                      value={imagePdfMarginMm}
                      onChange={(event) => setImagePdfMarginMm(clampMarginMm(Number(event.target.value)))}
                      disabled={imagePdfExporting}
                    />
                  </Field>

                  <Field
                    label={t("JPEG 压缩质量", "JPEG quality")}
                    hint={t("1 到 100，越高越清晰，PDF 也更大", "1 to 100. Higher values are clearer and usually larger")}
                  >
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={imagePdfQuality}
                      onChange={(event) => setImagePdfQuality(clampQuality(Number(event.target.value)))}
                      disabled={imagePdfExporting}
                    />
                  </Field>
                </div>

                <Field
                  label={t("透明区域底色", "Transparent background")}
                  hint={t("透明像素会先铺底色，再作为 JPEG 嵌入 PDF。", "Transparent pixels are flattened onto this color before the JPEG is embedded into the PDF.")}
                >
                  <Input
                    type="color"
                    value={imagePdfBackground}
                    onChange={(event) => setImagePdfBackground(event.target.value)}
                    disabled={imagePdfExporting}
                  />
                </Field>

                <div className="button-row image-pdf-tool__actions">
                  <Button onClick={exportImagesToPdf} disabled={!imagePdfItems.length || imagePdfLoading || imagePdfExporting}>
                    {imagePdfLoading
                      ? t("读取中...", "Loading...")
                      : imagePdfExporting
                        ? t("导出中...", "Exporting...")
                        : t("导出 PDF", "Export PDF")}
                  </Button>
                  <Button variant="outline" onClick={clearImagePdfQueue} disabled={imagePdfExporting}>
                    {t("清空队列", "Clear queue")}
                  </Button>
                </div>

                {imagePdfExporting ? (
                  <p className="helper-text">
                    {t(
                      `正在处理第 ${imagePdfProgress.current} / ${imagePdfProgress.total} 张图片，请稍候。`,
                      `Processing image ${imagePdfProgress.current} / ${imagePdfProgress.total}. Please wait.`,
                    )}
                  </p>
                ) : null}

                {imagePdfError ? <p className="helper-text image-pdf-tool__error">{imagePdfError}</p> : null}
              </section>

              {imagePdfItems.length ? (
                <section className="image-pdf-tool__queue">
                  {imagePdfItems.map((item, index) => (
                    <article className="image-pdf-tool__item" key={item.id}>
                      <div className="image-pdf-tool__item-meta">
                        <div className="image-pdf-tool__item-text">
                          <div className="image-pdf-tool__item-order">{t(`第 ${index + 1} 页`, `Page ${index + 1}`)}</div>
                          <div className="image-pdf-tool__item-name">{item.name}</div>
                          <div className="image-pdf-tool__item-subtitle">
                            {`${item.width} × ${item.height} · ${formatBytes(item.size)}`}
                          </div>
                        </div>
                        <Badge tone="success">
                          {String(item.type || "image").replace("image/", "").toUpperCase()}
                        </Badge>
                      </div>

                      <div className="canvas-wrap">
                        <img src={item.dataUrl} alt={item.name} />
                      </div>

                      <div className="button-row image-pdf-tool__item-actions">
                        <Button
                          variant="outline"
                          onClick={() => moveImagePdfItem(item.id, -1)}
                          disabled={index === 0 || imagePdfLoading || imagePdfExporting}
                        >
                          {t("上移", "Move up")}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => moveImagePdfItem(item.id, 1)}
                          disabled={index === imagePdfItems.length - 1 || imagePdfLoading || imagePdfExporting}
                        >
                          {t("下移", "Move down")}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => removeImagePdfItem(item.id)}
                          disabled={imagePdfLoading || imagePdfExporting}
                        >
                          {t("移除", "Remove")}
                        </Button>
                      </div>
                    </article>
                  ))}
                </section>
              ) : (
                <div className="result-block image-pdf-tool__empty">
                  <strong>{t("上传图片后会在这里生成 PDF 队列", "Upload images and the PDF queue will appear here")}</strong>
                  <p>
                    {t(
                      "每张图片会导出为 PDF 中的单独一页。你可以先调整顺序，再统一导出一个文件。",
                      "Each image becomes its own PDF page. Reorder them first, then export a single file.",
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : tool.id === "pdf-to-image" ? (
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
        ) : tool.id !== "placeholder-image" &&
          tool.id !== "text-to-image" &&
          tool.id !== "drawing-board" &&
          tool.id !== "image-to-pdf" &&
          tool.id !== "batch-image-compress" ? (
          <Field label={t("上传图片", "Upload image")}>
            <Input type="file" accept="image/*" onChange={handleFile} />
          </Field>
        ) : null}

        {tool.id === "batch-image-compress" ? (
          <div className="batch-image-compress-tool">
            <div className="batch-image-compress-tool__badges">
              <Badge tone="success">{t("浏览器本地处理", "Local in-browser processing")}</Badge>
              <Badge>{t("批量压缩并打包 ZIP", "Batch compress into one ZIP")}</Badge>
              <Badge>{t("统一输出参数", "Shared output settings")}</Badge>
            </div>

            <div className="batch-image-compress-tool__layout">
              <section className="batch-image-compress-tool__panel">
                <Field
                  label={t("上传图片", "Upload images")}
                  hint={t(
                    "可一次选择多张图片，也可以分批继续添加；文件只在本地浏览器中处理。",
                    "Select multiple images at once or add more in batches. Files stay in this browser only.",
                  )}
                >
                  <Input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleBatchCompressFiles}
                    disabled={batchCompressLoading || batchCompressExporting}
                  />
                </Field>

                {batchCompressStats.length ? <StatGrid items={batchCompressStats} /> : null}

                {batchCompressEstimateMessage ? <p className="helper-text">{batchCompressEstimateMessage}</p> : null}

                <Field
                  label={t("ZIP 文件名", "ZIP filename")}
                  hint={t("自动补全 .zip 后缀", "The .zip extension is added automatically")}
                >
                  <Input
                    mono
                    value={batchCompressFilename}
                    onChange={(event) => setBatchCompressFilename(event.target.value)}
                    disabled={batchCompressExporting}
                    placeholder={DEFAULT_BATCH_IMAGE_ZIP_FILENAME}
                  />
                </Field>

                <div className="two-column">
                  <Field
                    label={t("输出格式", "Output format")}
                    hint={t("优先选择支持有损压缩的格式，以便明显减小体积", "Lossy formats usually reduce file size more effectively")}
                  >
                    <Select
                      value={selectedCompressionFormat.mime}
                      onChange={(event) => setCompressMime(event.target.value)}
                      disabled={batchCompressExporting}
                    >
                      {exportFormats.map((format) => (
                        <option key={format.mime} value={format.mime}>
                          {format.label[language]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  {selectedCompressionFormat.supportsQuality ? (
                    <Field
                      label={t("压缩质量", "Compression quality")}
                      hint={t("1 到 100，越低通常体积越小", "1 to 100. Lower values are usually smaller")}
                    >
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={compressQuality}
                        onChange={(event) => setCompressQuality(clampQuality(Number(event.target.value)))}
                        disabled={batchCompressExporting}
                      />
                    </Field>
                  ) : (
                    <Field
                      label={t("压缩质量", "Compression quality")}
                      hint={t("当前格式没有独立质量参数。", "This format does not expose a separate quality setting.")}
                    >
                      <Input value={t("当前格式无需设置", "Not needed for this format")} readOnly />
                    </Field>
                  )}
                </div>

                {!selectedCompressionFormat.supportsAlpha ? (
                  <Field
                    label={t("透明底填充色", "Background fill")}
                    hint={t("当原图包含透明区域时，会先铺底色再导出。", "Transparent pixels are flattened onto this color before export.")}
                  >
                    <Input
                      type="color"
                      value={compressBackground}
                      onChange={(event) => setCompressBackground(event.target.value)}
                      disabled={batchCompressExporting}
                    />
                  </Field>
                ) : null}

                <div className="button-row batch-image-compress-tool__actions">
                    <Button
                      onClick={compressBatchImages}
                      disabled={
                        !batchCompressItems.length ||
                        batchCompressLoading ||
                        batchCompressExporting ||
                        batchCompressEstimating ||
                        !batchCompressEstimateComplete
                      }
                    >
                      {batchCompressLoading
                        ? t("读取中...", "Loading...")
                        : batchCompressEstimating
                          ? t("预估中...", "Estimating...")
                        : batchCompressExporting
                          ? t("压缩并打包中...", "Compressing and packing...")
                          : t("压缩并下载 ZIP", "Compress and download ZIP")}
                  </Button>
                  {batchCompressZipBlob ? (
                    <Button
                      variant="outline"
                      onClick={() => downloadBlob(buildZipName(batchCompressFilename), batchCompressZipBlob)}
                      disabled={batchCompressExporting}
                    >
                      {t("重新下载 ZIP", "Download ZIP again")}
                    </Button>
                  ) : null}
                  <Button variant="outline" onClick={clearBatchCompressQueue} disabled={batchCompressExporting}>
                    {t("清空队列", "Clear queue")}
                  </Button>
                </div>

                {batchCompressExporting ? (
                  <p className="helper-text">
                    {t(
                      `正在处理第 ${batchCompressProgress.current} / ${batchCompressProgress.total} 张图片，请稍候。`,
                      `Processing image ${batchCompressProgress.current} / ${batchCompressProgress.total}. Please wait.`,
                    )}
                  </p>
                ) : null}

                {batchCompressError ? <p className="helper-text batch-image-compress-tool__error">{batchCompressError}</p> : null}

                <p className="helper-text">
                  {t(
                    "压缩不会改动原图尺寸；如果还需要缩小像素尺寸，建议先压缩，再配合“图片缩放”处理。",
                    "Compression keeps the original dimensions. If you also need smaller pixel dimensions, pair it with Image Resize after compression.",
                  )}
                </p>
              </section>

              {batchCompressItems.length ? (
                <section className="batch-image-compress-tool__queue" style={{ gridTemplateColumns: "minmax(0, 1fr)" }}>
                  {batchCompressItems.map((item, index) => {
                    const estimate = batchCompressEstimates[item.id];
                    const nextResultName = item.resultName || buildDownloadName(item.name, selectedCompressionFormat.extension);
                    const sizeLabel = item.resultSize
                      ? formatBytes(item.resultSize)
                      : estimate?.resultSize
                        ? `≈ ${formatBytes(estimate.resultSize)}`
                        : "-";
                    const deltaLabel = item.resultSize
                      ? formatCompressionDelta(item.size, item.resultSize, language)
                      : estimate?.resultSize
                        ? formatCompressionDelta(item.size, estimate.resultSize, language)
                        : "-";
                    const itemStats = [
                      { label: t("原始大小", "Original size"), value: formatBytes(item.size) },
                      { label: t("压缩后大小", "Compressed size"), value: sizeLabel },
                      { label: t("体积变化", "Size change"), value: deltaLabel },
                      { label: t("输出文件", "Output file"), value: nextResultName },
                    ];

                    return (
                      <article className="batch-image-compress-tool__item" key={item.id}>
                        <div className="batch-image-compress-tool__item-meta">
                          <div className="batch-image-compress-tool__item-copy">
                            <div className="batch-image-compress-tool__item-order">{t(`图片 ${index + 1}`, `Image ${index + 1}`)}</div>
                            <div className="batch-image-compress-tool__item-name" style={{ overflowWrap: "anywhere" }}>
                              {item.name}
                            </div>
                            <div className="batch-image-compress-tool__item-subtitle" style={{ overflowWrap: "anywhere" }}>
                              {`${String(item.type || "image").replace("image/", "").toUpperCase()} · ${item.width} × ${item.height} · ${formatBytes(item.size)}`}
                            </div>
                          </div>
                          <Badge
                            tone={
                              item.status === "done"
                                ? item.resultSize > item.size
                                  ? "warning"
                                  : "success"
                                : item.status === "error"
                                  ? "warning"
                                  : "default"
                            }
                          >
                            {item.status === "done"
                              ? item.resultSize > item.size
                                ? t("已完成，体积变大", "Done, larger")
                                : t("已完成", "Done")
                              : item.status === "error"
                                ? t("失败", "Failed")
                                : t("待处理", "Pending")}
                          </Badge>
                        </div>

                        <button
                          type="button"
                          className="image-compress-tool__preview-shell"
                          onClick={() =>
                            setImagePreview({
                              src: item.dataUrl,
                              title: t("原图预览", "Original image preview"),
                              meta: `${String(item.type || "image").replace("image/", "").toUpperCase()} · ${item.width} × ${item.height} · ${formatBytes(item.size)}`,
                            })
                          }
                        >
                          <img src={item.dataUrl} alt={item.name} />
                          <span className="image-compress-tool__preview-hint">{t("点击查看大图", "Click to enlarge")}</span>
                        </button>

                        <div className="stat-grid stat-grid--compact">
                          {itemStats.map((stat, statIndex) => {
                            const isOutputRow = statIndex === itemStats.length - 1;
                            return (
                              <div
                                className="stat stat--compact"
                                key={stat.label}
                                style={isOutputRow ? { gridColumn: "1 / -1", display: "grid", gap: 4 } : undefined}
                              >
                                <div className="stat__label">{stat.label}</div>
                                <div
                                  className="stat__value"
                                  style={
                                    isOutputRow
                                      ? { marginTop: 0, textAlign: "left", overflowWrap: "anywhere", wordBreak: "break-word" }
                                      : undefined
                                  }
                                >
                                  {stat.value}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {item.error ? <p className="helper-text batch-image-compress-tool__item-error">{item.error}</p> : null}
                        {!item.error && estimate?.error ? (
                          <p className="helper-text batch-image-compress-tool__item-error">{estimate.error}</p>
                        ) : null}

                        <div className="button-row batch-image-compress-tool__item-actions">
                          <Button
                            variant="outline"
                            onClick={() => removeBatchCompressItem(item.id)}
                            disabled={batchCompressLoading || batchCompressExporting}
                          >
                            {t("移除", "Remove")}
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </section>
              ) : (
                <div className="result-block batch-image-compress-tool__empty">
                  <strong>{t("上传图片后会在这里生成批量压缩队列", "Upload images and the batch queue will appear here")}</strong>
                  <p>
                    {t(
                      "统一设置格式与质量后，点击“压缩并下载 ZIP”，系统会在本地压缩每张图片并打包成一个 ZIP。",
                      'Choose a shared format and quality, then click "Compress and download ZIP" to compress each image locally and pack everything into one archive.',
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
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

        {tool.id === "image-compress" ? (
          <div className="image-compress-tool">
            {fileInfo ? (
              <div className="image-compress-tool__info-grid">
                <section className="image-compress-tool__info-panel image-compress-tool__info-panel--before">
                  <div className="image-compress-tool__info-head">
                    <div>
                      <div className="image-compress-tool__info-kicker">{t("压缩前", "Before compression")}</div>
                      <div className="image-compress-tool__info-title">{t("原图信息", "Original image info")}</div>
                    </div>
                    <Badge>{t("原图", "Original")}</Badge>
                  </div>
                  <StatGrid
                    compact
                    items={[
                      { label: t("文件名", "File"), value: fileInfo.name },
                      { label: t("原始格式", "Source format"), value: fileInfo.type || "-" },
                      { label: t("原始尺寸", "Dimensions"), value: `${fileInfo.width} × ${fileInfo.height}` },
                      { label: t("原始大小", "Original size"), value: formatBytes(fileInfo.size) },
                    ]}
                  />
                </section>

                <section className="image-compress-tool__info-panel image-compress-tool__info-panel--after">
                  <div className="image-compress-tool__info-head">
                    <div>
                      <div className="image-compress-tool__info-kicker">{t("压缩后", "After compression")}</div>
                      <div className="image-compress-tool__info-title">{t("结果信息", "Result info")}</div>
                    </div>
                    <Badge tone={resultData && compressedSize > (fileInfo?.size || 0) ? "default" : "success"}>
                      {resultData ? compressionChangeLabel : t("等待结果", "Waiting")}
                    </Badge>
                  </div>
                  <StatGrid
                    compact
                    items={[
                      { label: t("压缩后大小", "Compressed size"), value: resultData ? formatBytes(compressedSize) : "-" },
                      { label: t("体积变化", "Size change"), value: resultData ? compressionChangeLabel : "-" },
                      { label: t("输出格式", "Output format"), value: resultData ? selectedCompressionFormat.extension.toUpperCase() : "-" },
                      { label: t("结果尺寸", "Result dimensions"), value: resultData ? `${fileInfo.width} × ${fileInfo.height}` : "-" },
                    ]}
                  />
                </section>
              </div>
            ) : null}

            <div className="image-compress-tool__controls">
              <div className="button-row image-compress-tool__primary-actions">
                <Button onClick={runImageAction}>{t("开始压缩", "Compress image")}</Button>
                <Button variant="outline" onClick={clearGenerated}>
                  {t("清空结果", "Clear result")}
                </Button>
              </div>

              <div className="two-column">
                <Field
                  label={t("输出格式", "Output format")}
                  hint={t("优先选择支持有损压缩的格式，以便明显减小体积", "Lossy formats usually reduce file size more effectively")}
                >
                  <Select value={selectedCompressionFormat.mime} onChange={(event) => setCompressMime(event.target.value)}>
                    {exportFormats.map((format) => (
                      <option key={format.mime} value={format.mime}>
                        {format.label[language]}
                      </option>
                    ))}
                  </Select>
                </Field>

                {selectedCompressionFormat.supportsQuality ? (
                  <Field
                    label={t("压缩质量", "Compression quality")}
                    hint={t("1 到 100，越低通常体积越小", "1 to 100. Lower values are usually smaller")}
                  >
                    <Input
                      type="number"
                      min="1"
                      max="100"
                      value={compressQuality}
                      onChange={(event) => setCompressQuality(clampQuality(Number(event.target.value)))}
                    />
                  </Field>
                ) : (
                  <Field
                    label={t("压缩质量", "Compression quality")}
                    hint={t("当前格式没有独立质量参数。", "This format does not expose a separate quality setting.")}
                  >
                    <Input value={t("当前格式无需设置", "Not needed for this format")} readOnly />
                  </Field>
                )}
              </div>

              {!selectedCompressionFormat.supportsAlpha ? (
                <Field
                  label={t("透明底填充色", "Background fill")}
                  hint={t("当原图包含透明区域时，会先铺底色再导出。", "Transparent pixels are flattened onto this color before export.")}
                >
                  <Input type="color" value={compressBackground} onChange={(event) => setCompressBackground(event.target.value)} />
                </Field>
              ) : null}

              <section className="image-compress-tool__compare" aria-label={t("压缩前后对比", "Compression comparison")}>
                  <article className="image-compress-tool__card image-compress-tool__card--before">
                    <div className="image-compress-tool__card-head">
                      <div className="image-compress-tool__card-copy">
                        <div className="image-compress-tool__card-title">{t("压缩前", "Before compression")}</div>
                        <div className="image-compress-tool__card-meta">
                          {fileInfo
                            ? `${(fileInfo.type || getMimeTypeFromDataUrl(imageData) || "image")
                              .replace("image/", "")
                              .toUpperCase()} · ${fileInfo.width} × ${fileInfo.height} · ${formatBytes(fileInfo.size)}`
                            : t("上传图片后会显示原图格式、尺寸和体积。", "Upload an image to show its format, dimensions, and file size.")}
                        </div>
                      </div>
                      <Badge>{t("原图", "Original")}</Badge>
                    </div>

                    <button
                      type="button"
                      className="image-compress-tool__preview-shell"
                      onClick={() =>
                        imageData
                          ? setImagePreview({
                              src: imageData,
                              title: t("压缩前预览", "Before compression preview"),
                              meta: `${(fileInfo.type || getMimeTypeFromDataUrl(imageData) || "image")
                                .replace("image/", "")
                                .toUpperCase()} · ${fileInfo.width} × ${fileInfo.height} · ${formatBytes(fileInfo.size)}`,
                            })
                          : undefined
                      }
                      disabled={!imageData}
                    >
                      {imageData ? (
                        <>
                          <img src={imageData} alt={t("压缩前预览", "Before compression preview")} />
                          <span className="image-compress-tool__preview-hint">{t("点击查看大图", "Click to enlarge")}</span>
                        </>
                      ) : (
                        <div className="image-compress-tool__preview-empty">
                          <strong>{t("原图预览", "Original preview")}</strong>
                          <p>{t("选择本地图片后，这里会展示压缩前的原图。", "Choose a local image to preview the original here before compression.")}</p>
                        </div>
                      )}
                    </button>

                    <div className="image-compress-tool__card-status">
                      <span className="image-compress-tool__card-status-label">{t("当前状态", "Current status")}</span>
                      <strong>
                        {fileInfo
                          ? t("保持原始格式与体积，用于对照。", "Keeps the original format and size for reference.")
                          : t("等待上传图片。", "Waiting for an image upload.")}
                      </strong>
                    </div>

                    <div className="button-row image-compress-tool__card-actions">
                      {imageData ? (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setImagePreview({
                              src: imageData,
                              title: t("压缩前预览", "Before compression preview"),
                              meta: `${(fileInfo.type || getMimeTypeFromDataUrl(imageData) || "image")
                                .replace("image/", "")
                                .toUpperCase()} · ${fileInfo.width} × ${fileInfo.height} · ${formatBytes(fileInfo.size)}`,
                            })
                          }
                        >
                          {t("查看原图", "Preview original")}
                        </Button>
                      ) : null}
                    </div>
                  </article>

                  <article className="image-compress-tool__card image-compress-tool__card--after">
                    <div className="image-compress-tool__card-head">
                      <div className="image-compress-tool__card-copy">
                        <div className="image-compress-tool__card-title">{t("压缩后", "After compression")}</div>
                        <div className="image-compress-tool__card-meta">
                          {resultData
                            ? `${selectedCompressionFormat.extension.toUpperCase()} · ${fileInfo.width} × ${fileInfo.height} · ${formatBytes(compressedSize)}`
                            : t("生成结果后会在这里显示新的格式和体积。", "The new format and size will appear here after compression.")}
                        </div>
                      </div>
                      <Badge tone={resultData && compressedSize > (fileInfo?.size || 0) ? "default" : "success"}>
                        {resultData ? compressionChangeLabel : t("等待结果", "Waiting")}
                      </Badge>
                    </div>

                    <button
                      type="button"
                      className="image-compress-tool__preview-shell image-compress-tool__preview-shell--result"
                      onClick={() =>
                        resultData
                          ? setImagePreview({
                              src: resultData,
                              title: t("压缩后预览", "After compression preview"),
                              meta: `${selectedCompressionFormat.extension.toUpperCase()} · ${fileInfo?.width || "-"} × ${fileInfo?.height || "-"} · ${formatBytes(compressedSize)}`,
                            })
                          : undefined
                      }
                      disabled={!resultData}
                    >
                      {resultData ? (
                        <>
                          <img src={resultData} alt={t("压缩后预览", "After compression preview")} />
                          <span className="image-compress-tool__preview-hint">{t("点击查看大图", "Click to enlarge")}</span>
                        </>
                      ) : (
                        <div className="image-compress-tool__preview-empty">
                          <strong>{t("压缩后预览", "Compressed preview")}</strong>
                          <p>
                            {t(
                              "选择格式与质量后点击“开始压缩”，这里会展示结果图和体积变化。",
                              'Choose the format and quality, then click "Compress image" to preview the result and size change here.',
                            )}
                          </p>
                        </div>
                      )}
                    </button>

                    <div className="image-compress-tool__card-status image-compress-tool__card-status--result">
                      <span className="image-compress-tool__card-status-label">{t("结果判断", "Result status")}</span>
                      <strong>
                        {resultData
                          ? compressedSize > (fileInfo?.size || 0)
                            ? t("当前参数下文件变大了，建议降低质量或改用 JPEG。", "This output is larger than the original. Try lowering quality or switching to JPEG.")
                            : t("当前结果已生成，可继续调整参数重新压缩。", "The result is ready. Adjust the settings and compress again if needed.")
                          : t("压缩完成后，这里会给出结果提示。", "A result hint will appear here after compression.")}
                      </strong>
                    </div>

                    <div className="button-row image-compress-tool__card-actions">
                      {resultData ? (
                        <>
                          <Button variant="outline" onClick={() => downloadDataUrl(resultDownloadName, resultData)}>
                            {t("下载压缩结果", "Download compressed file")}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() =>
                              setImagePreview({
                                src: resultData,
                                title: t("压缩后预览", "After compression preview"),
                                meta: `${selectedCompressionFormat.extension.toUpperCase()} · ${fileInfo?.width || "-"} × ${fileInfo?.height || "-"} · ${formatBytes(compressedSize)}`,
                              })
                            }
                          >
                            {t("查看结果图", "Preview result")}
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </article>
                </section>

              <p className="helper-text">
                {t(
                  "压缩不会改动原图尺寸；若你还需要减小像素尺寸，可以继续配合“图片缩放”或“图片格式转换”使用。",
                  "Compression keeps the original dimensions. If you also need smaller pixel dimensions, pair it with Image Resize or Image Format Converter.",
                )}
              </p>
            </div>
          </div>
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
            {tool.id === "placeholder-image" ? (
              <>
                <div className="two-column">
                  <Field
                    label={t("输出格式", "Output format")}
                    hint={t("可选择 SVG 或当前浏览器支持导出的位图格式", "Choose SVG or any bitmap format this browser can export")}
                  >
                    <Select value={selectedPlaceholderFormat.mime} onChange={(event) => setPlaceholderMime(event.target.value)}>
                      {placeholderExportFormats.map((format) => (
                        <option key={format.mime} value={format.mime}>
                          {format.label[language]}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  {selectedPlaceholderFormat.supportsQuality ? (
                    <Field
                      label={t("压缩质量", "Compression quality")}
                      hint={t("1 到 100，越高越清晰，体积也通常更大", "1 to 100. Higher values are usually clearer and larger.")}
                    >
                      <Input
                        type="number"
                        min="1"
                        max="100"
                        value={placeholderQuality}
                        onChange={(event) => setPlaceholderQuality(clampQuality(Number(event.target.value)))}
                      />
                    </Field>
                  ) : null}
                </div>

                <p className="helper-text">
                  {t(
                    `当前可导出：${placeholderExportFormats.map((format) => format.label.zh).join(" / ")}。`,
                    `Available exports: ${placeholderExportFormats.map((format) => format.label.en).join(" / ")}.`,
                  )}
                </p>
              </>
            ) : null}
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

        {tool.id !== "drawing-board" &&
        tool.id !== "color-picker" &&
        tool.id !== "pdf-to-image" &&
        tool.id !== "image-to-pdf" &&
        tool.id !== "image-compress" &&
        tool.id !== "batch-image-compress" ? (
          <div className="button-row">
            <Button onClick={runImageAction}>
              {tool.id === "nine-grid"
                ? t("切分九宫格", "Create 9-grid")
                : tool.id === "image-compress"
                  ? t("开始压缩", "Compress image")
                : tool.id === "image-convert"
                  ? t("开始转换", "Convert image")
                  : t("生成结果", "Generate result")}
            </Button>
            <Button variant="outline" onClick={clearGenerated}>
              {t("清空结果", "Clear result")}
            </Button>
            {resultData && tool.id !== "image-compress" ? (
              <Button variant="outline" onClick={() => downloadDataUrl(resultDownloadName, resultData)}>
                {tool.id === "image-convert"
                  ? t("下载转换结果", "Download converted file")
                  : t("下载结果", "Download result")}
              </Button>
            ) : null}
          </div>
        ) : null}

        {imageData &&
        tool.id !== "color-picker" &&
        tool.id !== "drawing-board" &&
        tool.id !== "image-compress" &&
        tool.id !== "batch-image-compress" &&
        tool.id !== "pdf-to-image" &&
        tool.id !== "image-to-pdf" ? (
          <div className="canvas-wrap">
            <img src={imageData} alt="source" />
          </div>
        ) : null}

        {resultData && tool.id !== "image-compress" && tool.id !== "pdf-to-image" && tool.id !== "image-to-pdf" ? (
          <div className="canvas-wrap">
            <img src={resultData} alt="result" />
          </div>
        ) : null}

        {samples.length && tool.id !== "pdf-to-image" && tool.id !== "image-to-pdf" && tool.id !== "batch-image-compress" ? (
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

        <Modal
          open={Boolean(imagePreview)}
          onClose={() => setImagePreview(null)}
          title={imagePreview?.title || t("图片预览", "Image preview")}
        >
          {imagePreview ? (
            <div className="image-compress-tool__modal">
              <div className="image-compress-tool__modal-stage">
                <img src={imagePreview.src} alt={imagePreview.title} />
              </div>
              {imagePreview.meta ? <p className="image-compress-tool__modal-meta">{imagePreview.meta}</p> : null}
            </div>
          ) : null}
        </Modal>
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
