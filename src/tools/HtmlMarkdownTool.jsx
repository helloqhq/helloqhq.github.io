import { useEffect, useRef, useState } from "react";
import { ArrowRightLeft, Copy, Download, FlaskConical } from "lucide-react";
import { Button, Card, CardContent } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  convertHtmlToMarkdown,
  HTML_MARKDOWN_LIMIT,
  htmlMarkdownMessage,
} from "../lib/html-markdown.js";
import { SourceCodeEditor } from "./SourceCodeEditor";
import "./local-tools.css";
import "./source-code-tool.css";

const EXAMPLE =
  '<article>\n  <h1>在线工具箱</h1>\n  <p>把 <strong>HTML</strong> 整理为 Markdown。</p>\n  <ul><li>本地转换</li><li>复制或下载</li></ul>\n  <blockquote>保留内容结构。</blockquote>\n  <pre><code class="language-js">const hello = "world";\nconsole.log(hello);</code></pre>\n  <table><tr><th>格式</th><th>用途</th></tr><tr><td>Markdown</td><td>文档</td></tr></table>\n  <p><a href="https://utool.top/">UTool</a></p>\n</article>';
export function HtmlMarkdownTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const version = useRef(0);
  const fileRef = useRef(null);
  useEffect(
    () => () => {
      version.current++;
    },
    [],
  );
  function change(value) {
    version.current++;
    setLoading(false);
    setInput(value);
    setResult(null);
    setError("");
  }
  async function importFile(file) {
    if (!file) return;
    change("");
    const current = version.current;
    setLoading(true);
    try {
      if (file.size > 1024 * 1024) throw new Error("HTML_TOO_LARGE");
      const buffer = await file.arrayBuffer();
      const text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
      if (text.length > HTML_MARKDOWN_LIMIT) throw new Error("HTML_TOO_LARGE");
      if (version.current === current) change(text);
    } catch (err) {
      if (version.current === current)
        setError(
          htmlMarkdownMessage(
            err.message === "HTML_TOO_LARGE" ? err.message : "HTML_FILE_ERROR",
            language,
          ),
        );
    } finally {
      if (version.current === current) setLoading(false);
    }
  }
  function convert() {
    setResult(null);
    setError("");
    try {
      setResult(convertHtmlToMarkdown(input, document));
    } catch (err) {
      setError(
        htmlMarkdownMessage(
          [
            "EMPTY_INPUT",
            "HTML_TOO_LARGE",
            "HTML_COMPLEX",
            "HTML_OUTPUT_TOO_LARGE",
          ].includes(err.message)
            ? err.message
            : "HTML_ERROR",
          language,
        ),
      );
    }
  }
  async function copy() {
    try {
      await copyText(result.output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(
        t("复制失败，请手动复制。", "Copy failed. Please copy manually."),
        "error",
      );
    }
  }
  return (
    <Card>
      <CardContent className="local-tool__content source-code-tool">
        <div className="button-row">
          <Button disabled={loading} onClick={convert}>
            <ArrowRightLeft size={16} />
            {t("转为 Markdown", "Convert to Markdown")}
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            {t("导入 HTML", "Import HTML")}
          </Button>
          <input
            hidden
            ref={fileRef}
            type="file"
            accept=".html,.htm,text/html"
            aria-label={t("导入 HTML 文件", "Import HTML file")}
            onChange={(e) => {
              importFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <Button variant="outline" onClick={() => change(EXAMPLE)}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => change("")}>
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          className={`source-code-tool__status ${error ? "local-tool__error" : result ? "local-tool__success" : "local-tool__note"}`}
        >
          {error ||
            (loading
              ? t("正在读取文件…", "Reading file…")
              : result
                ? t(
                    "转换完成，可以复制或下载结果。",
                    "Converted. Copy or download the result.",
                  )
                : t(
                    "粘贴 HTML 或导入 UTF-8 文件，最多 200,000 字符。",
                    "Paste HTML or import a UTF-8 file, up to 200,000 characters.",
                  ))}
        </p>
        {result?.warnings.map((code) => (
          <p className="local-tool__note" key={code}>
            {htmlMarkdownMessage(code, language)}
          </p>
        ))}
        <div className="local-tool__editors">
          <div className="field">
            <span className="field__label" id="html-md-input-label">
              {t("HTML 输入", "HTML input")}
            </span>
            <SourceCodeEditor
              id="html-md-input"
              labelId="html-md-input-label"
              kind="html"
              indent="2"
              value={input}
              onChange={change}
              placeholder={t("粘贴 HTML 内容…", "Paste HTML content…")}
            />
          </div>
          <div className="field">
            <span className="field__label" id="html-md-output-label">
              {t("Markdown 结果（只读）", "Markdown result (read only)")}
            </span>
            <SourceCodeEditor
              id="html-md-output"
              labelId="html-md-output-label"
              kind="markdown"
              indent="2"
              value={result?.output ?? ""}
              readOnly
              placeholder={t(
                "转换结果将显示在这里",
                "Converted Markdown appears here",
              )}
            />
          </div>
        </div>
        {result && (
          <div className="button-row">
            <Button variant="outline" onClick={copy}>
              <Copy size={16} />
              {t("复制结果", "Copy result")}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                downloadTextFile(
                  "result.md",
                  result.output,
                  "text/markdown;charset=utf-8",
                )
              }
            >
              <Download size={16} />
              {t("下载 Markdown", "Download Markdown")}
            </Button>
          </div>
        )}
        <p className="local-tool__note">
          {t(
            "本地转换，不上传内容、不执行脚本、不加载图片或链接。支持常规表格，复杂表格保留可读文本。Markdown 不包含原页面的布局、样式和交互。",
            "Converted locally without uploads, script execution or loading images and links. Simple tables are supported; complex tables retain readable text. Markdown does not retain the page’s layout, styles or interactions.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
