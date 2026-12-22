import { useMemo, useState } from "react";
import { ArrowLeftRight, Copy } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  SAMPLE_HTML_SNIPPET,
  TARGET_FORMATS,
  convertHtmlToCode,
  convertJsToHtml,
} from "../lib/html-to-js";
import "./local-tools.css";
import "./bejson-batch8.css";

export function HtmlToJsTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("encode");
  const [format, setFormat] = useState("js-writeln");
  const [varName, setVarName] = useState("html");
  const [trimLines, setTrimLines] = useState(false);
  const [skipEmpty, setSkipEmpty] = useState(false);
  const [input, setInput] = useState(SAMPLE_HTML_SNIPPET);

  const output = useMemo(() => {
    if (!input) return "";
    if (mode === "encode") {
      return convertHtmlToCode(input, format, { trimLines, skipEmpty, varName });
    }
    return convertJsToHtml(input);
  }, [input, mode, format, trimLines, skipEmpty, varName]);

  function handleSwap() {
    if (output) setInput(output);
    setMode((prev) => (prev === "encode" ? "decode" : "encode"));
  }

  async function handleCopy() {
    if (!output) return;
    try {
      await copyText(output);
      toast(t("已复制输出代码", "Copied output"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button type="button" className={`b8-tab ${mode === "encode" ? "b8-tab--active" : ""}`} onClick={() => setMode("encode")}>
            {t("HTML / 文本 → JS 与多语言代码", "HTML / Text → JS & Multi-Lang")}
          </button>
          <button type="button" className={`b8-tab ${mode === "decode" ? "b8-tab--active" : ""}`} onClick={() => setMode("decode")}>
            {t("JS 字符串 → 还原 HTML", "JS String → Restore HTML")}
          </button>
        </div>

        {mode === "encode" && (
          <div className="b8-grid-2">
            <Field label={t("目标语言与拼接形式", "Target Language & Format")}>
              <Select value={format} onChange={(e) => setFormat(e.target.value)}>
                {TARGET_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>{language === "en" ? f.en : f.zh}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("变量名（适用于模板/数组/Java/PHP/Python/Go）", "Variable Name")}>
              <Input mono value={varName} onChange={(e) => setVarName(e.target.value)} placeholder="html" />
            </Field>
          </div>
        )}

        <div className="b8-checkbox-row">
          {mode === "encode" && (
            <>
              <label className="b8-checkbox">
                <input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} />
                {t("去除每行首尾空白", "Trim each line")}
              </label>
              <label className="b8-checkbox">
                <input type="checkbox" checked={skipEmpty} onChange={(e) => setSkipEmpty(e.target.checked)} />
                {t("忽略空行", "Skip empty lines")}
              </label>
            </>
          )}
          <Button variant="secondary" size="sm" onClick={handleSwap}>
            <ArrowLeftRight size={14} />
            {t("结果回填并反转方向", "Swap Input / Output")}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => { setMode("encode"); setInput(SAMPLE_HTML_SNIPPET); }}>
            {t("加载示例", "Load Sample")}
          </Button>
        </div>

        <div className="b8-grid-2">
          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{mode === "encode" ? t("输入 HTML 或多行文本", "Input HTML or Multiline Text") : t("输入 JS 拼接代码", "Input JS String Code")}</h3>
            </div>
            <Textarea mono className="local-tool__code" value={input} onChange={(e) => setInput(e.target.value)} />
          </div>

          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{mode === "encode" ? t("生成的代码", "Generated Code") : t("还原后的 HTML / 文本", "Restored HTML / Text")}</h3>
              <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!output}>
                <Copy size={14} />
                {t("复制结果", "Copy")}
              </Button>
            </div>
            <Textarea mono className="local-tool__code" readOnly value={output} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
