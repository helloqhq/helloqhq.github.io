import { useEffect, useRef, useState } from "react";
import { Download, ImagePlus } from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
} from "../components/ui";
import {
  drawWatermark,
  loadWatermarkImage,
  watermarkError,
} from "../lib/image-watermark.js";
import "./local-tools.css";
import "./batch-tools.css";

export function ImageWatermarkTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const [image, setImage] = useState(null);
  const [logo, setLogo] = useState(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState("text");
  const [text, setText] = useState("© uTools");
  const [size, setSize] = useState(5);
  const [opacity, setOpacity] = useState(40);
  const [rotation, setRotation] = useState(-25);
  const [position, setPosition] = useState("bottom-right");
  const [tile, setTile] = useState(false);
  const [color, setColor] = useState("#ffffff");
  const [mime, setMime] = useState("image/png");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);
  const canvasRef = useRef(null);
  const baseRef = useRef(null);
  const logoRef = useRef(null);
  const resources = useRef({
    image: null,
    logo: null,
    imageVersion: 0,
    logoVersion: 0,
  });
  const exportVersion = useRef(0);
  const options = {
    kind,
    text,
    size,
    opacity,
    rotation,
    position,
    tile,
    color,
    mime,
  };
  useEffect(
    () => () => {
      resources.current.imageVersion++;
      resources.current.logoVersion++;
      resources.current.image?.close();
      resources.current.logo?.close();
      exportVersion.current++;
    },
    [],
  );
  useEffect(() => {
    exportVersion.current++;
    setExported(false);
    setExporting(false);
    if (!image || !canvasRef.current) return;
    try {
      drawWatermark(canvasRef.current, image, logo, {
        kind,
        text,
        size,
        opacity,
        rotation,
        position,
        tile,
        color,
        mime,
      });
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, [
    image,
    logo,
    kind,
    text,
    size,
    opacity,
    rotation,
    position,
    tile,
    color,
    mime,
  ]);

  async function select(file, isLogo = false) {
    const key = isLogo ? "logo" : "image";
    const versionKey = `${key}Version`;
    const current = ++resources.current[versionKey];
    exportVersion.current++;
    setExporting(false);
    setExported(false);
    resources.current[key]?.close();
    resources.current[key] = null;
    if (isLogo) setLogo(null);
    else {
      setImage(null);
      setName("");
    }
    setError("");
    if (!isLogo) setLoading(!!file);
    if (!file) return;
    try {
      const next = await loadWatermarkImage(file);
      if (resources.current[versionKey] !== current) {
        next.close();
        return;
      }
      resources.current[key] = next;
      if (isLogo) setLogo(next);
      else {
        setImage(next);
        setName(file.name);
      }
    } catch (err) {
      if (resources.current[versionKey] === current) setError(err.message);
    } finally {
      if (!isLogo && resources.current[versionKey] === current)
        setLoading(false);
    }
  }
  function clear() {
    select(null);
    select(null, true);
    if (baseRef.current) baseRef.current.value = "";
    if (logoRef.current) logoRef.current.value = "";
  }
  function download() {
    const current = ++exportVersion.current;
    setError("");
    setExported(false);
    setExporting(true);
    const canvas = document.createElement("canvas");
    try {
      drawWatermark(canvas, image, logo, options, Infinity);
      canvas.toBlob(
        (blob) => {
          canvas.width = canvas.height = 0;
          if (exportVersion.current !== current) return;
          setExporting(false);
          if (!blob) {
            setError("EXPORT_ERROR");
            return;
          }
          if (blob.type !== mime) {
            setError("WEBP_UNSUPPORTED");
            return;
          }
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          const extension = mime === "image/jpeg" ? "jpg" : mime.split("/")[1];
          link.href = url;
          link.download = `${name.replace(/\.[^.]+$/, "") || "image"}-watermark.${extension}`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setExported(true);
        },
        mime,
        0.92,
      );
    } catch (err) {
      canvas.width = canvas.height = 0;
      setExporting(false);
      setError(err.message || "EXPORT_ERROR");
    }
  }
  const positions = [
    ["top-left", "左上", "Top left"],
    ["top-center", "上中", "Top center"],
    ["top-right", "右上", "Top right"],
    ["center-left", "左中", "Center left"],
    ["center-center", "居中", "Center"],
    ["center-right", "右中", "Center right"],
    ["bottom-left", "左下", "Bottom left"],
    ["bottom-center", "下中", "Bottom center"],
    ["bottom-right", "右下", "Bottom right"],
  ];
  const ready = image && (kind === "logo" ? logo : text.trim()) && !loading;
  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__drop">
          <ImagePlus size={24} aria-hidden="true" />
          <Field
            label={t("选择底图", "Choose a base image")}
            htmlFor="watermark-file"
          >
            <input
              ref={baseRef}
              id="watermark-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(event) => select(event.target.files?.[0])}
            />
          </Field>
          {name ? (
            <p className="local-tool__filename">
              {name} · {image.width} × {image.height} px
            </p>
          ) : null}
          <p className="local-tool__note">
            {t(
              "静态 PNG / JPEG / WebP · 每张最多 20 MiB · 图片不上传",
              "Static PNG / JPEG / WebP · Up to 20 MiB each · No uploads",
            )}
          </p>
        </div>
        <div className="watermark__layout">
          <div className="watermark__settings">
            <Field
              label={t("水印类型", "Watermark type")}
              htmlFor="watermark-kind"
            >
              <Select
                id="watermark-kind"
                value={kind}
                onChange={(event) => {
                  setKind(event.target.value);
                  setSize(event.target.value === "logo" ? 20 : 5);
                }}
              >
                <option value="text">{t("文字", "Text")}</option>
                <option value="logo">Logo</option>
              </Select>
            </Field>
            {kind === "text" ? (
              <>
                <Field
                  label={t("水印文字", "Watermark text")}
                  htmlFor="watermark-text"
                >
                  <Input
                    id="watermark-text"
                    value={text}
                    maxLength={160}
                    onChange={(event) => setText(event.target.value)}
                  />
                </Field>
                <Field
                  label={t("文字颜色", "Text color")}
                  htmlFor="watermark-color"
                >
                  <input
                    id="watermark-color"
                    type="color"
                    value={color}
                    onChange={(event) => setColor(event.target.value)}
                  />
                </Field>
                <label className="batch-tool__check">
                  <input
                    type="checkbox"
                    checked={tile}
                    onChange={(event) => setTile(event.target.checked)}
                  />
                  {t("平铺文字水印", "Tile text watermark")}
                </label>
              </>
            ) : (
              <Field
                label={t("选择本地 Logo", "Choose a local logo")}
                htmlFor="watermark-logo"
              >
                <input
                  ref={logoRef}
                  id="watermark-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => select(event.target.files?.[0], true)}
                />
              </Field>
            )}
            <Field
              label={t(
                kind === "logo" ? `Logo 宽度 · ${size}%` : `字号 · ${size}%`,
                kind === "logo"
                  ? `Logo width · ${size}%`
                  : `Font size · ${size}%`,
              )}
              htmlFor="watermark-size"
              hint={t(
                kind === "logo"
                  ? "相对于原图宽度"
                  : "相对于原图短边，长文字会自动缩小",
                kind === "logo"
                  ? "Relative to original image width"
                  : "Relative to the shorter side; long text scales down",
              )}
            >
              <input
                id="watermark-size"
                type="range"
                min="1"
                max={kind === "logo" ? "60" : "20"}
                value={size}
                onChange={(event) => setSize(Number(event.target.value))}
              />
            </Field>
            <Field
              label={t(`不透明度 · ${opacity}%`, `Opacity · ${opacity}%`)}
              htmlFor="watermark-opacity"
            >
              <input
                id="watermark-opacity"
                type="range"
                min="5"
                max="100"
                value={opacity}
                onChange={(event) => setOpacity(Number(event.target.value))}
              />
            </Field>
            <Field
              label={t(`旋转 · ${rotation}°`, `Rotation · ${rotation}°`)}
              htmlFor="watermark-rotation"
            >
              <input
                id="watermark-rotation"
                type="range"
                min="-180"
                max="180"
                value={rotation}
                onChange={(event) => setRotation(Number(event.target.value))}
              />
            </Field>
            <Field label={t("位置", "Position")} htmlFor="watermark-position">
              <Select
                id="watermark-position"
                value={position}
                disabled={kind === "text" && tile}
                onChange={(event) => setPosition(event.target.value)}
              >
                {positions.map(([value, zh, en]) => (
                  <option value={value} key={value}>
                    {t(zh, en)}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label={t("导出格式", "Export format")}
              htmlFor="watermark-format"
            >
              <Select
                id="watermark-format"
                value={mime}
                onChange={(event) => setMime(event.target.value)}
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </Select>
            </Field>
            <p className="local-tool__note">
              {t(
                "PNG 和 WebP 保留透明背景；JPEG 使用白色背景。导出保持原图像素尺寸，不保留原文件元数据。",
                "PNG and WebP retain transparency; JPEG uses a white background. Export preserves original pixel dimensions and does not retain source metadata.",
              )}
            </p>
          </div>
          <div className="watermark__preview">
            <div className="watermark__canvas">
              {image ? (
                <canvas
                  ref={canvasRef}
                  role="img"
                  aria-label={t("水印效果预览", "Watermark preview")}
                />
              ) : (
                <div className="watermark__empty">
                  {loading
                    ? t("正在读取图片…", "Reading image…")
                    : t(
                        "选择一张图片，实时预览水印效果",
                        "Choose an image to preview your watermark",
                      )}
                </div>
              )}
            </div>
            <div className="button-row">
              <Button
                disabled={!ready || exporting || !!error}
                onClick={download}
              >
                <Download size={16} />
                {exporting
                  ? t("导出中…", "Exporting…")
                  : t("下载水印图片", "Download watermarked image")}
              </Button>
              <Button variant="ghost" onClick={clear}>
                {t("清空图片", "Clear images")}
              </Button>
            </div>
            <p
              role="status"
              aria-live="polite"
              className={error ? "local-tool__error" : "local-tool__note"}
            >
              {error
                ? watermarkError(error, language)
                : exported
                  ? t("图片已导出。", "Image exported.")
                  : image
                    ? t(
                        "预览已缩放显示，下载使用原图尺寸。",
                        "Preview is scaled; downloads use the original dimensions.",
                      )
                    : ""}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
