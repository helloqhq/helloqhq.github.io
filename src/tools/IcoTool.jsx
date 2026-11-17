import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FlaskConical, ImagePlus } from "lucide-react";
import { Button, Card, CardContent, EmptyState, Field, Input, Select } from "../components/ui";
import { downloadTextFile } from "../lib/tool-utils";
import { useToast } from "../components/toast";
import { ICO_MAX_BYTES, ICO_SIZES, createIco, iconLayout, rasterType } from "../lib/ico";
import "./local-tools.css";
import "./asset-tools.css";

function iconCanvas(image, size, fit) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const box = iconLayout(image.width, image.height, size, fit);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, box.x, box.y, box.width, box.height);
  return canvas;
}

export function IcoTool({ language }) {
  const t = (zh, en) => language === "en" ? en : zh;
  const toast = useToast();
  const [source, setSource] = useState(null);
  const [fit, setFit] = useState("contain");
  const [sizes, setSizes] = useState([16, 32, 48]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = useRef(0);
  useEffect(() => () => { revision.current++; }, []);
  useEffect(() => () => { source?.bitmap.close(); }, [source]);
  function clear() {
    revision.current++;
    setSource(null);
    setError("");
    setBusy(false);
  }
  async function load(file) {
    if (!file) return;
    clear();
    const id = revision.current;
    setBusy(true);
    try {
      if (file.size > ICO_MAX_BYTES) throw new Error("FILE_SIZE");
      const type = rasterType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
      if (!type) throw new Error("FILE_TYPE");
      const bitmap = await createImageBitmap(file);
      if (id !== revision.current) { bitmap.close(); return; }
      if (bitmap.width * bitmap.height > 32000000 || Math.max(bitmap.width, bitmap.height) > 16384) {
        bitmap.close();
        throw new Error("PIXELS");
      }
      setSource({ bitmap, name: file.name });
    } catch (cause) {
      if (id === revision.current) setError(cause.message);
    } finally {
      if (id === revision.current) setBusy(false);
    }
  }
  async function example() {
    clear();
    const id = revision.current;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#6366f1";
      ctx.beginPath();
      ctx.roundRect(40, 0, 240, 240, 48);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 25;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(111, 72);
      ctx.lineTo(111, 130);
      ctx.bezierCurveTo(111, 187, 209, 187, 209, 130);
      ctx.lineTo(209, 72);
      ctx.stroke();
      const bitmap = await createImageBitmap(canvas);
      if (id !== revision.current) { bitmap.close(); return; }
      setSource({ bitmap, name: "example.png" });
    } catch {
      if (id === revision.current) setError("DECODE");
    } finally {
      if (id === revision.current) setBusy(false);
    }
  }
  const previews = useMemo(() => source ? sizes.map((size) => ({ size, url: iconCanvas(source.bitmap, size, fit).toDataURL("image/png") })) : [], [source, sizes, fit]);
  const sourcePreview = useMemo(() => source ? iconCanvas(source.bitmap, 256, "contain").toDataURL("image/png") : "", [source]);
  function download() {
    try {
      const images = previews.map(({ size, url }) => ({ size, png: Uint8Array.from(atob(url.split(",")[1]), (character) => character.charCodeAt(0)) }));
      downloadTextFile("favicon.ico", createIco(images), "image/x-icon");
    } catch {
      toast(t("生成 ICO 失败，请重试。", "Could not generate ICO. Try again."), "error");
    }
  }
  const messages = {
    FILE_SIZE: t("图片不能超过 10 MiB。", "The image must not exceed 10 MiB."),
    FILE_TYPE: t("仅支持 PNG、JPEG 和 WebP 图片。", "Only PNG, JPEG and WebP images are supported."),
    PIXELS: t("图片最多 3,200 万像素，单边不超过 16,384 px。", "Use up to 32 megapixels and 16,384 px per side."),
  };
  return (
    <Card>
      <CardContent className="local-tool__content asset-tool">
        <div className="asset-tool__split">
          <div className="asset-tool__settings">
            <div className="local-tool__drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); load(event.dataTransfer.files?.[0]); }}>
              <ImagePlus size={28} aria-hidden="true" />
              <Field label={t("选择或拖入图片", "Choose or drop an image")} htmlFor="ico-file"><Input id="ico-file" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => { load(event.target.files?.[0]); event.target.value = ""; }} /></Field>
              <p className="local-tool__note">PNG / JPEG / WebP · ≤ 10 MiB</p>
            </div>
            <Field label={t("适配方式", "Image fit")} htmlFor="ico-fit"><Select id="ico-fit" value={fit} onChange={(event) => setFit(event.target.value)}><option value="contain">{t("等比留白（完整保留）", "Contain (keep the whole image)")}</option><option value="cover">{t("居中裁剪（铺满图标）", "Cover (center crop)")}</option></Select></Field>
            <fieldset className="asset-tool__sizes"><legend>{t("图标尺寸（可多选）", "Icon sizes (select multiple)")}</legend>{ICO_SIZES.map((size) => <label key={size} className="asset-tool__check"><input type="checkbox" checked={sizes.includes(size)} onChange={(event) => setSizes((previous) => event.target.checked ? [...previous, size].sort((a, b) => a - b) : previous.filter((value) => value !== size))} />{size} × {size}</label>)}</fieldset>
            <div className="button-row"><Button variant="outline" onClick={example}><FlaskConical size={16} />{t("示例", "Example")}</Button><Button variant="ghost" onClick={clear}>{t("清空", "Clear")}</Button></div>
            <p role="status" className={error || !sizes.length ? "local-tool__error" : "local-tool__note"}>{error ? messages[error] || t("无法解码图片，请选择有效的图片文件。", "Cannot decode this image. Choose a valid image file.") : !sizes.length ? t("请至少选择一个图标尺寸。", "Select at least one icon size.") : busy ? t("正在本地读取…", "Reading locally…") : source ? `${source.name} · ${source.bitmap.width} × ${source.bitmap.height} px` : t("上传图片后预览不同尺寸，透明区域会保留。", "Preview sizes after choosing an image. Transparency is preserved.")}</p>
          </div>
          <div className="asset-tool__result">
            <h2>{t("图标预览", "Icon preview")}</h2>
            <div className="asset-tool__preview asset-tool__preview--checker">{source ? <img src={sourcePreview} alt={t("原始图片预览", "Source image preview")} /> : <EmptyState title={t("把图片变成网站图标", "Turn your image into a favicon")} description={t("选择图片或试用示例", "Choose an image or try the example")} />}</div>
            {previews.length ? <div className="asset-tool__icons">{previews.map(({ size, url }) => <figure key={size}><div className="asset-tool__icon-frame"><img src={url} width={size} height={size} alt={`${size} × ${size}`} /></div><figcaption>{size} × {size}</figcaption></figure>)}</div> : null}
            <Button disabled={!source || busy || !sizes.length} onClick={download}><Download size={16} />{t("下载 ICO", "Download ICO")}</Button>
          </div>
        </div>
        <p className="local-tool__note">{t("浏览器本地处理，不上传图片。多个尺寸封装在同一个 ICO 中，使用 PNG 图像数据，适用于现代浏览器与操作系统。动画图片仅生成静态帧，不保留动画。", "Processed locally with no uploads. Selected sizes are packed into one ICO using PNG image data, for modern browsers and operating systems. Animated images produce a static frame; animation is not retained.")}</p>
      </CardContent>
    </Card>
  );
}
