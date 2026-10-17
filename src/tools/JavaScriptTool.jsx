import { useState } from "react";
import {
  AlignLeft,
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
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { localError, useLocalJob } from "./useLocalJob";
import "./local-tools.css";
import "./batch-tools.css";

const EXAMPLE =
  '// Keep URLs and regular expressions intact\nfunction greet(name){const url="https://example.com/a//b";return {message:`Hello, ${name}!`,url,valid:/a\\/b/.test("a/b")}}\nconsole.log(greet("World"));';
const createWorker = () =>
  new Worker(new URL("./javascript-format.worker.js", import.meta.url), {
    type: "module",
  });

export function JavaScriptTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const job = useLocalJob(createWorker);
  const [input, setInput] = useState("");
  const [indent, setIndent] = useState("2");
  const [module, setModule] = useState(false);
  const [mangle, setMangle] = useState(false);
  function change(value) {
    setInput(value);
    job.reset();
  }
  function run(action) {
    job.run({ input, options: { action, indent, module, mangle } });
  }
  async function copy() {
    try {
      await copyText(job.result.output);
      toast(t("已复制代码", "Code copied"));
    } catch {
      toast(
        t("复制失败，请手动复制。", "Copy failed. Please copy manually."),
        "error",
      );
    }
  }
  const output = job.result?.output;
  const error =
    job.error === "JS_TOO_LARGE"
      ? t("单次最多处理 200,000 个字符。", "Limit: 200,000 characters per run.")
      : localError(job.error, language);
  return (
    <Card>
      <CardContent className="local-tool__content batch-tool__content">
        <div className="local-tool__controls">
          <Field label={t("缩进", "Indentation")} htmlFor="js-indent">
            <Select
              id="js-indent"
              value={indent}
              onChange={(event) => {
                setIndent(event.target.value);
                job.reset();
              }}
            >
              <option value="2">{t("2 空格", "2 spaces")}</option>
              <option value="4">{t("4 空格", "4 spaces")}</option>
              <option value="tab">Tab</option>
            </Select>
          </Field>
          <Field
            label={t("压缩时的代码模式", "Minification mode")}
            htmlFor="js-mode"
          >
            <Select
              id="js-mode"
              value={module ? "module" : "script"}
              onChange={(event) => {
                setModule(event.target.value === "module");
                job.reset();
              }}
            >
              <option value="script">{t("普通脚本", "Classic script")}</option>
              <option value="module">ES Module (import / export)</option>
            </Select>
          </Field>
          <label className="batch-tool__check">
            <input
              type="checkbox"
              checked={mangle}
              onChange={(event) => {
                setMangle(event.target.checked);
                job.reset();
              }}
            />
            {t("压缩时缩短局部变量名", "Shorten local names when minifying")}
          </label>
        </div>
        <div className="button-row">
          <Button disabled={job.busy} onClick={() => run("format")}>
            <AlignLeft size={16} />
            {job.busy ? t("处理中…", "Processing…") : t("格式化", "Format")}
          </Button>
          <Button
            disabled={job.busy}
            variant="outline"
            onClick={() => run("minify")}
          >
            <Minimize2 size={16} />
            {t("压缩", "Minify")}
          </Button>
          {job.busy ? (
            <Button variant="outline" onClick={job.reset}>
              {t("取消", "Cancel")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => change(EXAMPLE)}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => change("")}>
            {t("清空", "Clear")}
          </Button>
          {output !== undefined ? (
            <>
              <Button variant="outline" onClick={copy}>
                <Copy size={16} />
                {t("复制结果", "Copy result")}
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  downloadTextFile(
                    "result.js",
                    output,
                    "text/javascript;charset=utf-8",
                  )
                }
              >
                <Download size={16} />
                {t("下载 .js", "Download .js")}
              </Button>
            </>
          ) : null}
        </div>
        <p
          role="status"
          aria-live="polite"
          className={
            job.error
              ? "local-tool__error batch-tool__diagnostic"
              : "local-tool__note"
          }
        >
          {job.error
            ? error
            : output !== undefined
              ? t(
                  `输入 ${input.length} 字符 → 输出 ${output.length} 字符`,
                  `Input: ${input.length} characters → Output: ${output.length} characters`,
                )
              : ""}
        </p>
        <div className="local-tool__editors">
          <Field
            label={t("JavaScript 输入", "JavaScript input")}
            htmlFor="js-input"
          >
            <Textarea
              id="js-input"
              mono
              spellCheck={false}
              className="local-tool__code"
              value={input}
              onChange={(event) => change(event.target.value)}
              placeholder={t("粘贴 JavaScript 代码…", "Paste JavaScript code…")}
            />
          </Field>
          <Field label={t("处理结果", "Result")} htmlFor="js-output">
            <Textarea
              id="js-output"
              mono
              readOnly
              spellCheck={false}
              className="local-tool__code"
              value={output ?? ""}
              placeholder={t(
                "处理结果将显示在这里",
                "Processed code appears here",
              )}
            />
          </Field>
        </div>
        <p className="local-tool__note">
          {t(
            "代码仅在浏览器本地解析，不会执行或上传。支持 JavaScript；TypeScript 和 JSX 不属于首版支持范围。压缩保留许可注释，不重命名对象属性；ES Module 模式允许顶层优化。",
            "Code is parsed locally, never executed or uploaded. JavaScript is supported; TypeScript and JSX are outside this release. Minification retains license comments and does not rename object properties. ES Module mode permits top-level optimization.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
