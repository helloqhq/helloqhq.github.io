import { useMemo, useState } from "react";
import { ArrowLeftRight, Copy, Download } from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  SAMPLE_JSON_FOR_PHP,
  SAMPLE_PHP_ARRAY,
  jsonToPhpArray,
  phpArrayToJson,
} from "../lib/json-php-array";
import "./local-tools.css";
import "./bejson-batch8.css";

export function JsonPhpArrayTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [direction, setDirection] = useState("json2php");
  const [input, setInput] = useState(SAMPLE_JSON_FOR_PHP);
  const [syntax, setSyntax] = useState("short");
  const [quoteStyle, setQuoteStyle] = useState("single");
  const [indent, setIndent] = useState("4");
  const [varName, setVarName] = useState("$data");
  const [trailingComma, setTrailingComma] = useState(true);
  const [compact, setCompact] = useState(false);

  const result = useMemo(() => {
    if (!input.trim()) return { ok: true, output: "" };
    try {
      if (direction === "json2php") {
        return {
          ok: true,
          output: jsonToPhpArray(input, {
            syntax,
            quoteStyle,
            indent: indent === "tab" ? "tab" : Number(indent),
            varName,
            trailingComma,
            compact,
          }),
        };
      }
      const spacing = indent === "tab" ? "\t" : Number(indent) || 2;
      return {
        ok: true,
        output: phpArrayToJson(input, compact ? 0 : spacing),
      };
    } catch (err) {
      return {
        ok: false,
        output: "",
        error:
          direction === "json2php"
            ? t(`JSON 解析失败：${err.message}`, `Invalid JSON: ${err.message}`)
            : t(`PHP 数组语法解析失败：${err.message}`, `PHP array parse error: ${err.message}`),
      };
    }
  }, [input, direction, syntax, quoteStyle, indent, varName, trailingComma, compact, language]);

  function handleSwitchDirection(nextDir) {
    if (nextDir === direction) return;
    if (result.ok && result.output.trim()) {
      setInput(result.output);
    } else {
      setInput(nextDir === "json2php" ? SAMPLE_JSON_FOR_PHP : SAMPLE_PHP_ARRAY);
    }
    setDirection(nextDir);
  }

  async function handleCopy() {
    if (!result.output) return;
    try {
      await copyText(result.output);
      toast(t("已复制转换结果", "Copied output"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  function handleDownload() {
    if (!result.output) return;
    const ext = direction === "json2php" ? "php" : "json";
    const content = direction === "json2php" ? `<?php\n\n${result.output}\n` : `${result.output}\n`;
    downloadTextFile(`converted.${ext}`, content);
    toast(t(`已下载 converted.${ext}`, `Downloaded converted.${ext}`), "success");
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button
            type="button"
            className={`b8-tab ${direction === "json2php" ? "b8-tab--active" : ""}`}
            onClick={() => handleSwitchDirection("json2php")}
          >
            {t("JSON → PHP 数组", "JSON → PHP Array")}
          </button>
          <button
            type="button"
            className={`b8-tab ${direction === "php2json" ? "b8-tab--active" : ""}`}
            onClick={() => handleSwitchDirection("php2json")}
          >
            {t("PHP 数组 → JSON", "PHP Array → JSON")}
          </button>
        </div>

        <div className="b8-grid-4">
          {direction === "json2php" && (
            <>
              <Field label={t("数组语法", "Array Syntax")}>
                <Select value={syntax} onChange={(e) => setSyntax(e.target.value)}>
                  <option value="short">{t("短数组 [...] (PHP 5.4+)", "Short [...] (PHP 5.4+)")}</option>
                  <option value="long">{t("传统 array(...)", "Classic array(...)")}</option>
                </Select>
              </Field>
              <Field label={t("字符串引号", "Quote Style")}>
                <Select value={quoteStyle} onChange={(e) => setQuoteStyle(e.target.value)}>
                  <option value="single">{t("单引号 '...'", "Single Quotes '...'")}</option>
                  <option value="double">{t('双引号 "..."', 'Double Quotes "..."')}</option>
                </Select>
              </Field>
              <Field label={t("变量名前缀（可留空）", "Variable Prefix (Optional)")}>
                <Input mono value={varName} onChange={(e) => setVarName(e.target.value)} placeholder="$data" />
              </Field>
            </>
          )}
          <Field label={t("缩进方式", "Indentation")}>
            <Select value={indent} onChange={(e) => setIndent(e.target.value)}>
              <option value="2">{t("2 空格", "2 spaces")}</option>
              <option value="4">{t("4 空格", "4 spaces")}</option>
              <option value="tab">Tab</option>
            </Select>
          </Field>
        </div>

        <div className="b8-checkbox-row">
          {direction === "json2php" && (
            <label className="b8-checkbox">
              <input type="checkbox" checked={trailingComma} onChange={(e) => setTrailingComma(e.target.checked)} />
              {t("保留末尾逗号", "Trailing commas")}
            </label>
          )}
          <label className="b8-checkbox">
            <input type="checkbox" checked={compact} onChange={(e) => setCompact(e.target.checked)} />
            {t("单行压缩输出", "Compact single-line")}
          </label>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleSwitchDirection(direction === "json2php" ? "php2json" : "json2php")}
          >
            <ArrowLeftRight size={14} />
            {t("互换输入输出", "Swap Direction")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setInput(direction === "json2php" ? SAMPLE_JSON_FOR_PHP : SAMPLE_PHP_ARRAY)}
          >
            {t("加载示例", "Load Sample")}
          </Button>
        </div>

        <div className="b8-grid-2">
          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{direction === "json2php" ? t("输入 JSON", "Input JSON") : t("输入 PHP 数组", "Input PHP Array")}</h3>
            </div>
            <Textarea
              mono
              className="local-tool__code"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>

          <div className="b8-panel">
            <div className="b8-panel__head">
              <h3>{direction === "json2php" ? t("输出 PHP 数组", "PHP Array Output") : t("输出 JSON", "JSON Output")}</h3>
              <div className="b8-actions">
                <Button variant="secondary" size="sm" onClick={handleCopy} disabled={!result.output}>
                  <Copy size={14} />
                  {t("复制", "Copy")}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleDownload} disabled={!result.output}>
                  <Download size={14} />
                  {t("下载", "Download")}
                </Button>
              </div>
            </div>
            {!result.ok ? (
              <p className="local-tool__error">{result.error}</p>
            ) : (
              <Textarea mono className="local-tool__code" readOnly value={result.output} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
