import { useState } from "react";
import {
  Braces,
  Copy,
  Download,
  Eraser,
  Play,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Field,
  Input,
  Select,
  StatGrid,
} from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  evaluateXPath,
  formatXPathResult,
  parseXPathDocument,
  XPATH_DOCUMENT_LIMIT,
  XPATH_EXPRESSION_LIMIT,
  XPATH_RESULT_LIMIT,
} from "../lib/xpath-tool";
import { SourceCodeEditor } from "./SourceCodeEditor";
import "./source-code-tool.css";
import "./xpath-tool.css";

const SAMPLES = {
  xml: {
    source: `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book id="bk101">
    <author>Gambardella, Matthew</author>
    <title>XML Developer's Guide</title>
    <price>44.95</price>
  </book>
  <book id="bk102">
    <author>Ralls, Kim</author>
    <title>Midnight Rain</title>
    <price>5.95</price>
  </book>
  <book id="bk103">
    <author>Corets, Eva</author>
    <title>The XML Handbook</title>
    <price>9.99</price>
  </book>
</catalog>`,
    expression: "//book/title/text()",
    presets: [
      "//book/title/text()",
      "//book[@id='bk101']",
      "count(//book)",
      "string(//book[1]/title)",
      "boolean(//book[@id='bk102'])",
    ],
  },
  html: {
    source: `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Sample</title></head>
<body>
  <main id="content">
    <h1>Local XPath test</h1>
    <ul class="items">
      <li data-id="1">First item</li>
      <li data-id="2">Second item</li>
      <li data-id="3">Third item</li>
    </ul>
  </main>
</body>
</html>`,
    expression: "//li/text()",
    presets: [
      "//li/text()",
      "//*[@id='content']",
      "//li/@data-id",
      "count(//li)",
      "string(//h1)",
    ],
  },
};

function errorMessage(error, en) {
  const messages = {
    XPATH_EMPTY_INPUT: en ? "Paste an HTML or XML document first." : "请先粘贴 HTML 或 XML 文档。",
    XPATH_DOCUMENT_TOO_LARGE: en ? "The document exceeds the 200,000 character limit." : "文档超过 200,000 字符上限。",
    XPATH_DTD_UNSUPPORTED: en ? "DTD and entity declarations are not supported." : "不支持 DTD 与实体声明。",
    XPATH_XML_PARSE: en ? "The XML document is not well-formed." : "XML 文档格式不正确，请检查标签闭合与转义。",
    XPATH_DOCUMENT_PARSE: en ? "The document could not be parsed." : "无法解析该文档。",
    XPATH_EMPTY_EXPRESSION: en ? "Enter an XPath expression first." : "请先输入 XPath 表达式。",
    XPATH_EXPRESSION_TOO_LARGE: en ? "An XPath expression exceeds the 4,000 character limit." : "XPath 表达式超过 4,000 字符上限。",
    XPATH_CONTEXT_NOT_FOUND: en ? "The context expression did not match a node." : "上下文表达式没有匹配到节点。",
    XPATH_CONTEXT_INVALID: en ? `Invalid context expression: ${error.message}` : `上下文表达式无效：${error.message}`,
    XPATH_EXPRESSION_INVALID: en ? `Invalid XPath expression: ${error.message}` : `XPath 表达式无效：${error.message}`,
  };
  return messages[error.code] || error.message;
}

