import { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Image as ImageIcon,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  EXIF_LIMITS,
  createSampleExifJpeg,
  parseImageExif,
  stripImageMetadata,
} from "../lib/image-exif";
import "./local-tools.css";
import "./image-exif.css";

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadUint8Array(filename, bytes, mime) {
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function buildRichSamplePhotoBytes() {
  const baseExifJpeg = createSampleExifJpeg();
  // Extract APP1 segment from createSampleExifJpeg() (starts at byte 2)
  const app1Len = ((baseExifJpeg[4] << 8) | baseExifJpeg[5]) + 2;
  const app1Segment = baseExifJpeg.subarray(2, 2 + app1Len);

  if (typeof document === "undefined") {
    return baseExifJpeg;
  }

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 320;
    const ctx = canvas.getContext("2d");
    if (!ctx) return baseExifJpeg;

    const grad = ctx.createLinearGradient(0, 0, 480, 320);
    grad.addColorStop(0, "#1d4ed8");
    grad.addColorStop(0.55, "#0ea5e9");
    grad.addColorStop(1, "#14b8a6");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 480, 320);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.arc(370, 90, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.lineTo(140, 170);
    ctx.lineTo(270, 235);
    ctx.lineTo(390, 145);
    ctx.lineTo(480, 225);
    ctx.lineTo(480, 320);
    ctx.lineTo(0, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "600 18px sans-serif";
    ctx.fillText("UTool Sample Photo · EXIF + GPS", 24, 44);
    ctx.font = "13px monospace";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText("35mm · f/1.8 · 1/250 s · ISO 100", 24, 70);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.92),
    );
    if (!blob) return baseExifJpeg;
    const rawJpeg = new Uint8Array(await blob.arrayBuffer());
    if (rawJpeg[0] !== 0xff || rawJpeg[1] !== 0xd8) return baseExifJpeg;

    const combined = new Uint8Array(2 + app1Segment.length + (rawJpeg.length - 2));
    combined[0] = 0xff;
    combined[1] = 0xd8;
    combined.set(app1Segment, 2);
    combined.set(rawJpeg.subarray(2), 2 + app1Segment.length);
    return combined;
  } catch {
    return baseExifJpeg;
  }
}

