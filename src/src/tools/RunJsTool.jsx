import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Download,
  Eraser,
  FlaskConical,
  Maximize2,
  Minimize2,
  Play,
  Terminal,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  buildRunJsPreview,
  isRunJsCodeWithinLimits,
  RUNJS_EDITOR_LIMIT,
  RUNJS_EXECUTION_TIMEOUT,
  RUNJS_TOTAL_LIMIT,
} from "../lib/runjs-preview";
import { SourceCodeEditor } from "./SourceCodeEditor";
import "./source-code-tool.css";
import "./runjs-tool.css";

const EXAMPLE = {
  html: `<main class="demo">
  <span class="eyebrow">Browser-local preview</span>
  <h1>Hello, RunJS!</h1>
  <p id="message">Edit HTML, CSS and JavaScript, then run your code.</p>
  <button id="action" type="button">Click me</button>
</main>`,
  css: `* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 32px;
  color: #172033;
  background: #f5f7fb;
  font-family: system-ui, sans-serif;
}
.demo {
  width: min(100%, 520px);
  padding: 36px;
  border: 1px solid #dce3ef;
  border-radius: 20px;
  background: white;
  box-shadow: 0 18px 50px rgba(30, 58, 95, .1);
}
.eyebrow { color: #2563eb; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
h1 { margin: 12px 0; font-size: clamp(28px, 6vw, 42px); }
p { color: #5b6578; line-height: 1.7; }
button { margin-top: 8px; padding: 10px 18px; border: 0; border-radius: 9px; color: white; background: #2563eb; font: inherit; cursor: pointer; }`,
  javascript: `const button = document.querySelector("#action");
const message = document.querySelector("#message");
let clicks = 0;

button.addEventListener("click", () => {
  clicks += 1;
  message.textContent = \`Button clicked \${clicks} time\${clicks === 1 ? "" : "s"}.\`;
  console.log("Button clicked", { clicks });
});

console.log("RunJS preview ready", { local: true });`,
};

const EMPTY = { html: "", css: "", javascript: "" };
const LOG_LEVELS = new Set(["debug", "info", "log", "warn", "error", "trace"]);

function buildDownloadDocument(html) {
  const parsed = new DOMParser().parseFromString(
    html || "<!doctype html><html><head><title>RunJS Preview</title></head><body></body></html>",
    "text/html",
  );
  if (!parsed.title) parsed.title = "RunJS Preview";
  const stylesheet = parsed.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = "style.css";
  parsed.head.appendChild(stylesheet);
  const script = parsed.createElement("script");
  script.src = "script.js";
  parsed.body.appendChild(script);
  return `<!doctype html>\n${parsed.documentElement.outerHTML}`;
}

