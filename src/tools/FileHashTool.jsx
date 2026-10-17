import { useEffect, useRef, useState } from "react";
import { Copy, FileCheck, Upload, X } from "lucide-react";
import { Button, Card, CardContent, Field, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { HASH_ALGORITHMS, compareDigest } from "../lib/file-hash.js";
import { copyText } from "../lib/tool-utils";
import "./local-tools.css";

export function FileHashTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [algorithms, setAlgorithms] = useState(["MD5", "SHA256"]);
  const [expected, setExpected] = useState("");
  const [hashes, setHashes] = useState(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("idle");
  const [dragging, setDragging] = useState(false);
  const workerRef = useRef(null);
  const inputRef = useRef(null);
  const busy = status === "busy";

  function stop() {
    workerRef.current?.terminate();
    workerRef.current = null;
  }
  useEffect(() => () => stop(), []);

  function selectFile(next) {
    stop();
    setFile(next);
    setHashes(null);
    setProgress(0);
    setStatus("idle");
    setDragging(false);
  }

  function run() {
    if (!file || !algorithms.length) return;
    stop();
    setHashes(null);
    setProgress(0);
    setStatus("busy");
    try {
      const worker = new Worker(
        new URL("./file-hash.worker.js", import.meta.url),
        { type: "module" },
      );
      workerRef.current = worker;
      worker.onmessage = ({ data }) => {
        if (workerRef.current !== worker) return;
        if (typeof data.progress === "number") setProgress(data.progress);
        if (data.hashes) {
          setHashes(data.hashes);
          setStatus("done");
          stop();
        }
        if (data.error) {
          setStatus("error");
          stop();
        }
      };
      worker.onerror = () => {
        if (workerRef.current === worker) {
          setStatus("error");
          stop();
        }
      };
      worker.postMessage({ file, algorithms });
    } catch {
      setStatus("error");
      stop();
    }
  }

  async function copy(value) {
    try {
      await copyText(value);
      toast(t("已复制", "Copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  const comparisons = {
    match: t("摘要一致", "Digest matches"),
    different: t("摘要不一致", "Digest differs"),
    length: t("摘要长度不符", "Digest length differs"),
    invalid: t("请输入有效的十六进制摘要", "Enter a valid hexadecimal digest"),
  };
  const statusText = {
    idle: "",
    busy: t(
      "正在本地计算，可随时取消。",
      "Calculating locally. You can cancel at any time.",
    ),
    done: t("计算完成。", "Calculation complete."),
    cancelled: t("已取消，可以重新计算。", "Cancelled. You can start again."),
    error: t(
      "无法读取文件或加载计算模块，请重新选择文件后重试。",
      "Could not read the file or load the hash module. Select the file again and retry.",
    ),
  }[status];

  return (
    <Card className="workspace-card--compact local-tool">
      <CardContent className="local-tool__content">
        <div
          className={`local-tool__drop ${dragging ? "local-tool__drop--active" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files.length) {
              selectFile(e.dataTransfer.files[0]);
              if (inputRef.current) inputRef.current.value = "";
            }
          }}
        >
          <Upload size={28} aria-hidden="true" />
          <label htmlFor="file-hash-input">
            {t(
              "拖入一个文件，或选择本地文件",
              "Drop a file here, or choose a local file",
            )}
          </label>
          <input
            id="file-hash-input"
            type="file"
            ref={inputRef}
            onChange={(e) => {
              if (e.target.files[0]) selectFile(e.target.files[0]);
            }}
          />
          {file ? (
            <p className="local-tool__filename">
              <strong>{file.name}</strong>
              <br />
              <span className="local-tool__note">
                {new Intl.NumberFormat(
                  language === "en" ? "en" : "zh-CN",
                ).format(file.size)}{" "}
                {t("字节", "bytes")}
              </span>
            </p>
          ) : null}
          <p className="local-tool__note">
            {t(
              "文件留在当前浏览器，不会上传。",
              "Your file stays in this browser and is never uploaded.",
            )}
          </p>
        </div>
        <fieldset className="local-tool__algorithms" disabled={busy}>
          <legend>{t("计算算法", "Hash algorithms")}</legend>
          {Object.entries(HASH_ALGORITHMS).map(([key, meta]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={algorithms.includes(key)}
                onChange={(e) => {
                  setAlgorithms(
                    e.target.checked
                      ? [...algorithms, key]
                      : algorithms.filter((item) => item !== key),
                  );
                  setHashes(null);
                  setStatus("idle");
                  setProgress(0);
                }}
              />
              {meta.name}
            </label>
          ))}
        </fieldset>
        <div className="button-row">
          <Button
            type="button"
            disabled={busy || !file || !algorithms.length}
            onClick={run}
          >
            <FileCheck size={16} />
            {busy
              ? t("计算中…", "Calculating…")
              : t("计算文件哈希", "Calculate file hashes")}
          </Button>
          {busy ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                stop();
                setStatus("cancelled");
              }}
            >
              <X size={16} />
              {t("取消", "Cancel")}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            disabled={!file}
            onClick={() => {
              selectFile(null);
              setExpected("");
              if (inputRef.current) inputRef.current.value = "";
            }}
          >
            {t("清空", "Clear")}
          </Button>
          {hashes ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                copy(
                  Object.entries(hashes)
                    .map(
                      ([key, value]) =>
                        `${HASH_ALGORITHMS[key].name}: ${value}`,
                    )
                    .join("\n"),
                )
              }
            >
              <Copy size={16} />
              {t("复制全部", "Copy all")}
            </Button>
          ) : null}
        </div>
        {!algorithms.length ? (
          <p className="local-tool__note">
            {t("请至少选择一种算法。", "Select at least one algorithm.")}
          </p>
        ) : null}
        {busy || status === "done" ? (
          <div>
            <label className="local-tool__note" htmlFor="file-hash-progress">
              {t("计算进度", "Progress")} · {progress}%
            </label>
            <progress
              className="local-tool__progress"
              id="file-hash-progress"
              value={progress}
              max="100"
            />
          </div>
        ) : null}
        <p
          role="status"
          aria-live="polite"
          className={
            status === "error" ? "local-tool__error" : "local-tool__note"
          }
        >
          {statusText}
        </p>
        <Field
          label={t("期望摘要（可选）", "Expected digest (optional)")}
          htmlFor="file-hash-expected"
          hint={t(
            "粘贴十六进制摘要以比对，忽略首尾空白和大小写。",
            "Paste a hexadecimal digest to compare; letter case and surrounding whitespace are ignored.",
          )}
        >
          <Input
            id="file-hash-expected"
            mono
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder={t(
              "粘贴 MD5、SHA-1、SHA-256 或 SHA-512 摘要",
              "Paste an MD5, SHA-1, SHA-256, or SHA-512 digest",
            )}
          />
        </Field>
        {hashes ? (
          <section
            className="local-tool__section"
            aria-labelledby="file-hash-results-title"
          >
            <h2 id="file-hash-results-title">
              {t("文件哈希结果", "File hash results")}
            </h2>
            <div className="local-tool__hashes">
              {Object.entries(hashes).map(([key, value]) => {
                const comparison = expected.trim()
                  ? compareDigest(value, expected)
                  : null;
                return (
                  <article className="local-tool__hash" key={key}>
                    <div className="button-row button-row--between">
                      <h3>{HASH_ALGORITHMS[key].name}</h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={t(
                          `复制 ${HASH_ALGORITHMS[key].name}`,
                          `Copy ${HASH_ALGORITHMS[key].name}`,
                        )}
                        onClick={() => copy(value)}
                      >
                        <Copy size={14} />
                        {t("复制", "Copy")}
                      </Button>
                    </div>
                    <code>{value}</code>
                    {comparison ? (
                      <p
                        className={
                          comparison === "match"
                            ? "local-tool__success"
                            : "local-tool__error"
                        }
                      >
                        {comparisons[comparison]}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}
        <p className="local-tool__note">
          {t(
            "按文件原始字节分块计算，不受文件名、格式或文本编码影响。摘要可用于完整性比对；一致的摘要不能单独证明文件来源可信。",
            "Hashes use the original file bytes in chunks, independent of filename, format, or text encoding. A matching digest supports integrity checks but does not establish a trusted source.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
