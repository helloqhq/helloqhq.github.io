import { useEffect, useRef, useState } from "react";
import JSZip from "jszip";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Film,
  FlaskConical,
  Scissors,
  Trash2,
  Upload,
} from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { decodeGif, encodeGif } from "../lib/gif-codec";
import "./local-tools.css";
import "./gif-tool.css";

const MAX_SOURCE_IMAGES = 60;
const MAX_GIF_BYTES = 25 * 1024 * 1024;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_DECODE_FAILED"));
    img.src = url;
  });
}

function drawFrameToRgba(img, targetW, targetH, fitMode, bgColor, transparent) {
  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.clearRect(0, 0, targetW, targetH);

  if (!transparent) {
    ctx.fillStyle = bgColor || "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
  }

  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (fitMode === "stretch") {
    ctx.drawImage(img, 0, 0, targetW, targetH);
  } else {
    const ratio = fitMode === "cover"
      ? Math.max(targetW / iw, targetH / ih)
      : Math.min(targetW / iw, targetH / ih);
    const dw = iw * ratio;
    const dh = ih * ratio;
    const dx = (targetW - dw) / 2;
    const dy = (targetH - dh) / 2;
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  return ctx.getImageData(0, 0, targetW, targetH).data;
}

async function rgbaToPngBlob(rgba, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  const imageData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imageData, 0, 0);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG_EXPORT_FAILED"));
    }, "image/png");
  });
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createSampleFrameDataUrl(label, bg, accent, size = 240) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, size / 2, size / 2);
  return canvas.toDataURL("image/png");
}