export function RunJsTool({ language }) {
  const en = language === "en";
  const t = (zh, english) => (en ? english : zh);
  const toast = useToast();
  const [drafts, setDrafts] = useState(EXAMPLE);
  const [applied, setApplied] = useState(EXAMPLE);
  const [autoRun, setAutoRun] = useState(false);
  const [runId, setRunId] = useState(1);
  const [logs, setLogs] = useState([]);
  const [previewReady, setPreviewReady] = useState(false);
  const [timedOutRunId, setTimedOutRunId] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const iframeRef = useRef(null);
  const runIdRef = useRef(runId);
  const loadedRunIdRef = useRef(null);
  const executionTimerRef = useRef(null);
  const logIdRef = useRef(0);
  const autoSignatureRef = useRef(JSON.stringify(EXAMPLE));
  const previewDocument = useMemo(
    () => buildRunJsPreview({
      ...(timedOutRunId === runId ? EMPTY : applied),
      runId,
    }),
    [applied, runId, timedOutRunId],
  );
  const withinLimits = isRunJsCodeWithinLimits(drafts);
  const limitError = withinLimits
    ? ""
    : t(
        `每个编辑器最多 ${RUNJS_EDITOR_LIMIT.toLocaleString()} 字符，总计最多 ${RUNJS_TOTAL_LIMIT.toLocaleString()} 字符。`,
        `Each editor allows ${RUNJS_EDITOR_LIMIT.toLocaleString()} characters, with ${RUNJS_TOTAL_LIMIT.toLocaleString()} in total.`,
      );
  const dirty =
    drafts.html !== applied.html ||
    drafts.css !== applied.css ||
    drafts.javascript !== applied.javascript;
  const editors = [
    {
      key: "html",
      label: "HTML",
      kind: "html",
      placeholder: t("粘贴 HTML 文档或片段…", "Paste an HTML document or fragment…"),
    },
    {
      key: "css",
      label: "CSS",
      kind: "css",
      placeholder: t("编写 CSS 样式…", "Write CSS styles…"),
    },
    {
      key: "javascript",
      label: "JavaScript",
      kind: "javascript",
      placeholder: t("编写 JavaScript 代码…", "Write JavaScript code…"),
    },
  ];

  const commitCode = useCallback(
    (next) => {
      if (!isRunJsCodeWithinLimits(next)) {
        setError(
          t(
            `每个编辑器最多 ${RUNJS_EDITOR_LIMIT.toLocaleString()} 字符，总计最多 ${RUNJS_TOTAL_LIMIT.toLocaleString()} 字符。`,
            `Each editor allows ${RUNJS_EDITOR_LIMIT.toLocaleString()} characters, with ${RUNJS_TOTAL_LIMIT.toLocaleString()} in total.`,
          ),
        );
        return;
      }
      const nextRunId = runIdRef.current + 1;
      runIdRef.current = nextRunId;
      loadedRunIdRef.current = null;
      window.clearTimeout(executionTimerRef.current);
      executionTimerRef.current = null;
      setError("");
      setTimedOutRunId(null);
      setApplied(next);
      setLogs([]);
      setPreviewReady(false);
      setRunId(nextRunId);
    },
    [t],
  );

  const applyCurrentCode = useCallback(() => {
    commitCode(drafts);
  }, [commitCode, drafts]);

  useEffect(() => {
    function handleMessage(event) {
      const data = event.data;
      if (
        !data ||
        data.channel !== "utool-runjs" ||
        data.runId !== runIdRef.current ||
        event.source !== iframeRef.current?.contentWindow ||
        event.origin !== "null"
      ) {
        return;
      }
      if (data.type === "clear") {
        setLogs([]);
        return;
      }
      if (data.type !== "log" || !LOG_LEVELS.has(data.level) || !Array.isArray(data.args)) {
        return;
      }
      const entry = {
        id: ++logIdRef.current,
        level: data.level,
        text: data.args
          .map((value) => String(value).slice(0, 4000))
          .join(" ")
          .slice(0, 8000),
      };
      setLogs((current) => [...current, entry].slice(-200));
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, []);

  useEffect(() => {
    setTimedOutRunId(null);
    if (loadedRunIdRef.current === runId) return undefined;

    const message = language === "en"
      ? "Execution timed out after 5 seconds. The preview was stopped."
      : "执行超过 5 秒，已停止预览。";
    const timer = window.setTimeout(() => {
      if (executionTimerRef.current !== timer) return;
      executionTimerRef.current = null;
      setTimedOutRunId(runId);
      setError(message);
      setLogs((current) => [
        ...current,
        { id: ++logIdRef.current, level: "error", text: message },
      ].slice(-200));
    }, RUNJS_EXECUTION_TIMEOUT);
    executionTimerRef.current = timer;

    return () => {
      window.clearTimeout(timer);
      if (executionTimerRef.current === timer) executionTimerRef.current = null;
    };
  }, [runId, language]);

  useEffect(() => {
    if (!autoRun || !withinLimits) return undefined;
    const signature = JSON.stringify(drafts);
    if (signature === autoSignatureRef.current) return undefined;
    autoSignatureRef.current = signature;
    const timer = window.setTimeout(applyCurrentCode, 700);
    return () => window.clearTimeout(timer);
  }, [applyCurrentCode, autoRun, drafts, withinLimits]);

  useEffect(() => {
    if (!expanded) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.querySelector(".runjs-tool__preview--expanded button")?.focus();
    function handleKeyDown(event) {
      if (event.key === "Escape") setExpanded(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [expanded]);

  function loadExample() {
    autoSignatureRef.current = JSON.stringify(EXAMPLE);
    setDrafts(EXAMPLE);
    commitCode(EXAMPLE);
  }

  function clearAll() {
    autoSignatureRef.current = JSON.stringify(EMPTY);
    setDrafts(EMPTY);
    commitCode(EMPTY);
  }

  async function copyConsole() {
    if (!logs.length) return;
    try {
      await copyText(logs.map((entry) => entry.text).join("\n"));
      toast(t("控制台输出已复制", "Console output copied"), "success");
    } catch {
      toast(t("复制失败，请手动选择输出。", "Copy failed. Select the output manually."), "error");
    }
  }

  async function downloadProject() {
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      zip.file("index.html", buildDownloadDocument(drafts.html));
      zip.file("style.css", drafts.css);
      zip.file("script.js", drafts.javascript);
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "utool-runjs.zip";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(t("项目压缩包已下载", "Project ZIP downloaded"), "success");
    } catch {
      toast(t("打包失败，请稍后重试。", "Could not create the ZIP. Try again."), "error");
    }
  }

  const status = error || limitError
    ? error || limitError
    : dirty && !autoRun
      ? t("代码已修改，点击运行更新预览。", "Code changed. Run it to update the preview.")
      : dirty && autoRun
        ? t("等待自动运行…", "Waiting for auto-run…")
        : !previewReady
          ? t("正在加载隔离预览…", "Loading the isolated preview…")
          : t("预览已更新；异常会显示在控制台。", "Preview updated. Exceptions appear in the console.");

  return (
    <Card>
      <CardContent className="runjs-tool">
        <div className="runjs-tool__toolbar">
          <div>
            <h2 className="runjs-tool__section-title">{t("代码与预览", "Code and preview")}</h2>
            <p className="runjs-tool__note">
              {t(
                "仅在沙箱中运行；外部资源、网络请求、弹窗与表单提交默认被阻止。初始同步执行超过 5 秒会停止预览。",
                "Runs only in a sandbox. External resources, network requests, popups and form submissions are blocked by default. Initial synchronous execution stops after 5 seconds.",
              )}
            </p>
          </div>
          <label className="runjs-tool__auto-run">
            <input
              type="checkbox"
              checked={autoRun}
              onChange={(event) => setAutoRun(event.target.checked)}
            />
            {t("自动运行", "Auto-run")}
          </label>
        </div>

        <div className="button-row runjs-tool__actions">
          <Button disabled={!withinLimits} onClick={applyCurrentCode}>
            <Play size={16} />
            {t("运行", "Run")}
          </Button>
          <Button variant="outline" onClick={loadExample}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="outline" disabled={!withinLimits} onClick={downloadProject}>
            <Download size={16} />
            {t("下载 ZIP", "Download ZIP")}
          </Button>
          <Button variant="ghost" onClick={clearAll}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>

        <p
          role="status"
          aria-live="polite"
          className={`runjs-tool__status ${error || limitError ? "runjs-tool__status--error" : dirty ? "runjs-tool__status--dirty" : "runjs-tool__status--ready"}`}
        >
          {status}
        </p>

        <div className="runjs-tool__editors">
          {editors.map((editor) => (
            <div key={editor.key} className="field runjs-tool__editor">
              <span className="field__meta">
                <span className="field__label" id={`runjs-${editor.key}-label`}>
                  {editor.label}
                </span>
                <span className="field__hint" id={`runjs-${editor.key}-hint`}>
                  {t(
                    `${drafts[editor.key].length.toLocaleString()} / ${RUNJS_EDITOR_LIMIT.toLocaleString()}`,
                    `${drafts[editor.key].length.toLocaleString()} / ${RUNJS_EDITOR_LIMIT.toLocaleString()}`,
                  )}
                </span>
              </span>
              <SourceCodeEditor
                id={`runjs-${editor.key}`}
                labelId={`runjs-${editor.key}-label`}
                hintId={`runjs-${editor.key}-hint`}
                kind={editor.kind}
                indent="2"
                value={drafts[editor.key]}
                onChange={(value) =>
                  setDrafts((current) => ({ ...current, [editor.key]: value }))
                }
                placeholder={editor.placeholder}
              />
            </div>
          ))}
        </div>

        <section
          className={`runjs-tool__preview ${expanded ? "runjs-tool__preview--expanded" : ""}`}
          role={expanded ? "dialog" : undefined}
          aria-modal={expanded ? "true" : undefined}
          aria-label={t("运行预览", "Run preview")}
        >
          <header className="runjs-tool__preview-header">
            <div className="runjs-tool__preview-title">
              <span className={`runjs-tool__status-dot ${previewReady ? "is-ready" : ""}`} />
              <h2>{t("运行预览", "Run preview")}</h2>
            </div>
            <div className="runjs-tool__preview-actions">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setExpanded((value) => !value)}
                aria-label={expanded ? t("退出全屏", "Exit fullscreen") : t("全屏预览", "Fullscreen preview")}
              >
                {expanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                {expanded ? t("退出全屏", "Exit fullscreen") : t("全屏", "Fullscreen")}
              </Button>
            </div>
          </header>
          <iframe
            key={`${runId}-${timedOutRunId === runId ? "stopped" : "running"}`}
            ref={iframeRef}
            className="runjs-tool__frame"
            title={t("RunJS 隔离预览", "RunJS sandboxed preview")}
            sandbox="allow-scripts"
            srcDoc={previewDocument}
            referrerPolicy="no-referrer"
            onLoad={() => {
              loadedRunIdRef.current = runId;
              if (timedOutRunId === runId) return;
              window.clearTimeout(executionTimerRef.current);
              executionTimerRef.current = null;
              setPreviewReady(true);
            }}
          />
          <div className="runjs-tool__console">
            <div className="runjs-tool__console-header">
              <div>
                <Terminal size={15} />
                <h3>{t("控制台", "Console")}</h3>
                <span>{logs.length}</span>
              </div>
              <div>
                <Button variant="ghost" size="sm" disabled={!logs.length} onClick={copyConsole}>
                  {t("复制", "Copy")}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={!logs.length}
                  onClick={() => setLogs([])}
                >
                  {t("清空", "Clear")}
                </Button>
              </div>
            </div>
            <div className="runjs-tool__console-output" role="log" aria-live="polite" aria-relevant="additions">
              {logs.length ? (
                logs.map((entry) => (
                  <div className={`runjs-tool__log runjs-tool__log--${entry.level}`} key={entry.id}>
                    <span>{entry.level === "log" || entry.level === "info" || entry.level === "debug" ? "›" : entry.level === "error" ? "×" : "!"}</span>
                    <pre>{entry.text}</pre>
                  </div>
                ))
              ) : (
                <p className="runjs-tool__console-empty">
                  {t("暂无输出。使用 console.log() 查看结果。", "No output yet. Use console.log() to inspect values.")}
                </p>
              )}
            </div>
          </div>
        </section>

        <StatGrid
          compact
          items={[
            { label: t("预览方式", "Preview"), value: t("沙箱隔离", "Sandboxed") },
            { label: t("网络请求", "Network"), value: t("默认阻止", "Blocked") },
            { label: t("代码上传", "Uploads"), value: t("不会上传", "None") },
          ]}
        />

        {expanded
          ? createPortal(
              <div className="runjs-tool__backdrop" onClick={() => setExpanded(false)} />,
              document.body,
            )
          : null}
      </CardContent>
    </Card>
  );
}