export function ImageExifTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [fileName, setFileName] = useState("");
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [rawBytes, setRawBytes] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [exifInfo, setExifInfo] = useState(null);
  const [stripResult, setStripResult] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [groupFilter, setGroupFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [status, setStatus] = useState({
    tone: "note",
    message: t(
      "选择或拖入本地图片（支持 JPG / WebP / PNG / TIFF），立即解析相机拍摄参数、GPS 坐标与全部 EXIF 标签；图片仅在浏览器本地处理。",
      "Drop or choose a local image (JPG / WebP / PNG / TIFF) to inspect camera metadata, GPS coordinates, and strip EXIF losslessly in your browser.",
    ),
  });

  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function loadBinaryImage(bytes, name, mime) {
    if (bytes.length > EXIF_LIMITS.maxFileBytes) {
      throw new Error(t("图片体积不能超过 50 MB。", "Image exceeds 50 MB limit."));
    }
    const parsed = parseImageExif(bytes);
    const nextMime =
      mime ||
      (parsed.format === "webp"
        ? "image/webp"
        : parsed.format === "png"
          ? "image/png"
          : "image/jpeg");

    const blob = new Blob([bytes], { type: nextMime });
    const nextUrl = URL.createObjectURL(blob);

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setRawBytes(bytes);
    setFileName(name);
    setMimeType(nextMime);
    setExifInfo(parsed);
    setStripResult(null);
    setGroupFilter("all");
    setSearchQuery("");

    if (parsed.hasExif) {
      setStatus({
        tone: "success",
        message: t(
          `解析完成：共检出 ${parsed.tags.length} 个 EXIF 标签${parsed.summary.gps ? "（含 GPS 位置隐私信息）" : ""}。`,
          `Parsed ${parsed.tags.length} EXIF tag(s)${parsed.summary.gps ? " (GPS coordinates detected)" : ""}.`,
        ),
      });
    } else {
      setStatus({
        tone: "note",
        message: t(
          "已加载图片，未检测到 EXIF 标签（社交软件转发图片通常已自动抹除 EXIF）。",
          "Image loaded. No EXIF tags found (common for images downloaded from social platforms).",
        ),
      });
    }
  }

  async function handleFile(file) {
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      loadBinaryImage(new Uint8Array(buffer), file.name, file.type);
    } catch (error) {
      setStatus({ tone: "error", message: error.message });
      toast(error.message, "error");
    }
  }

  async function handleLoadSample() {
    try {
      const sampleBytes = await buildRichSamplePhotoBytes();
      loadBinaryImage(sampleBytes, "utool-sample-photo.jpg", "image/jpeg");
      toast(t("已加载内置示例照片", "Sample photo loaded"), "success");
    } catch (error) {
      toast(error.message || t("示例加载失败", "Failed to load sample"), "error");
    }
  }

  function handleClear() {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return "";
    });
    setRawBytes(null);
    setFileName("");
    setExifInfo(null);
    setStripResult(null);
    setSearchQuery("");
    setStatus({
      tone: "note",
      message: t(
        "已清空当前图片，可重新上传或加载内置示例。",
        "Cleared. Upload another image or load the built-in sample.",
      ),
    });
  }

  function handleStripAndDownload() {
    if (!rawBytes || !exifInfo) return;
    try {
      const result = stripImageMetadata(rawBytes);
      const ext = result.format === "webp" ? "webp" : result.format === "png" ? "png" : "jpg";
      const baseName = fileName.replace(/\.[^.]+$/, "") || "image";
      const outName = `${baseName}-no-exif.${ext}`;
      const mime =
        result.format === "webp"
          ? "image/webp"
          : result.format === "png"
            ? "image/png"
            : "image/jpeg";

      downloadUint8Array(outName, result.cleanedBytes, mime);
      const verifiedAfter = parseImageExif(result.cleanedBytes);
      setStripResult({
        ...result,
        outName,
        remainingTags: verifiedAfter.tags.length,
      });
      toast(
        t("已无损清除元数据并开始下载", "Metadata stripped losslessly and download started"),
        "success",
      );
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function handleCopyJson() {
    if (!exifInfo) return;
    const payload = {
      fileName,
      format: exifInfo.format,
      width: exifInfo.width,
      height: exifInfo.height,
      fileSize: exifInfo.fileSize,
      summary: exifInfo.summary,
      tags: exifInfo.tags.map((tag) => ({
        tagId: tag.hexId,
        ifd: tag.ifd,
        name: tag.name,
        label: language === "en" ? tag.labelEn : tag.labelZh,
        value: tag.displayValue,
      })),
    };
    try {
      await copyText(JSON.stringify(payload, null, 2));
      toast(t("已复制 EXIF JSON", "EXIF JSON copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function handleDownloadJson() {
    if (!exifInfo) return;
    const payload = {
      fileName,
      format: exifInfo.format,
      width: exifInfo.width,
      height: exifInfo.height,
      fileSize: exifInfo.fileSize,
      summary: exifInfo.summary,
      tags: exifInfo.tags,
    };
    const baseName = fileName.replace(/\.[^.]+$/, "") || "exif";
    downloadTextFile(`${baseName}-exif.json`, JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
  }

  const filteredTags = useMemo(() => {
    if (!exifInfo) return [];
    const keyword = searchQuery.trim().toLowerCase();
    return exifInfo.tags.filter((tag) => {
      if (groupFilter !== "all" && tag.group !== groupFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        tag.name.toLowerCase().includes(keyword) ||
        tag.labelZh.toLowerCase().includes(keyword) ||
        tag.labelEn.toLowerCase().includes(keyword) ||
        tag.hexId.toLowerCase().includes(keyword) ||
        String(tag.displayValue).toLowerCase().includes(keyword)
      );
    });
  }, [exifInfo, groupFilter, searchQuery]);

  const hudItems = useMemo(() => {
    if (!exifInfo) return [];
    const s = exifInfo.summary;
    return [
      { label: t("拍摄设备", "Camera"), value: s.camera || "—" },
      { label: t("镜头型号", "Lens"), value: s.lens || "—" },
      { label: t("光圈", "Aperture"), value: s.aperture || "—" },
      { label: t("快门速度", "Shutter"), value: s.shutter || "—" },
      { label: t("ISO 感光度", "ISO"), value: s.iso || "—" },
      { label: t("焦距", "Focal Length"), value: s.focalLength || "—" },
      { label: t("拍摄时间", "Date Taken"), value: s.takenAt || "—" },
      { label: t("处理软件", "Software"), value: s.software || "—" },
    ];
  }, [exifInfo, language]);

  return (
    <Card className="workspace-card--compact">
      <CardContent className="local-tool__content">
        <div
          className={`local-tool__drop ${dragging ? "local-tool__drop--active" : ""}`}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer?.files?.[0];
            if (file) handleFile(file);
          }}
        >
          <ImageIcon size={28} />
          <p className="local-tool__filename">
            {fileName
              ? t(`当前文件：${fileName}`, `Current file: ${fileName}`)
              : t(
                  "拖入照片到此处，或点击下方按钮选择图片（支持 JPG / WebP / PNG / TIFF）",
                  "Drag and drop a photo here, or choose a file (JPG / WebP / PNG / TIFF)",
                )}
          </p>
          <div className="exif-tool__drop-actions">
            <Button onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} />
              {t("选择图片", "Choose image")}
            </Button>
            <Button variant="outline" onClick={handleLoadSample}>
              <FlaskConical size={16} />
              {t("加载内置示例照片", "Load sample photo")}
            </Button>
            {exifInfo ? (
              <Button variant="ghost" onClick={handleClear}>
                <Eraser size={16} />
                {t("清空", "Clear")}
              </Button>
            ) : null}
          </div>
          <input
            ref={fileInputRef}
            className="exif-tool__file-input"
            type="file"
            accept="image/jpeg,image/webp,image/png,image/tiff,.jpg,.jpeg,.webp,.png,.tif,.tiff"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) handleFile(file);
            }}
          />
        </div>

        <p role="status" className={`local-tool__${status.tone}`}>
          {status.message}
        </p>

        {exifInfo ? (
          <>
            <div className="exif-tool__overview">
              <div className="exif-tool__preview-card">
                <div className="exif-tool__preview-box">
                  {previewUrl ? <img src={previewUrl} alt={fileName} /> : null}
                </div>
                <div className="exif-tool__file-meta">
                  <strong>{fileName}</strong>
                  <span>
                    {t("尺寸：", "Dimensions: ")}
                    {exifInfo.width && exifInfo.height
                      ? `${exifInfo.width} × ${exifInfo.height} px`
                      : t("未知", "Unknown")}
                  </span>
                  <span>
                    {t("文件大小：", "Size: ")}
                    {formatBytes(exifInfo.fileSize)}
                  </span>
                </div>
                <div className="exif-tool__badges">
                  <Badge tone="accent">{exifInfo.format.toUpperCase()}</Badge>
                  {exifInfo.byteOrder ? <Badge>{exifInfo.byteOrder}</Badge> : null}
                  {exifInfo.hasExif ? (
                    <Badge tone="success">{exifInfo.tags.length} EXIF</Badge>
                  ) : (
                    <Badge>{t("无 EXIF", "No EXIF")}</Badge>
                  )}
                  {exifInfo.hasXmp ? <Badge>XMP</Badge> : null}
                  {exifInfo.hasIptc ? <Badge>IPTC</Badge> : null}
                </div>
              </div>

              <div className="exif-tool__hud-grid">
                {hudItems.map((item) => (
                  <div className="exif-tool__hud-item" key={item.label}>
                    <span className="exif-tool__hud-label">{item.label}</span>
                    <span className="exif-tool__hud-value">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {exifInfo.summary.gps ? (
              <div className="exif-tool__privacy-bar exif-tool__privacy-bar--warn">
                <div className="exif-tool__privacy-copy">
                  <strong>
                    <ShieldAlert size={16} />
                    {t("检测到 GPS 地理位置隐私信息", "GPS Location Metadata Detected")}
                  </strong>
                  <span>
                    <MapPin size={13} style={{ display: "inline", verticalAlign: "-2px" }} />{" "}
                    {exifInfo.summary.gps.latitudeText}, {exifInfo.summary.gps.longitudeText}
                    {exifInfo.summary.gps.altitudeText
                      ? ` · ${t("海拔", "Alt")} ${exifInfo.summary.gps.altitudeText}`
                      : ""}
                    {` (${exifInfo.summary.gps.latitude}, ${exifInfo.summary.gps.longitude})`}
                  </span>
                </div>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const coords = `${exifInfo.summary.gps.latitude}, ${exifInfo.summary.gps.longitude}`;
                      copyText(coords)
                        .then(() => toast(t("已复制经纬度", "Coordinates copied"), "success"))
                        .catch(() => toast(t("复制失败", "Copy failed"), "error"));
                    }}
                  >
                    <Copy size={14} />
                    {t("复制经纬度", "Copy coordinates")}
                  </Button>
                  {exifInfo.losslessStripSupported ? (
                    <Button size="sm" onClick={handleStripAndDownload}>
                      <ShieldCheck size={14} />
                      {t("无损清除 EXIF 并下载", "Strip EXIF & download")}
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : exifInfo.losslessStripSupported &&
              (exifInfo.hasExif || exifInfo.hasXmp || exifInfo.hasIptc || exifInfo.hasComment || exifInfo.hasTextMeta) ? (
              <div className="exif-tool__privacy-bar">
                <div className="exif-tool__privacy-copy">
                  <strong>
                    <Camera size={16} />
                    {t("包含设备或文本元数据", "Device or Text Metadata Present")}
                  </strong>
                  <span>
                    {t(
                      "分享原图前可一键无损剔除 EXIF / XMP / IPTC / 注释段，画质零损失。",
                      "Strip EXIF, XMP, IPTC, and comment segments losslessly before sharing.",
                    )}
                  </span>
                </div>
                <Button size="sm" onClick={handleStripAndDownload}>
                  <ShieldCheck size={14} />
                  {t("无损清除 EXIF 并下载", "Strip EXIF & download")}
                </Button>
              </div>
            ) : (
              <div className="exif-tool__privacy-bar exif-tool__privacy-bar--clean">
                <div className="exif-tool__privacy-copy">
                  <strong>
                    <ShieldCheck size={16} />
                    {t("未发现敏感 EXIF 元数据", "No EXIF Metadata Found")}
                  </strong>
                  <span>
                    {t(
                      "当前图片未包含可解析的拍摄设备或 GPS 信息。",
                      "No readable camera or GPS EXIF tags were found in this image.",
                    )}
                  </span>
                </div>
              </div>
            )}

            {stripResult ? (
              <div className="exif-tool__privacy-bar exif-tool__privacy-bar--clean">
                <div className="exif-tool__privacy-copy">
                  <strong>
                    <ShieldCheck size={16} />
                    {t(`已无损导出脱敏图片：${stripResult.outName}`, `Exported clean image: ${stripResult.outName}`)}
                  </strong>
                  <span>
                    {t(
                      `原体积 ${formatBytes(stripResult.originalSize)} → 清除后 ${formatBytes(stripResult.cleanedSize)}；已移除：${stripResult.removedSegments.join("、") || "无元数据段"}；二次校验剩余 EXIF 标签：${stripResult.remainingTags}。`,
                      `Size ${formatBytes(stripResult.originalSize)} → ${formatBytes(stripResult.cleanedSize)}; removed: ${stripResult.removedSegments.join(", ") || "none"}; re-verified remaining EXIF tags: ${stripResult.remainingTags}.`,
                    )}
                  </span>
                </div>
              </div>
            ) : null}

            <section className="local-tool__section">
              <div className="exif-tool__table-controls">
                <div className="exif-tool__filter-tabs" role="tablist">
                  {[
                    ["all", t(`全部 (${exifInfo.tags.length})`, `All (${exifInfo.tags.length})`)],
                    ["camera", t("相机与拍摄", "Camera")],
                    ["image", t("图像与软件", "Image")],
                    ["gps", t("GPS 定位", "GPS")],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={groupFilter === id}
                      className={`exif-tool__filter-tab ${
                        groupFilter === id ? "exif-tool__filter-tab--active" : ""
                      }`}
                      onClick={() => setGroupFilter(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="button-row">
                  <Input
                    className="exif-tool__search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={t("搜索标签名或数值…", "Filter tags or values…")}
                    aria-label={t("搜索 EXIF 标签", "Filter EXIF tags")}
                  />
                  <Button variant="outline" size="sm" onClick={handleCopyJson}>
                    <Copy size={14} />
                    {t("复制 JSON", "Copy JSON")}
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleDownloadJson}>
                    <Download size={14} />
                    {t("导出报告", "Export JSON")}
                  </Button>
                </div>
              </div>

              {filteredTags.length > 0 ? (
                <div className="local-tool__table-scroll">
                  <table className="local-tool__table">
                    <thead>
                      <tr>
                        <th>{t("标签说明", "Tag")}</th>
                        <th>{t("标准字段 / ID", "Field / ID")}</th>
                        <th>IFD</th>
                        <th>{t("解析值", "Value")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTags.map((tag) => (
                        <tr key={`${tag.ifd}-${tag.hexId}-${tag.name}`}>
                          <td>{language === "en" ? tag.labelEn : tag.labelZh}</td>
                          <td>
                            <code>
                              {tag.name} ({tag.hexId})
                            </code>
                          </td>
                          <td>
                            <code>{tag.ifd.toUpperCase()}</code>
                          </td>
                          <td>
                            <code>{tag.displayValue}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="local-tool__note">
                  {exifInfo.tags.length === 0
                    ? t("该图片不包含任何 EXIF 字段。", "No EXIF tags present in this image.")
                    : t("没有匹配当前筛选条件的标签。", "No tags match your current filter.")}
                </p>
              )}
            </section>
          </>
        ) : null}

        <p className="local-tool__note">
          {t(
            "无损清除仅剥离 JPEG APP1/APP13/COM、WebP EXIF/XMP 及 PNG eXIf/文本元数据块，不重新压缩像素画面。所有文件仅在浏览器本地解析，绝不上传。",
            "Lossless stripping removes JPEG APP1/APP13/COM, WebP EXIF/XMP, and PNG eXIf/text chunks without re-encoding image pixels. Files stay locally in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
