import { useEffect, useRef, useState } from "react";
import { Copy, ImagePlus, ScanLine } from "lucide-react";
import { Button, Card, CardContent, Field, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { loadWatermarkImage, watermarkError } from "../lib/image-watermark.js";
import { localError, useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./batch-four-tools.css";

const createWorker = () =>
  new Worker(new URL("./qr-reader.worker.js", import.meta.url), {
    type: "module",
  });
export function QrReaderTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const job = useLocalJob(createWorker);
  const toast = useToast();
  const fileRef = useRef(null);
  const version = useRef(0);
  const previewRef = useRef("");
  const [preview, setPreview] = useState("");
  const [name, setName] = useState("");
  const [pixels, setPixels] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  useEffect(
    () => () => {
      version.current++;
      URL.revokeObjectURL(previewRef.current);
    },
    [],
  );
  function clear() {
    version.current++;
    job.reset();
    URL.revokeObjectURL(previewRef.current);
    previewRef.current = "";
    setPreview("");
    setName("");
    setPixels(null);
    setError("");
    setLoading(false);
    if (fileRef.current) fileRef.current.value = "";
  }
  async function select(file) {
    clear();
    if (!file) return;
    const current = version.current;
    setLoading(true);
    try {
      const image = await loadWatermarkImage(file);
      if (current !== version.current) {
        image.close();
        return;
      }
      const canvas = document.createElement("canvas");
      let next;
      try {
        const scale = Math.min(1, 2500 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("CANVAS_ERROR");
        // A transparent background should decode like a white sheet, not black pixels.
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        next = { pixels: data, width: canvas.width, height: canvas.height };
      } finally {
        image.close();
        canvas.width = canvas.height = 0;
      }
      previewRef.current = URL.createObjectURL(file);
      setPreview(previewRef.current);
      setName(file.name);
      setPixels(next);
      job.run(next);
    } catch (err) {
      if (current === version.current)
        setError(watermarkError(err.message, language));
    } finally {
      if (current === version.current) setLoading(false);
    }
  }
  function choose(files) {
    if (files?.length > 1) {
      clear();
      setError(t("每次请选择一张图片。", "Choose one image at a time."));
      return;
    }
    select(files?.[0]);
  }
  function paste(event) {
    const files = Array.from(event.clipboardData?.items || [])
      .filter((item) => item.kind === "file")
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (files.length) {
      event.preventDefault();
      choose(files);
    }
  }
  async function copy() {
    try {
      await copyText(job.result.output);
      toast(t("已复制内容", "Content copied"), "success");
    } catch {
      toast(
        t("复制失败，请手动复制。", "Copy failed. Please copy manually."),
        "error",
      );
    }
  }
  const jobError =
    job.error === "QR_NOT_FOUND"
      ? t(
          "未找到可识别的二维码，请裁剪到二维码附近或更换清晰图片。",
          "No readable QR code found. Crop closer to the code or choose a clearer image.",
        )
      : job.error
        ? localError(job.error, language)
        : "";
  return (
    <Card>
      <CardContent className="local-tool__content batch-four-tool">
        <div
          className={`local-tool__drop qr-reader__paste ${dragging ? "local-tool__drop--active" : ""}`}
          role="group"
          tabIndex={0}
          aria-label={t(
            "二维码图片：选择、拖拽或粘贴",
            "QR image: choose, drop or paste",
          )}
          onPaste={paste}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files);
          }}
        >
          <ImagePlus size={26} />
          <label htmlFor="qr-reader-file">
            {t(
              "选择二维码图片，或拖拽 / 粘贴到此处",
              "Choose a QR image, or drop / paste it here",
            )}
          </label>
          <input
            ref={fileRef}
            id="qr-reader-file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onClick={(e) => {
              e.currentTarget.value = "";
            }}
            onChange={(e) => choose(e.target.files)}
          />
          <p className="local-tool__note">
            {t(
              "静态 PNG / JPEG / WebP · 最大 20 MiB、2,400 万像素、单边 8,192 像素",
              "Static PNG / JPEG / WebP · Up to 20 MiB, 24 megapixels and 8,192 pixels per side",
            )}
          </p>
        </div>
        <div className="button-row">
          <Button
            disabled={!pixels || loading || job.busy}
            onClick={() => job.run(pixels)}
          >
            <ScanLine size={16} />
            {t("重新识别", "Scan again")}
          </Button>
          {job.busy || loading ? (
            <Button variant="outline" onClick={clear}>
              {t("取消", "Cancel")}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={clear}>
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          className={
            error || jobError
              ? "local-tool__error"
              : job.result
                ? "local-tool__success"
                : "local-tool__note"
          }
        >
          {error ||
            jobError ||
            (loading || job.busy
              ? t("正在本地识别…", "Scanning locally…")
              : job.result
                ? t("已识别 1 个二维码。", "One QR code decoded.")
                : t(
                    "选择图片后自动识别，不会上传图片。",
                    "Select an image to scan automatically. No image is uploaded.",
                  ))}
        </p>
        {preview && (
          <div className="local-tool__editors">
            <div className="local-tool__content">
              <p className="local-tool__filename">{name}</p>
              <img
                className="qr-reader__preview"
                src={preview}
                alt={t("所选二维码图片预览", "Selected QR image preview")}
              />
            </div>
            <div className="local-tool__content">
              <Field
                label={t("识别内容", "Decoded content")}
                htmlFor="qr-reader-result"
              >
                <Textarea
                  id="qr-reader-result"
                  className="qr-reader__result"
                  mono
                  readOnly
                  value={job.result?.output ?? ""}
                  placeholder={t(
                    "识别成功后在这里显示",
                    "Decoded content appears here",
                  )}
                />
              </Field>
              <div className="button-row">
                <Button variant="outline" disabled={!job.result} onClick={copy}>
                  <Copy size={16} />
                  {t("复制内容", "Copy content")}
                </Button>
              </div>
            </div>
          </div>
        )}
        <p className="local-tool__note">
          {t(
            "首版识别单张图片中的一个二维码，不包含摄像头、条形码或批量识别。识别时长边最多缩放至 2,500 像素，过小或模糊的二维码可能无法读取。结果只作为文本展示，链接不会自动打开。",
            "Reads one QR code from one image, without camera, barcode or batch scanning. The longest edge is scaled to at most 2,500 pixels; tiny or blurred codes may not decode. Results are shown as text; links never open automatically.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