export function XPathTool({ language }) {
  const en = language === "en";
  const t = (zh, english) => (en ? english : zh);
  const toast = useToast();
  const [source, setSource] = useState(SAMPLES.xml.source);
  const [mode, setMode] = useState("xml");
  const [expression, setExpression] = useState(SAMPLES.xml.expression);
  const [contextExpression, setContextExpression] = useState("");
  const [result, setResult] = useState(null);
  const [hasRun, setHasRun] = useState(false);
  const [error, setError] = useState("");

  function run(overrides = {}) {
    const nextSource = overrides.source ?? source;
    const nextMode = overrides.mode ?? mode;
    const nextExpression = overrides.expression ?? expression;
    const nextContext = overrides.context ?? contextExpression;
    try {
      const document = parseXPathDocument(nextSource, nextMode);
      const nextResult = evaluateXPath(document, nextExpression, nextContext);
      setError("");
      setResult(nextResult);
      setHasRun(true);
    } catch (caught) {
      setError(errorMessage(caught, en));
      setResult(null);
      setHasRun(true);
    }
  }

  function loadExample(kind = mode) {
    const sample = SAMPLES[kind];
    setSource(sample.source);
    setMode(kind);
    setExpression(sample.expression);
    setContextExpression("");
    run({
      source: sample.source,
      mode: kind,
      expression: sample.expression,
      context: "",
    });
  }

  function clearAll() {
    setSource("");
    setExpression("");
    setContextExpression("");
    setResult(null);
    setError("");
    setHasRun(false);
  }

  function applyExpression(value) {
    setExpression(value);
    run({ expression: value });
  }

  async function copyResult() {
    if (!result) return;
    try {
      await copyText(formatXPathResult(result));
      toast(t("测试结果已复制", "Result copied"), "success");
    } catch {
      toast(t("复制失败，请手动选择结果。", "Copy failed. Select the result manually."), "error");
    }
  }

  function downloadResult() {
    if (!result) return;
    downloadTextFile("xpath-results.txt", formatXPathResult(result));
    toast(t("测试结果已下载", "Result downloaded"), "success");
  }

  const status = error
    ? error
    : !hasRun
      ? t("粘贴文档并输入表达式，然后点击测试。", "Paste a document, enter an expression, then test it.")
      : result?.kind === "scalar"
        ? t(`标量结果：${result.valueType}`, `Scalar result: ${result.valueType}`)
        : result?.nodes.length
          ? t(
              `匹配到 ${result.nodes.length}${result.truncated ? "+" : ""} 个节点。`,
              `Matched ${result.nodes.length}${result.truncated ? "+" : ""} nodes.`,
            )
          : t("表达式有效，但没有匹配到节点。", "The expression is valid but matched no nodes.");

  return (
    <Card>
      <CardContent className="xpath-tool">
        <div className="xpath-tool__intro">
          <div>
            <h2>{t("XPath 测试工作区", "XPath test workspace")}</h2>
            <p>
              {t(
                "使用浏览器原生 XPath 1.0 引擎，支持节点、属性、文本与 count()、string()、boolean() 等标量结果。",
                "Uses the browser's native XPath 1.0 engine for nodes, attributes, text and scalar results such as count(), string() and boolean().",
              )}
            </p>
          </div>
          <Badge tone="success">{t("本地解析", "Local parsing")}</Badge>
        </div>

        <div className="xpath-tool__layout">
          <section className="xpath-tool__source" aria-labelledby="xpath-source-title">
            <div className="xpath-tool__section-header">
              <div>
                <h3 id="xpath-source-title">{t("HTML / XML 文档", "HTML / XML document")}</h3>
                <span>{t(`${source.length.toLocaleString()} / ${XPATH_DOCUMENT_LIMIT.toLocaleString()} 字符`, `${source.length.toLocaleString()} / ${XPATH_DOCUMENT_LIMIT.toLocaleString()} characters`)}</span>
              </div>
              <div className="button-row">
                <Button variant="outline" size="sm" onClick={() => loadExample("xml")}>
                  {t("XML 示例", "XML example")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => loadExample("html")}>
                  {t("HTML 示例", "HTML example")}
                </Button>
              </div>
            </div>
            <div className="field xpath-tool__document-field">
              <span className="field__meta">
                <span className="field__label" id="xpath-document-label">{t("输入文档", "Document input")}</span>
                <span className="field__hint" id="xpath-document-hint">{t("脚本不会执行，结果以文本展示", "Scripts are not executed; results are shown as text")}</span>
              </span>
              <SourceCodeEditor
                id="xpath-document"
                labelId="xpath-document-label"
                hintId="xpath-document-hint"
                kind={mode}
                indent="2"
                value={source}
                onChange={setSource}
                placeholder={t("粘贴 HTML 或 XML 文档…", "Paste an HTML or XML document…")}
              />
            </div>
            <p className="xpath-tool__note">
              {t(
                "文档只用于本地 XPath 求值，不执行脚本，也不会上传。XML 模式拒绝 DTD 与实体声明。",
                "The document is evaluated locally, never uploaded and its scripts are not executed. XML mode rejects DTD and entity declarations.",
              )}
            </p>
          </section>

          <section className="xpath-tool__query" aria-labelledby="xpath-query-title">
            <div className="xpath-tool__section-header">
              <div>
                <h3 id="xpath-query-title">{t("表达式与上下文", "Expression and context")}</h3>
                <span>{t("XPath 1.0", "XPath 1.0")}</span>
              </div>
            </div>
            <form
              className="xpath-tool__form"
              onSubmit={(event) => {
                event.preventDefault();
                run();
              }}
            >
              <Field label={t("文档类型", "Document type")} htmlFor="xpath-mode">
                <Select id="xpath-mode" value={mode} onChange={(event) => setMode(event.target.value)}>
                  <option value="xml">XML</option>
                  <option value="html">HTML</option>
                </Select>
              </Field>
              <Field
                label={t("XPath 表达式", "XPath expression")}
                hint={t(`最多 ${XPATH_EXPRESSION_LIMIT.toLocaleString()} 字符`, `Up to ${XPATH_EXPRESSION_LIMIT.toLocaleString()} characters`)}
                htmlFor="xpath-expression"
              >
                <Input
                  id="xpath-expression"
                  mono
                  value={expression}
                  maxLength={XPATH_EXPRESSION_LIMIT}
                  onChange={(event) => setExpression(event.target.value)}
                  placeholder="//book/title/text()"
                  spellCheck={false}
                />
              </Field>
              <div className="button-row xpath-tool__presets" aria-label={t("常用表达式", "Common expressions")}>
                {(mode === "html" ? SAMPLES.html.presets : SAMPLES.xml.presets).map((preset) => (
                  <Button type="button" key={preset} variant="outline" size="sm" onClick={() => applyExpression(preset)}>
                    {preset}
                  </Button>
                ))}
              </div>
              <Field
                label={t("上下文节点（可选）", "Context node (optional)")}
                hint={t("先用另一个 XPath 选择一个节点", "Select one node with another XPath first")}
                htmlFor="xpath-context"
              >
                <Input
                  id="xpath-context"
                  mono
                  value={contextExpression}
                  maxLength={XPATH_EXPRESSION_LIMIT}
                  onChange={(event) => setContextExpression(event.target.value)}
                  placeholder={mode === "html" ? "//main" : "//catalog"}
                  spellCheck={false}
                />
              </Field>
              <div className="button-row">
                <Button type="submit">
                  <Play size={16} />
                  {t("测试匹配", "Test XPath")}
                </Button>
                <Button type="button" variant="outline" disabled={!result} onClick={copyResult}>
                  <Copy size={16} />
                  {t("复制结果", "Copy result")}
                </Button>
                <Button type="button" variant="outline" disabled={!result} onClick={downloadResult}>
                  <Download size={16} />
                  {t("下载", "Download")}
                </Button>
                <Button type="button" variant="ghost" onClick={clearAll}>
                  <Eraser size={16} />
                  {t("清空", "Clear")}
                </Button>
              </div>
            </form>
            <p role="status" aria-live="polite" className={`xpath-tool__status ${error ? "xpath-tool__status--error" : ""}`}>
              {status}
            </p>

            <div className="xpath-tool__results" aria-live="polite">
              <div className="xpath-tool__results-header">
                <h3>{t("测试结果", "Result")}</h3>
                {result?.kind === "nodes" ? (
                  <span>{t(`显示 ${result.nodes.length} / ${XPATH_RESULT_LIMIT}`, `Showing ${result.nodes.length} / ${XPATH_RESULT_LIMIT}`)}</span>
                ) : null}
              </div>
              {!hasRun ? (
                <EmptyState
                  title={t("等待测试", "Ready to test")}
                  description={t("测试后，节点与标量结果会显示在这里。", "Node and scalar results will appear here after a test.")}
                />
              ) : error ? (
                <div className="xpath-tool__error" role="alert">
                  <Braces size={18} />
                  <p>{error}</p>
                </div>
              ) : result?.kind === "scalar" ? (
                <div className="xpath-tool__scalar">
                  <Badge>{result.valueType}</Badge>
                  <pre>{String(result.value)}</pre>
                </div>
              ) : result?.nodes.length ? (
                <>
                  {result.truncated ? (
                    <p className="xpath-tool__limit-note">
                      {t(`结果较多，仅展示前 ${XPATH_RESULT_LIMIT} 条。`, `Showing only the first ${XPATH_RESULT_LIMIT} matches.`)}
                    </p>
                  ) : null}
                  <ol className="xpath-tool__result-list">
                    {result.nodes.map((node, index) => (
                      <li key={`${index}-${node.name}`}>
                        <div className="xpath-tool__result-meta">
                          <span>{index + 1}</span>
                          <code>{node.name}</code>
                          <Badge>{node.kind}</Badge>
                        </div>
                        <pre>{node.value}</pre>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <EmptyState
                  title={t("没有匹配结果", "No matches")}
                  description={t("表达式已成功执行，可以调整路径、上下文或文档类型。", "The expression ran successfully. Adjust the path, context or document type.")}
                />
              )}
            </div>
          </section>
        </div>

        <StatGrid
          compact
          items={[
            { label: t("XPath 版本", "XPath version"), value: "1.0" },
            { label: t("结果上限", "Result limit"), value: `${XPATH_RESULT_LIMIT}` },
            { label: t("数据处理", "Data handling"), value: t("仅浏览器本地", "Browser only") },
          ]}
        />
      </CardContent>
    </Card>
  );
}
