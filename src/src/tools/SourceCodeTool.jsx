import { useState } from "react";
import {
  AlignLeft,
  Check,
  Copy,
  Download,
  FlaskConical,
  Minimize2,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Select,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { localError, useLocalJob } from "./useLocalJob";
import { SourceCodeEditor } from "./SourceCodeEditor";
import "./local-tools.css";
import "./source-code-tool.css";

const TOOLS = {
  "yaml-editor": {
    kind: "yaml",
    name: "YAML",
    example:
      '# Application configuration\nservice: { name: toolbox, enabled: true }\nports: [8080, 8081]\ndefaults: &defaults\n  retries: 3\nworker:\n  settings: *defaults\n  account_id: "00123"\n',
    note: [
      "支持 YAML 1.2 Core 单文档。语法通过不代表 Docker、Kubernetes 或 CI 配置有效。转 JSON 时会拒绝循环引用、非字符串键和无法安全表示的数字；日期文本保持字符串。",
      "Supports one YAML 1.2 Core document. Valid syntax does not establish a valid Docker, Kubernetes or CI configuration. JSON conversion rejects cycles, non-string keys and unsafe numbers. Date text remains a string.",
    ],
  },
  "html-formatter": {
    kind: "html",
    name: "HTML",
    example:
      '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Example</title></head><body>\n  <!-- A sample page -->\n  <main class="page"><h1>Hello, 世界</h1><p><span>Simple</span> <strong>and useful.</strong></p><pre>Keep  this\n  spacing.</pre></main>\n</body></html>',
    note: [
      "支持标准 HTML 文档和片段，按默认 HTML 显示规则格式化空白。保守压缩保留内联文本间的空格、pre/textarea 内容及内嵌 JS/CSS，删除普通注释。自定义 white-space 样式可能影响文本空白，请检查结果。",
      "Supports standard HTML documents and fragments. Formatting uses default HTML display rules. Conservative minification retains inline text spacing, pre/textarea content and embedded JS/CSS, removing ordinary comments. Check results if custom white-space styles affect text.",
    ],
  },
  "css-formatter": {
    kind: "css",
    name: "CSS",
    example:
      "/*! Example stylesheet */\n:root { --space: 12px; --accent: #2563eb; }\n.card { display: -webkit-box; display: flex; gap: var(--space); width: calc(100% - 24px); color: var(--accent); }\n@media (max-width: 600px) { .card { flex-direction: column; } }\n",
    note: [
      "支持标准 CSS，不处理 SCSS/Less。压缩只精简语法空白与普通注释，保留许可注释、规则顺序、重复声明和属性值，不合并规则。语法解析不验证属性值或浏览器兼容性。",
      "Supports standard CSS, without SCSS/Less. Minification reduces syntax spacing and ordinary comments, retaining license comments, rule order, duplicate declarations and values without merging rules. Parsing does not validate values or browser compatibility.",
    ],
  },
};
const createWorker = () =>
  new Worker(new URL("./code-transform.worker.js", import.meta.url), {
    type: "module",
  });

export function SourceCodeTool({ tool, language }) {
  const config = TOOLS[tool.id];
  const isYaml = config.kind === "yaml";
  const en = language === "en";
  const t = (zh, english) => (en ? english : zh);
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState("2");
  const output = job.result?.output;
  function change(value) {
    job.reset();
    setInput(value);
  }
  function run(action) {
    job.run({
      kind: config.kind,
      input,
      options: { action, indent },
      language,
    });
  }
  async function copy() {
    try {
      await copyText(output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(
        t("复制失败，请手动复制。", "Copy failed. Please copy manually."),
        "error",
      );
    }
  }
  const valid = job.result?.valid;
  const status = job.error
    ? localError(job.error, language)
    : job.busy
      ? t(
          "正在本地处理，可随时取消…",
          "Processing locally. You can cancel at any time…",
        )
      : valid
        ? t(
            "YAML 语法校验通过。尚未验证具体平台的配置规则。",
            "YAML syntax is valid. Platform-specific configuration rules have not been checked.",
          )
        : output !== undefined
          ? t(
              "处理完成，可以复制或下载结果。",
              "Done. Copy or download the result.",
            )
          : t(
              "粘贴内容，或加载示例开始。",
              "Paste content or load an example to begin.",
            );
  return (
    <Card>
      <CardContent className="local-tool__content source-code-tool">
        <div className="source-code-tool__options">
          <Field
            label={t("缩进", "Indentation")}
            htmlFor={`${config.kind}-indent`}
            className="source-code-tool__indent"
          >
            <Select
              id={`${config.kind}-indent`}
              value={indent}
              onChange={(event) => {
                setIndent(event.target.value);
                job.reset();
              }}
            >
              <option value="2">{t("2 空格", "2 spaces")}</option>
              <option value="4">{t("4 空格", "4 spaces")}</option>
              {!isYaml ? <option value="tab">Tab</option> : null}
            </Select>
          </Field>
          <p className="local-tool__note">
            {t(
              "浏览器本地处理 · 不上传内容",
              "Processed in your browser · No uploads",
            )}
          </p>
        </div>
        <div className="button-row">
          <Button disabled={job.busy} onClick={() => run("format")}>
            <AlignLeft size={16} />
            {t("格式化", "Format")}
          </Button>
          {isYaml ? (
            <>
              <Button
                variant="outline"
                disabled={job.busy}
                onClick={() => run("validate")}
              >
                <Check size={16} />
                {t("校验语法", "Validate syntax")}
              </Button>
              <Button
                variant="outline"
                disabled={job.busy}
                onClick={() => run("json")}
              >
                {t("转为 JSON", "Convert to JSON")}
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              disabled={job.busy}
              onClick={() => run("minify")}
            >
              <Minimize2 size={16} />
              {t("压缩", "Minify")}
            </Button>
          )}
          {job.busy ? (
            <Button variant="outline" onClick={job.reset}>
              {t("取消", "Cancel")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => change(config.example)}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => change("")}>
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          aria-live="polite"
          className={`source-code-tool__status ${job.error ? "local-tool__error" : valid || output !== undefined ? "local-tool__success" : "local-tool__note"}`}
        >
          {status}
        </p>
        <div className="local-tool__editors" aria-busy={job.busy}>
          <div className="field">
            <div className="field__meta">
              <span className="field__label" id={`${config.kind}-input-label`}>
                {t(`${config.name} 输入`, `${config.name} input`)}
              </span>
              <span className="field__hint" id={`${config.kind}-input-hint`}>
                {t("最多 200,000 字符", "Up to 200,000 characters")}
              </span>
            </div>
            <SourceCodeEditor
              id={`${config.kind}-input`}
              labelId={`${config.kind}-input-label`}
              hintId={`${config.kind}-input-hint`}
              kind={config.kind}
              indent={indent}
              value={input}
              onChange={change}
              placeholder={t(
                `粘贴 ${config.name} 内容…`,
                `Paste ${config.name} content…`,
              )}
            />
          </div>
          <div className="field">
            <div className="field__meta">
              <span className="field__label" id={`${config.kind}-output-label`}>
                {job.result?.extension === "json"
                  ? t("JSON 结果", "JSON result")
                  : t("处理结果", "Result")}
              </span>
              <span className="field__hint" id={`${config.kind}-output-hint`}>
                {t("只读", "Read only")}
              </span>
            </div>
            <SourceCodeEditor
              id={`${config.kind}-output`}
              labelId={`${config.kind}-output-label`}
              hintId={`${config.kind}-output-hint`}
              kind={job.result?.extension === "json" ? "json" : config.kind}
              indent={indent}
              readOnly
              value={output ?? ""}
              placeholder={t(
                "处理结果将显示在这里",
                "Processed content appears here",
              )}
            />
          </div>
        </div>
        {output !== undefined ? (
          <div className="local-tool__section">
            <StatGrid
              compact
              items={[
                {
                  label: t("输入 / UTF-8", "Input / UTF-8"),
                  value: `${job.result.inputBytes.toLocaleString(en ? "en-US" : "zh-CN")} B`,
                },
                {
                  label: t("输出 / UTF-8", "Output / UTF-8"),
                  value: `${job.result.outputBytes.toLocaleString(en ? "en-US" : "zh-CN")} B`,
                },
                {
                  label: t("体积变化", "Size change"),
                  value: `${job.result.outputBytes > job.result.inputBytes ? "+" : ""}${((job.result.outputBytes / job.result.inputBytes - 1) * 100).toFixed(1)}%`,
                },
              ]}
            />
            <div className="button-row">
              <Button variant="outline" onClick={copy}>
                <Copy size={16} />
                {t("复制结果", "Copy result")}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  downloadTextFile(
                    `result.${job.result.extension}`,
                    output,
                    "text/plain;charset=utf-8",
                  )
                }
              >
                <Download size={16} />
                {t(
                  `下载 .${job.result.extension}`,
                  `Download .${job.result.extension}`,
                )}
              </Button>
            </div>
          </div>
        ) : null}
        <p className="local-tool__note">{config.note[en ? 1 : 0]}</p>
        <p className="local-tool__note">
          {t(
            "输入内容不会执行，也不会加载其中的链接或外部资源。",
            "Input is never executed, and its links or external resources are never loaded.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
