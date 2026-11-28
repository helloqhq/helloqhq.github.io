import { useMemo, useState } from "react";
import { ArrowRightLeft, Copy, Download, Eraser, FlaskConical } from "lucide-react";
import { Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import { convertWidth } from "../lib/fullwidth.js";
import "./local-tools.css";
import "./chinese-text-tools.css";

const MAX_LENGTH = 100000;
const EXAMPLE = "Hello World 2026! 价格：￥99.5（含税），订单号 ABC-123。";
const SCOPE_OPTIONS = [
  ["letters", "字母 A-Z a-z", "Letters A-Z a-z"],
  ["digits", "数字 0-9", "Digits 0-9"],
  ["punctuation", "标点符号", "Punctuation"],
  ["space", "空格", "Spaces"],
];

export function FullwidthTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [input, setInput] = useState("");
  const [direction, setDirection] = useState("to-full");
  const [scopes, setScopes] = useState(["letters", "digits", "punctuation", "space"]);

  const result = useMemo(() => {
    if (!input) return { output: "", error: false };
    if (input.length > MAX_LENGTH) return { output: "", error: true };
    return { output: convertWidth(input, direction, scopes), error: false };
  }, [input, direction, scopes]);

  function toggleScope(scope) {
    setScopes((previous) =>
      previous.includes(scope)
        ? previous.filter((item) => item !== scope)
        : [...previous, scope],
    );
  }

  function swap() {
    if (!result.output) return;
    setInput(result.output);
    setDirection((previous) => (previous === "to-full" ? "to-half" : "to-full"));
  }

  async function copy() {
    try {
      await copyText(result.output);
      toast(t("已复制结果", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="local-tool__controls">
          <Field label={t("转换方向", "Direction")} htmlFor="fullwidth-direction">
            <Select id="fullwidth-direction" value={direction} onChange={(e) => setDirection(e.target.value)}>
              <option value="to-full">{t("半角 → 全角", "Half-width → Full-width")}</option>
              <option value="to-half">{t("全角 → 半角", "Full-width → Half-width")}</option>
            </Select>
          </Field>
          <fieldset className="local-tool__algorithms cn-tools__scope-field">
            <legend>{t("转换范围（勾选的类别才会被转换）", "Scope (only checked categories convert)")}</legend>
            {SCOPE_OPTIONS.map(([scope, zh, en]) => (
              <label className="cn-tools__checkbox" key={scope}>
                <input
                  type="checkbox"
                  checked={scopes.includes(scope)}
                  onChange={() => toggleScope(scope)}
                />
                {t(zh, en)}
              </label>
            ))}
          </fieldset>
        </div>
        <div className="button-row">
          <Button variant="outline" disabled={!result.output} onClick={swap}>
            <ArrowRightLeft size={16} />
            {t("交换并反向转换", "Swap & convert back")}
          </Button>
          <Button variant="outline" onClick={() => setInput(EXAMPLE)}>
            <FlaskConical size={16} />
            {t("示例", "Example")}
          </Button>
          <Button variant="ghost" onClick={() => setInput("")}>
            <Eraser size={16} />
            {t("清空", "Clear")}
          </Button>
        </div>
        <p
          role="status"
          className={result.error ? "local-tool__error" : result.output ? "local-tool__success" : "local-tool__note"}
        >
          {result.error
            ? t("内容超过 100,000 字符，请分段转换。", "Input exceeds 100,000 characters. Convert in smaller parts.")
            : result.output
              ? t("转换完成，可复制或下载结果。", "Converted. Copy or download the result.")
              : t(
                  "输入或粘贴文本，全角半角实时互转。汉字与 。，、 等标点不受影响。",
                  "Type or paste text. Full-width and half-width forms convert live; Han characters and punctuation like 。，、 are untouched.",
                )}
        </p>
        <div className="local-tool__editors">
          <Field label={t("输入文本", "Input text")} htmlFor="fullwidth-input">
            <Textarea
              id="fullwidth-input"
              className="cn-tools__textarea"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("输入或粘贴文本…", "Type or paste text…")}
            />
          </Field>
          <Field label={t("转换结果（只读）", "Result (read only)")} htmlFor="fullwidth-output">
            <Textarea
              id="fullwidth-output"
              className="cn-tools__textarea"
              value={result.output}
              readOnly
              placeholder={t("转换结果将显示在这里", "Converted text appears here")}
            />
          </Field>
        </div>
        <p className="cn-tools__meta">
          {t(`输入 ${input.length} 字符`, `${input.length} characters`)}
          {result.output ? t(` · 输出 ${result.output.length} 字符`, ` · ${result.output.length} characters out`) : ""}
        </p>
        <div className="button-row">
          <Button variant="outline" disabled={!result.output} onClick={copy}>
            <Copy size={16} />
            {t("复制结果", "Copy result")}
          </Button>
          <Button
            variant="outline"
            disabled={!result.output}
            onClick={() => downloadTextFile("fullwidth-converted.txt", result.output, "text/plain;charset=utf-8")}
          >
            <Download size={16} />
            {t("下载 TXT", "Download TXT")}
          </Button>
        </div>
        <p className="local-tool__note">
          {t(
            "按 Unicode 标准映射转换：半角 ASCII（!-~）与全角形式（！-～）互转，半角空格与全角空格（U+3000）互转。汉字、中文标点（。，、等）不在映射范围内，保持不变。所有文本仅在浏览器本地处理，不上传。",
            "Uses the standard Unicode mapping: ASCII !-~ converts to/from full-width forms ！-～, and space converts to/from U+3000. Chinese characters and CJK punctuation are outside the mapping and stay unchanged. All text is processed locally in your browser.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}