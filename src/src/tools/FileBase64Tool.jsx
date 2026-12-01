import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, Eraser, FileUp, FlaskConical, Upload } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  buildBase64Templates,
  bytesToBase64,
  FILE_BASE64_LIMITS,
  formatByteSize,
  parseBase64Input,
} from "../lib/file-base64";
import "./local-tools.css";
import "./file-base64.css";

const SAMPLE_DATA_URI =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48cmVjdCB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHJ4PSIxNCIgZmlsbD0iIzI1NjNlYiIvPjx0ZXh0IHg9IjMyIiB5PSI0MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSIyNCI+VTwvdGV4dD48L3N2Zz4=";

export function FileBase64Tool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [tab, setTab] = useState("encode");
  const [dragging, setDragging] = useState(false);

  // Encode state
  const [fileInfo, setFileInfo] = useState(null);
  const [rawBase64, setRawBase64] = useState("");
  const [templateKey, setTemplateKey] = useState("dataUri");
  const [encodeError, setEncodeError] = useState("");

  // Decode state
  const [base64Input, setBase64Input] = useState(SAMPLE_DATA_URI);
  const [downloadName, setDownloadName] = useState("restored-file");
  const [decoded, setDecoded] = useState(null);
  const [decodeError, setDecodeError] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const templates = useMemo(() => {
    if (!rawBase64 || !fileInfo) return null;
    return buildBase64Templates(rawBase64, fileInfo.mime, fileInfo.name);
  }, [rawBase64, fileInfo]);

  const displayedTemplate = templates ? templates[templateKey] || templates.dataUri : "";

  async function processFile(file) {
    if (!file) return;
    try {
      setEncodeError("");
      if (file.size > FILE_BASE64_LIMITS.maxFileBytes) {
        throw new Error(
          t(
            "文件体积超过 10 MB 上限，请选择更小的文件。",
            "File exceeds the 10 MB browser limit.",
          ),
        );
      }
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const b64 = bytesToBase64(bytes);
      setFileInfo({
        name: file.name,
        size: file.size,
        mime: file.type || "application/octet-stream",
      });
      setRawBase64(b64);
      toast(t("文件已转为 Base64", "File encoded to Base64"), "success");
    } catch (err) {
      setEncodeError(err.message);
      toast(err.message, "error");
    }
  }

  function runDecode(inputOverride) {
    try {
      const targetInput = inputOverride ?? base64Input;
      const result = parseBase64Input(targetInput);
      setDecoded(result);
      setDecodeError("");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result.isImagePreviewable) {
        const blob = new Blob([result.bytes], { type: result.mime });
        setPreviewUrl(URL.createObjectURL(blob));
      } else {
        setPreviewUrl("");
      }
      toast(t("Base64 已解析为文件", "Base64 decoded into file"), "success");
    } catch (err) {
      setDecoded(null);
      setDecodeError(err.message);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl("");
      }
      toast(err.message, "error");
    }
  }

  function downloadDecodedFile() {
    if (!decoded) return;
    const base = (downloadName || "restored-file").replace(/\.[a-zA-Z0-9]+$/, "");
    const filename = `${base}.${decoded.ext || "bin"}`;
    const blob = new Blob([decoded.bytes], { type: decoded.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const textPreview = useMemo(() => {
    if (!decoded || !decoded.isTextPreviewable) return "";
    try {
      return new TextDecoder("utf-8", { fatal: false }).decode(decoded.bytes.subarray(0, 64_000));
    } catch {
      return "";
    }
  }, [decoded]);

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="file-b64__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "encode"}
            className={`file-b64__tab ${tab === "encode" ? "file-b64__tab--active" : ""}`}
            onClick={() => setTab("encode")}
          >
            {t("任意文件 → Base64", "File → Base64")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "decode"}
            className={`file-b64__tab ${tab === "decode" ? "file-b64__tab--active" : ""}`}
            onClick={() => setTab("decode")}
          >
            {t("Base64 还原为文件", "Base64 → File")}
          </button>
        </div>

        {tab === "encode" ? (
          <>
            <div
              className={`local-tool__drop ${dragging ? "local-tool__drop--active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                processFile(e.dataTransfer.files?.[0]);
              }}
            >
              <FileUp size={28} />
              <p className="local-tool__filename">
                {fileInfo
                  ? `${fileInfo.name} (${formatByteSize(fileInfo.size)} · ${fileInfo.mime})`
                  : t(
                      "拖拽任意文件到此处，或点击选择文件（支持字体 woff2/ttf、音频、PDF、SVG、二进制等，最大 10 MB）",
                      "Drop any file here or browse (fonts, audio, PDF, SVG, binaries, up to 10 MB)",
                    )}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                className="file-b64__file-input"
                onChange={(e) => {
                  processFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                <Upload size={15} />
                {t("选择本地文件", "Choose file")}
              </Button>
            </div>

            {encodeError ? <p role="status" className="local-tool__error">{encodeError}</p> : null}

            {templates ? (
              <>
                <StatGrid
                  compact
                  items={[
                    { label: t("原文件大小", "Original size"), value: formatByteSize(fileInfo.size) },
                    { label: t("Base64 长度", "Base64 length"), value: `${rawBase64.length.toLocaleString()} chars` },
                    { label: "MIME", value: fileInfo.mime },
                  ]}
                />

                <div className="local-tool__controls">
                  <Field label={t("输出格式模板", "Output template")}>
                    <Select value={templateKey} onChange={(e) => setTemplateKey(e.target.value)}>
                      <option value="dataUri">Data URI (data:...;base64,...)</option>
                      <option value="rawBase64">{t("纯 Base64 字符串", "Raw Base64 string")}</option>
                      <option value="cssBackground">CSS background-image</option>
                      <option value="cssFontFace">CSS @font-face</option>
                      <option value="imgTag">HTML &lt;img&gt;</option>
                      <option value="htmlDownload">HTML &lt;a download&gt;</option>
                    </Select>
                  </Field>
                </div>

                <Field label={t("输出内容", "Output")}>
                  <Textarea mono readOnly className="local-tool__code" value={displayedTemplate} />
                </Field>

                <div className="button-row">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      copyText(displayedTemplate)
                        .then(() => toast(t("已复制输出内容", "Copied"), "success"))
                        .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                    }
                  >
                    <Copy size={15} />
                    {t("复制当前输出", "Copy output")}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() =>
                      downloadTextFile(`${fileInfo.name}.base64.txt`, displayedTemplate, "text/plain;charset=utf-8")
                    }
                  >
                    <Download size={15} />
                    {t("导出为 .txt", "Download .txt")}
                  </Button>
                </div>
              </>
            ) : null}
          </>
        ) : (
          <>
            <div className="local-tool__controls">
              <Field label={t("下载文件名（不含扩展名）", "Output filename (extension auto-detected)")}>
                <Input
                  mono
                  value={downloadName}
                  onChange={(e) => setDownloadName(e.target.value)}
                  placeholder="restored-file"
                />
              </Field>
            </div>

            <Field label={t("Base64 或 Data URI 输入", "Base64 or Data URI input")} htmlFor="base64-decode-input">
              <Textarea
                id="base64-decode-input"
                mono
                className="local-tool__code"
                spellCheck={false}
                value={base64Input}
                onChange={(e) => setBase64Input(e.target.value)}
                placeholder="data:image/png;base64,iVBORw0KGgo... 或纯 Base64 字符串"
              />
            </Field>

            <div className="button-row">
              <Button onClick={() => runDecode()}>
                {t("识别并还原文件", "Detect & Decode File")}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setBase64Input(SAMPLE_DATA_URI);
                  runDecode(SAMPLE_DATA_URI);
                }}
              >
                <FlaskConical size={15} />
                {t("加载示例", "Load example")}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setBase64Input("");
                  setDecoded(null);
                  setDecodeError("");
                  if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl("");
                  }
                }}
              >
                <Eraser size={15} />
                {t("清空", "Clear")}
              </Button>
            </div>

            {decodeError ? <p role="status" className="local-tool__error">{decodeError}</p> : null}

            {decoded ? (
              <>
                <StatGrid
                  compact
                  items={[
                    { label: t("识别 MIME 类型", "Detected MIME"), value: decoded.mime },
                    { label: t("推断扩展名", "Extension"), value: `.${decoded.ext}` },
                    { label: t("还原文件大小", "Decoded size"), value: formatByteSize(decoded.size) },
                  ]}
                />

                <div className="button-row">
                  <Button variant="secondary" onClick={downloadDecodedFile}>
                    <Download size={15} />
                    {t(`下载文件 (.${decoded.ext})`, `Download file (.${decoded.ext})`)}
                  </Button>
                </div>

                {previewUrl ? (
                  <div className="file-b64__preview">
                    <span className="local-tool__note">{t("图片预览", "Image preview")}</span>
                    <img src={previewUrl} alt="Decoded preview" />
                  </div>
                ) : null}

                {textPreview ? (
                  <Field label={t("文本预览", "Text preview")}>
                    <Textarea mono readOnly rows={8} value={textPreview} />
                  </Field>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
