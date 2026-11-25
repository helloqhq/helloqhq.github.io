import { useEffect, useRef, useState } from "react";
import {
  ArrowRightLeft,
  Copy,
  Download,
  Eraser,
  FlaskConical,
  Play,
} from "lucide-react";
import { Button, Card, CardContent, Field, Select, StatGrid, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  formatByteSize,
  gzipCompress,
  gzipDecompress,
  gzipMessage,
} from "../lib/gzip.js";
import "./local-tools.css";

const EXAMPLE = `UTool 在线工具\n\n{
  "message": "Hello, 世界！",
  "local": true,
  "items": [1, 2, 3]
}`;

function downloadGzip(filename, bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/gzip" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GzipTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [direction, setDirection] = useState("compress");
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const runIdRef = useRef(0);
  const compress = direction === "compress";

  useEffect(() => () => {
    runIdRef.current += 1;
  }, []);

  function reset() {
    runIdRef.current += 1;
    setResult(null);
    setError("");
    setBusy(false);
  }

  function changeInput(value) {
    reset();
    setInput(value);
  }

  function changeDirection(value) {
    reset();
    setDirection(value);
  }

  async function run() {
    if (!input) {
      setError(gzipMessage("EMPTY", language));
      return;
    }
    const runId = ++runIdRef.current;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const next = compress
        ? await gzipCompress(input)
        : await gzipDecompress(input);
      if (runId === runIdRef.current) setResult(next);
    } catch (cause) {
      if (runId === runIdRef.current) {
        setError(gzipMessage(cause.code || "INVALID_GZIP", language));
      }
    } finally {
      if (runId === runIdRef.current) setBusy(false);
    }
  }

  function swap() {
    if (!result) return;
    changeInput(compress ? result.base64 : result.text);
    setDirection(compress ? "decompress" : "compress");
  }

  async function copy() {
    if (!result) return;
    try {
      await copyText(compress ? result.base64 : result.text);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  const output = result ? (compress ? result.base64 : result.text) : "";
  const stats = result
    ? compress
      ? [
          { label: t("原始大小", "Original size"), value: formatByteSize(result.inputBytes, language) },
          { label: t("Gzip 大小", "Gzip size"), value: formatByteSize(result.outputBytes, language) },
          {
            label: t("体积减少", "Size reduction"),
            value: `${Math.max(0, (1 - result.outputBytes / result.inputBytes) * 100).toFixed(1)}%`,
          },
        ]
      : [
          { label: t("Gzip 大小", "Gzip size"), value: formatByteSize(result.inputBytes, language) },
          { label: t("原始大小", "Original size"), value: formatByteSize(result.outputBytes, language) },
          {
            label: t("压缩比", "Compression ratio"),
            value: `${(result.outputBytes / result.inputBytes).toFixed(2)}×`,
          },
        ]
    : [];

  return (
    <Card className="workspace-card--compact local-tool">
      <CardContent className="local-tool__content">
        <Field label={t("操作方向", "Direction")} htmlFor="gzip-direction">
          <Select
            id="gzip-direction"
            value={direction}
            disabled={busy}
            onChange={(event) => changeDirection(event.target.value)}
          >
            <option value="compress">{t("文本 → Gzip（Base64）", "Text → Gzip (Base64)")}</option>
            <option value="decompress">{t("Gzip（Base64）→ 文本", "Gzip (Base64) → Text")}</option>
          </Select>
        </Field>
        <div className="button-row">
          <Button type="button" disabled={busy || !input} onClick={run}>
            <Play size={16} />
            {busy
              ? t("处理中…", "Processing…")
              : compress
                ? t("压缩为 Gzip", "Compress to Gzip")
                : t("解压 Gzip", "Decompress Gzip")}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => {
              changeDirection("compress");
              setInput(EXAMPLE);
            }}
          >
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button type="button" variant="outline" disabled={busy || !result} onClick={swap}>
            <ArrowRightLeft size={16} />
            {t("交换并反向转换", "Swap & convert back")}
          </Button>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => changeInput("")}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          aria-live="polite"
          className={error ? "local-tool__error" : result ? "local-tool__success" : "local-tool__note"}
        >
          {error
            ? error
            : busy
              ? t("正在浏览器本地处理，请稍候。", "Processing locally in your browser. Please wait.")
              : result
                ? compress
                  ? t("压缩完成，结果已编码为 Base64，可下载原始 .gz 文件。", "Compressed. The result is Base64; download the original .gz file.")
                  : t("解压完成，已还原为 UTF-8 文本。", "Decompressed and restored as UTF-8 text.")
                : t(
                    compress
                      ? "输入文本后点击压缩，支持中文、Emoji 与换行。"
                      : "粘贴本工具生成的 Base64 压缩结果，自动忽略空白。",
                    compress
                      ? "Enter text and compress it. Chinese, emoji and line breaks are supported."
                      : "Paste a Base64 result produced by this tool. Whitespace is ignored.",
                  )}
        </p>
        <div className="local-tool__editors">
          <Field
            label={compress ? t("原始文本", "Original text") : t("Gzip Base64 输入", "Gzip Base64 input")}
            hint={compress ? t("最多 2 MB UTF-8 文本", "Up to 2 MB of UTF-8 text") : t("最多 4 MB 压缩数据", "Up to 4 MB of compressed data")}
            htmlFor="gzip-input"
          >
            <Textarea
              id="gzip-input"
              className="local-tool__code"
              mono={!compress}
              value={input}
              disabled={busy}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              onChange={(event) => changeInput(event.target.value)}
              placeholder={compress ? t("输入或粘贴要压缩的文本…", "Type or paste text to compress…") : t("粘贴 H4sI… 开头的 Base64 数据…", "Paste Base64 data beginning with H4sI…")}
            />
          </Field>
          <Field
            label={compress ? t("Gzip Base64 结果（只读）", "Gzip Base64 result (read only)") : t("解压文本（只读）", "Decompressed text (read only)")}
            htmlFor="gzip-output"
          >
            <Textarea
              id="gzip-output"
              className="local-tool__code"
              mono={compress}
              value={output}
              readOnly
              spellCheck={false}
              placeholder={t("处理结果将显示在这里", "The result appears here")}
            />
          </Field>
        </div>
        {result ? (
          <>
            <StatGrid compact items={stats} />
            <div className="button-row">
              <Button type="button" variant="outline" onClick={copy}>
                <Copy size={16} />
                {t("复制结果", "Copy result")}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (compress) {
                    downloadGzip("result.gz", result.bytes);
                  } else {
                    downloadTextFile("result.txt", result.text, "text/plain;charset=utf-8");
                  }
                }}
              >
                <Download size={16} />
                {compress ? t("下载 .gz", "Download .gz") : t("下载 .txt", "Download .txt")}
              </Button>
            </div>
          </>
        ) : null}
        <p className="local-tool__note">
          {t(
            "所有压缩与解压均在浏览器本地完成，不上传或保存内容。Gzip 只压缩数据，不提供加密或保密性；下载的 .gz 可使用系统解压工具打开。",
            "Compression and decompression run entirely in your browser. Nothing is uploaded or stored. Gzip reduces size but does not encrypt data; downloaded .gz files can be opened with standard extraction tools.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