export function GifTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("make"); // "make" | "split"

  // Make GIF state
  const [frames, setFrames] = useState([]); // [{ id, name, url, width, height }]
  const [outWidth, setOutWidth] = useState(400);
  const [outHeight, setOutHeight] = useState(400);
  const [delayMs, setDelayMs] = useState(350);
  const [loopCount, setLoopCount] = useState(0);
  const [fitMode, setFitMode] = useState("contain");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [transparentBg, setTransparentBg] = useState(false);
  const [generatedGif, setGeneratedGif] = useState(null); // { url, size, width, height, frameCount }
  const [making, setMaking] = useState(false);

  // Split GIF state
  const [splitInfo, setSplitInfo] = useState(null); // { filename, width, height, frameCount, bytes }
  const [extractedFrames, setExtractedFrames] = useState([]); // [{ index, delayMs, url, blob }]
  const [splitting, setSplitting] = useState(false);
  const [zipping, setZipping] = useState(false);

  const [statusError, setStatusError] = useState("");
  const urlsRef = useRef(new Set());

  function trackUrl(url) {
    if (url && url.startsWith("blob:")) {
      urlsRef.current.add(url);
    }
    return url;
  }

  function revokeUrl(url) {
    if (url && urlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      urlsRef.current.delete(url);
    }
  }

  useEffect(() => {
    return () => {
      for (const u of urlsRef.current) {
        URL.revokeObjectURL(u);
      }
      urlsRef.current.clear();
    };
  }, []);

  async function addSourceFiles(fileList) {
    const incoming = Array.from(fileList || []).filter((f) => f.type.startsWith("image/"));
    if (!incoming.length) {
      setStatusError(t("请选择有效的图片文件（PNG/JPEG/WebP/GIF）。", "Please select valid image files (PNG/JPEG/WebP/GIF)."));
      return;
    }
    setStatusError("");
    const remaining = Math.max(0, MAX_SOURCE_IMAGES - frames.length);
    const slice = incoming.slice(0, remaining);

    const added = [];
    for (const file of slice) {
      if (file.size > MAX_IMAGE_BYTES) continue;
      const url = trackUrl(URL.createObjectURL(file));
      try {
        const img = await loadImageElement(url);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          url,
          width: img.naturalWidth || 400,
          height: img.naturalHeight || 400,
        });
      } catch {
        revokeUrl(url);
      }
    }

    if (!added.length) {
      setStatusError(t("未能读取所选图片，请确认格式正确且单张不超过 15 MB。", "Could not decode the selected images (max 15 MB each)."));
      return;
    }

    setFrames((prev) => {
      const next = [...prev, ...added];
      if (prev.length === 0 && added[0]) {
        const w = Math.min(800, added[0].width);
        const h = Math.round((added[0].height / Math.max(1, added[0].width)) * w);
        setOutWidth(Math.max(32, w));
        setOutHeight(Math.max(32, h));
      }
      return next;
    });
    if (generatedGif?.url) {
      revokeUrl(generatedGif.url);
      setGeneratedGif(null);
    }
  }

  function loadMakerSample() {
    clearMaker();
    const samples = [
      { label: "1", bg: "#eff6ff", accent: "#2563eb" },
      { label: "2", bg: "#ecfdf5", accent: "#10b981" },
      { label: "3", bg: "#fffbeb", accent: "#f59e0b" },
      { label: "4", bg: "#fef2f2", accent: "#ef4444" },
    ];
    const items = samples.map((s, idx) => ({
      id: `sample-${idx}`,
      name: `frame-${idx + 1}.png`,
      url: createSampleFrameDataUrl(s.label, s.bg, s.accent, 240),
      width: 240,
      height: 240,
    }));
    setFrames(items);
    setOutWidth(240);
    setOutHeight(240);
    setDelayMs(450);
    setStatusError("");
  }

  function clearMaker() {
    for (const f of frames) revokeUrl(f.url);
    if (generatedGif?.url) revokeUrl(generatedGif.url);
    setFrames([]);
    setGeneratedGif(null);
    setStatusError("");
  }

  function moveFrame(index, delta) {
    const target = index + delta;
    if (target < 0 || target >= frames.length) return;
    setFrames((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  }

  function removeFrame(index) {
    setFrames((prev) => {
      const target = prev[index];
      if (target) revokeUrl(target.url);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleGenerateGif() {
    if (frames.length === 0) {
      setStatusError(t("请先添加至少 1 张图片。", "Add at least 1 image first."));
      return;
    }
    const w = Math.max(16, Math.min(1200, Math.round(Number(outWidth) || 320)));
    const h = Math.max(16, Math.min(1200, Math.round(Number(outHeight) || 320)));
    const delay = Math.max(20, Math.min(10000, Math.round(Number(delayMs) || 300)));

    setMaking(true);
    setStatusError("");
    try {
      const rgbaFrames = [];
      for (const frame of frames) {
        const img = await loadImageElement(frame.url);
        const rgba = drawFrameToRgba(img, w, h, fitMode, bgColor, transparentBg);
        rgbaFrames.push({ rgba, delayMs: delay });
      }
      const gifBytes = encodeGif(rgbaFrames, {
        width: w,
        height: h,
        loopCount: Number(loopCount) || 0,
        transparent: transparentBg,
      });
      const blob = new Blob([gifBytes], { type: "image/gif" });
      if (generatedGif?.url) revokeUrl(generatedGif.url);
      const url = trackUrl(URL.createObjectURL(blob));
      setGeneratedGif({
        url,
        blob,
        size: gifBytes.byteLength,
        width: w,
        height: h,
        frameCount: frames.length,
      });
      toast(t("GIF 动画已生成", "GIF animation generated"), "success");
    } catch {
      setStatusError(t("GIF 生成失败，请检查图片尺寸或帧数后重试。", "Failed to encode GIF. Check dimensions or frames and retry."));
    } finally {
      setMaking(false);
    }
  }

  function clearSplitter() {
    for (const f of extractedFrames) revokeUrl(f.url);
    setExtractedFrames([]);
    setSplitInfo(null);
    setStatusError("");
  }

  async function handleSplitFile(file) {
    if (!file) return;
    clearSplitter();
    if (file.size > MAX_GIF_BYTES) {
      setStatusError(t("GIF 文件过大（上限 25 MB）。", "GIF file is too large (max 25 MB)."));
      return;
    }
    setSplitting(true);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const decoded = decodeGif(buf);
      const rendered = [];
      for (const frame of decoded.frames) {
        const blob = await rgbaToPngBlob(frame.rgba, frame.width, frame.height);
        const url = trackUrl(URL.createObjectURL(blob));
        rendered.push({
          index: frame.index,
          delayMs: frame.delayMs,
          width: frame.width,
          height: frame.height,
          blob,
          url,
        });
      }
      setSplitInfo({
        filename: file.name,
        width: decoded.width,
        height: decoded.height,
        frameCount: rendered.length,
        bytes: buf.byteLength,
      });
      setExtractedFrames(rendered);
      toast(t(`已拆解 ${rendered.length} 帧`, `Extracted ${rendered.length} frames`), "success");
    } catch {
      setStatusError(t("无法解析该文件，请确认是有效的 GIF87a/GIF89a 动画。", "Could not parse GIF. Make sure it is a valid GIF87a/GIF89a file."));
    } finally {
      setSplitting(false);
    }
  }

  async function loadSplitSample() {
    // Generate a 3-frame sample GIF locally and immediately split it
    const size = 160;
    const colors = [
      [37, 99, 235],
      [16, 185, 129],
      [245, 158, 11],
    ];
    const sampleFrames = colors.map(([r, g, b], idx) => {
      const rgba = new Uint8ClampedArray(size * size * 4);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const p = (y * size + x) * 4;
          const inBox = x >= 24 + idx * 24 && x < 88 + idx * 24 && y >= 48 && y < 112;
          rgba[p] = inBox ? r : 248;
          rgba[p + 1] = inBox ? g : 250;
          rgba[p + 2] = inBox ? b : 252;
          rgba[p + 3] = 255;
        }
      }
      return { rgba, delayMs: 250 };
    });
    const gifBytes = encodeGif(sampleFrames, { width: size, height: size, loopCount: 0 });
    const file = new File([gifBytes], "sample-demo.gif", { type: "image/gif" });
    await handleSplitFile(file);
  }

  async function downloadAllFramesZip() {
    if (!extractedFrames.length) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      const base = (splitInfo?.filename || "gif").replace(/\.gif$/i, "");
      for (const f of extractedFrames) {
        const num = String(f.index + 1).padStart(3, "0");
        zip.file(`${base}-frame-${num}.png`, f.blob);
      }
      const zipBlob = await zip.generateAsync({ type: "blob" });
      triggerBlobDownload(zipBlob, `${base}-frames.zip`);
      toast(t("已导出全部帧 ZIP", "Downloaded all frames ZIP"), "success");
    } catch {
      toast(t("打包 ZIP 失败", "Failed to build ZIP"), "error");
    } finally {
      setZipping(false);
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="gif-tool__tabs" role="tablist" aria-label={t("GIF 模式", "GIF modes")}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "make"}
            className={`gif-tool__tab ${mode === "make" ? "gif-tool__tab--active" : ""}`.trim()}
            onClick={() => {
              setMode("make");
              setStatusError("");
            }}
          >
            <Film size={16} />
            {t("多图合成 GIF", "Images → GIF")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "split"}
            className={`gif-tool__tab ${mode === "split" ? "gif-tool__tab--active" : ""}`.trim()}
            onClick={() => {
              setMode("split");
              setStatusError("");
            }}
          >
            <Scissors size={16} />
            {t("GIF 拆帧提取", "GIF → PNG Frames")}
          </button>
        </div>

        {statusError ? (
          <p role="status" className="local-tool__error">
            {statusError}
          </p>
        ) : null}

        {mode === "make" ? (
          <>
            <div
              className="local-tool__drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addSourceFiles(e.dataTransfer.files);
              }}
            >
              <Upload size={22} />
              <p className="local-tool__note">
                {t("拖拽多张图片到这里，或点击选择（最多 60 帧）", "Drop multiple images here or pick files (up to 60 frames)")}
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                aria-label={t("选择图片帧", "Choose frame images")}
                onChange={(e) => {
                  addSourceFiles(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="gif-tool__controls">
              <Field label={t("宽度 (px)", "Width (px)")} htmlFor="gif-width">
                <Input
                  id="gif-width"
                  type="number"
                  min={16}
                  max={1200}
                  value={outWidth}
                  onChange={(e) => setOutWidth(e.target.value)}
                />
              </Field>
              <Field label={t("高度 (px)", "Height (px)")} htmlFor="gif-height">
                <Input
                  id="gif-height"
                  type="number"
                  min={16}
                  max={1200}
                  value={outHeight}
                  onChange={(e) => setOutHeight(e.target.value)}
                />
              </Field>
              <Field label={t("每帧延迟 (ms)", "Frame delay (ms)")} htmlFor="gif-delay">
                <Input
                  id="gif-delay"
                  type="number"
                  min={20}
                  max={10000}
                  step={50}
                  value={delayMs}
                  onChange={(e) => setDelayMs(e.target.value)}
                />
              </Field>
              <Field label={t("适配方式", "Fit mode")} htmlFor="gif-fit">
                <Select id="gif-fit" value={fitMode} onChange={(e) => setFitMode(e.target.value)}>
                  <option value="contain">{t("等比留白 (Contain)", "Contain")}</option>
                  <option value="cover">{t("等比裁剪铺满 (Cover)", "Cover")}</option>
                  <option value="stretch">{t("拉伸填充 (Stretch)", "Stretch")}</option>
                </Select>
              </Field>
              <Field label={t("循环次数", "Loop")} htmlFor="gif-loop">
                <Select id="gif-loop" value={loopCount} onChange={(e) => setLoopCount(Number(e.target.value))}>
                  <option value={0}>{t("无限循环", "Infinite loop")}</option>
                  <option value={1}>{t("播放 1 次", "Play once")}</option>
                  <option value={3}>{t("播放 3 次", "3 times")}</option>
                </Select>
              </Field>
              <Field label={t("背景色 / 透明", "Background")} htmlFor="gif-bg">
                <div className="button-row">
                  <Input
                    id="gif-bg"
                    type="color"
                    disabled={transparentBg}
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    style={{ width: 52, padding: 2 }}
                  />
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.8125rem" }}>
                    <input
                      type="checkbox"
                      checked={transparentBg}
                      onChange={(e) => setTransparentBg(e.target.checked)}
                    />
                    {t("透明底", "Transparent")}
                  </label>
                </div>
              </Field>
            </div>

            <div className="button-row">
              <Button type="button" disabled={making || frames.length === 0} onClick={handleGenerateGif}>
                <Film size={16} />
                {making ? t("正在生成 GIF…", "Encoding GIF…") : t("生成 GIF 动图", "Generate GIF")}
              </Button>
              <Button type="button" variant="outline" onClick={loadMakerSample}>
                <FlaskConical size={16} />
                {t("加载示例帧", "Load sample")}
              </Button>
              <Button type="button" variant="ghost" disabled={frames.length === 0} onClick={clearMaker}>
                <Trash2 size={16} />
                {t("清空", "Clear")}
              </Button>
            </div>

            {frames.length > 0 ? (
              <section className="local-tool__section">
                <h2>{t(`帧序列 (${frames.length} 帧)`, `Frames (${frames.length})`)}</h2>
                <div className="gif-tool__frames-grid">
                  {frames.map((frame, index) => (
                    <div key={frame.id} className="gif-tool__frame-card">
                      <div className="gif-tool__frame-thumb">
                        <img src={frame.url} alt={frame.name} />
                      </div>
                      <div className="gif-tool__frame-meta">
                        <span>#{index + 1}</span>
                        <span>{frame.width}×{frame.height}</span>
                      </div>
                      <div className="gif-tool__frame-actions">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={index === 0}
                          onClick={() => moveFrame(index, -1)}
                          aria-label={t("前移", "Move up")}
                        >
                          <ArrowUp size={14} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={index === frames.length - 1}
                          onClick={() => moveFrame(index, 1)}
                          aria-label={t("后移", "Move down")}
                        >
                          <ArrowDown size={14} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFrame(index)}
                          aria-label={t("删除帧", "Remove frame")}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {generatedGif ? (
              <section className="local-tool__section">
                <h2>{t("生成结果预览", "Generated GIF Preview")}</h2>
                <StatGrid
                  compact
                  items={[
                    { label: t("尺寸", "Dimensions"), value: `${generatedGif.width}×${generatedGif.height}` },
                    { label: t("帧数", "Frames"), value: String(generatedGif.frameCount) },
                    { label: t("文件大小", "File size"), value: `${(generatedGif.size / 1024).toFixed(1)} KB` },
                  ]}
                />
                <div className="gif-tool__preview-box">
                  <img src={generatedGif.url} alt={t("生成的 GIF 动画", "Generated GIF preview")} />
                  <Button
                    type="button"
                    onClick={() => triggerBlobDownload(generatedGif.blob, "animation.gif")}
                  >
                    <Download size={16} />
                    {t("下载 GIF 文件", "Download GIF")}
                  </Button>
                </div>
              </section>
            ) : null}
          </>
        ) : (
          <>
            <div
              className="local-tool__drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleSplitFile(e.dataTransfer.files?.[0]);
              }}
            >
              <Upload size={22} />
              <p className="local-tool__note">
                {t("拖拽 GIF 动图到这里，或点击选择文件（上限 25 MB）", "Drop a GIF file here or choose a file (max 25 MB)")}
              </p>
              <input
                type="file"
                accept=".gif,image/gif"
                aria-label={t("选择 GIF 文件", "Choose GIF file")}
                onChange={(e) => {
                  handleSplitFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="button-row">
              <Button type="button" variant="outline" disabled={splitting} onClick={loadSplitSample}>
                <FlaskConical size={16} />
                {t("加载示例 GIF 拆帧", "Load sample GIF")}
              </Button>
              {extractedFrames.length > 0 ? (
                <Button type="button" disabled={zipping} onClick={downloadAllFramesZip}>
                  <Download size={16} />
                  {zipping ? t("正在打包 ZIP…", "Packing ZIP…") : t("打包下载全部帧 (ZIP)", "Download all frames (ZIP)")}
                </Button>
              ) : null}
              {extractedFrames.length > 0 ? (
                <Button type="button" variant="ghost" onClick={clearSplitter}>
                  <Trash2 size={16} />
                  {t("清空", "Clear")}
                </Button>
              ) : null}
            </div>

            {splitInfo ? (
              <section className="local-tool__section">
                <StatGrid
                  compact
                  items={[
                    { label: t("画布尺寸", "Canvas"), value: `${splitInfo.width}×${splitInfo.height}` },
                    { label: t("总帧数", "Total frames"), value: String(splitInfo.frameCount) },
                    { label: t("原图大小", "Source size"), value: `${(splitInfo.bytes / 1024).toFixed(1)} KB` },
                  ]}
                />
                <div className="gif-tool__frames-grid">
                  {extractedFrames.map((frame) => (
                    <div key={frame.index} className="gif-tool__frame-card">
                      <div className="gif-tool__frame-thumb">
                        <img src={frame.url} alt={`Frame ${frame.index + 1}`} />
                      </div>
                      <div className="gif-tool__frame-meta">
                        <span>#{frame.index + 1}</span>
                        <span>{frame.delayMs} ms</span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          triggerBlobDownload(
                            frame.blob,
                            `frame-${String(frame.index + 1).padStart(3, "0")}.png`,
                          )
                        }
                      >
                        <Download size={14} />
                        {t("保存 PNG", "Save PNG")}
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
          </>
        )}

        <p className="local-tool__note">
          {t(
            "GIF 编码、LZW 压缩与逐帧拆解全部在浏览器本地完成，不会上传任何图片。",
            "GIF encoding, LZW compression, and frame extraction run entirely in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
