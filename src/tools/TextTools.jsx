import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  asciiToText,
  convertCase,
  copyText,
  diffTexts,
  downloadTextFile,
  parseMarkdown,
  processTextLines,
  shuffleText,
  sortTextLines,
  textStats,
  textToAscii,
  visualizeInvisibleChars,
} from "../lib/tool-utils";

const SAMPLE_MARKDOWN = `# 在线工具箱

## 说明

- 浏览器内运行
- 支持 JSON、文本、图片与颜色工具

> 适合开发与内容处理的日常场景。`;

export function TextTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [input, setInput] = useState("online toolbox");
  const [secondInput, setSecondInput] = useState("online tools");
  const [output, setOutput] = useState("");
  const [regexPattern, setRegexPattern] = useState("\\btool\\w*");
  const [regexFlags, setRegexFlags] = useState("gi");
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);

  const stats = useMemo(() => textStats(input), [input]);
  const diff = useMemo(() => diffTexts(input, secondInput), [input, secondInput]);
  const previewHtml = useMemo(() => parseMarkdown(markdown), [markdown]);

  function handleCopy(value = output) {
    copyText(value)
      .then(() => toast(t("已复制", "Copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function clearPrimaryFields() {
    setInput("");
    setSecondInput("");
    setOutput("");
  }

  function process(kind) {
    try {
      if (tool.id === "text-reverse") {
        setOutput(Array.from(input).reverse().join(""));
      }
      if (tool.id === "text-shuffle") {
        setOutput(shuffleText(input));
      }
      if (tool.id === "text-lines") {
        setOutput(processTextLines(input, kind));
      }
      if (tool.id === "text-sort") {
        setOutput(sortTextLines(input, kind === "desc"));
      }
      if (tool.id === "case-convert") {
        setOutput(convertCase(input, kind));
      }
      if (tool.id === "invisible-chars") {
        setOutput(visualizeInvisibleChars(input));
      }
      if (tool.id === "ascii-converter") {
        setOutput(kind === "encode" ? textToAscii(input) : asciiToText(input));
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function runRegex() {
    try {
      const regexp = new RegExp(regexPattern, regexFlags);
      const matches = Array.from(input.matchAll(regexp));
      setOutput(
        matches.length
          ? matches
              .map((match, index) => `${index + 1}. ${match[0]} @ ${match.index}`)
              .join("\n")
          : t("没有匹配结果", "No matches found"),
      );
      toast(t("匹配完成", "Regex evaluated"), "success");
    } catch (error) {
      toast(error.message || t("正则表达式无效", "Invalid regular expression"), "error");
    }
  }

  function exportMarkdown(kind) {
    if (kind === "word") {
      const html = `<html><body>${previewHtml}</body></html>`;
      downloadTextFile("markdown.doc", html, "application/msword");
      toast(t("已导出 Word 文件", "Word file exported"), "success");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) {
      toast(t("无法打开打印窗口", "Unable to open print window"), "error");
      return;
    }
    win.document.write(
      `<!doctype html><html><head><title>Markdown PDF</title><style>body{font-family:Arial,sans-serif;line-height:1.7;padding:32px;max-width:860px;margin:0 auto;}pre{background:#0f172a;color:#fff;padding:16px;border-radius:12px;overflow:auto;}code{background:#e2e8f0;padding:2px 6px;border-radius:6px;}blockquote{padding-left:16px;border-left:4px solid #94a3b8;color:#475569;}a{color:#2563eb;}</style></head><body>${previewHtml}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
    toast(t("已打开打印窗口，可另存为 PDF", "Print window opened for PDF export"), "success");
  }

  if (tool.id === "text-diff") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "按行比较两段文本，快速定位差异位置。",
              "Compare two pieces of text line by line and spot differences quickly.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo">
          <div className="two-column">
            <Field label={t("文本 A", "Text A")}>
              <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
            </Field>
            <Field label={t("文本 B", "Text B")}>
              <Textarea mono size="lg" value={secondInput} onChange={(event) => setSecondInput(event.target.value)} />
            </Field>
          </div>
          <div className="button-row">
            <Button variant="outline" onClick={clearPrimaryFields}>
              {t("清空输入", "Clear inputs")}
            </Button>
          </div>
          <StatGrid
            items={[
              { label: t("变更行数", "Changed lines"), value: diff.changes },
              { label: t("总行数", "Total lines"), value: diff.rows.length },
            ]}
          />
          <div className="result-block">
            <table className="table-like">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t("文本 A", "Text A")}</th>
                  <th>{t("文本 B", "Text B")}</th>
                </tr>
              </thead>
              <tbody>
                {diff.rows.map((row) => (
                  <tr key={row.index} style={row.changed ? { background: "rgba(37,99,235,0.08)" } : undefined}>
                    <td>{row.index}</td>
                    <td>{row.left}</td>
                    <td>{row.right}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (tool.id === "regex") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "测试正则表达式、标记和匹配位置。",
              "Test regular expressions, flags and match positions.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo">
          <div className="two-column">
            <Field label={t("表达式", "Pattern")}>
              <Input mono value={regexPattern} onChange={(event) => setRegexPattern(event.target.value)} />
            </Field>
            <Field label={t("标记", "Flags")}>
              <Input mono value={regexFlags} onChange={(event) => setRegexFlags(event.target.value)} />
            </Field>
          </div>
          <Field label={t("测试文本", "Test text")}>
            <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
          </Field>
          <div className="button-row">
            <Button onClick={runRegex}>{t("运行匹配", "Run regex")}</Button>
            <Button variant="outline" onClick={clearPrimaryFields}>
              {t("清空", "Clear")}
            </Button>
            {output ? (
              <Button variant="outline" onClick={() => handleCopy()}>
                {t("复制结果", "Copy result")}
              </Button>
            ) : null}
          </div>
          <div className="subtle-note">
            {t(
              "支持原生 JavaScript 正则语法，结果会显示匹配内容和出现位置。",
              "Uses native JavaScript regular expressions and returns both match text and positions.",
            )}
          </div>
          <Field label={t("匹配结果", "Matches")}>
            <Textarea mono size="lg" value={output} readOnly />
          </Field>
        </CardContent>
      </Card>
    );
  }

  if (tool.id === "word-count") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "统计字符、单词、行数与段落信息。",
              "Count characters, words, lines and paragraphs.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo">
          <Field label={t("输入文本", "Input text")}>
            <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
          </Field>
          <StatGrid
            items={[
              { label: t("字符数", "Characters"), value: stats.chars },
              { label: t("无空格字符", "Chars without spaces"), value: stats.charsNoSpaces },
              { label: t("单词数", "Words"), value: stats.words },
              { label: t("行数", "Lines"), value: stats.lines },
              { label: t("段落数", "Paragraphs"), value: stats.paragraphs },
            ]}
          />
        </CardContent>
      </Card>
    );
  }

  if (tool.id === "markdown" || tool.id === "markdown-to-pdf" || tool.id === "markdown-to-word") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "输入 Markdown 后即可预览结构，并可导出到打印或 Word 文件。",
              "Preview Markdown structure instantly and export to print or a Word file when needed.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo">
          <div className="two-column">
            <Field label="Markdown">
              <Textarea mono size="lg" value={markdown} onChange={(event) => setMarkdown(event.target.value)} />
            </Field>
            <div>
              <span className="field__label">{t("预览", "Preview")}</span>
              <div className="result-block markdown-preview" dangerouslySetInnerHTML={{ __html: previewHtml }} />
            </div>
          </div>
          <div className="button-row">
            {tool.id === "markdown-to-pdf" ? (
              <Button onClick={() => exportMarkdown("pdf")}>{t("生成 PDF", "Export PDF")}</Button>
            ) : null}
            {tool.id === "markdown-to-word" ? (
              <Button onClick={() => exportMarkdown("word")}>{t("导出 Word", "Export Word")}</Button>
            ) : null}
            <Button variant="outline" onClick={() => handleCopy(markdown)}>
              {t("复制 Markdown", "Copy Markdown")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (tool.id === "word-to-pdf") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "浏览器无法直接把 Word 文档精准转成 PDF，本页给出最稳妥的操作方案。",
              "Browsers cannot reliably convert Word files to PDF directly, so this page explains the safest workflow.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo">
          <EmptyState
            title={t("推荐使用系统或 Office 导出", "Use the system or Office export flow")}
            description={t(
              "在 Word 中打开文件后，使用“打印为 PDF”或“另存为 PDF”能保留排版并降低兼容性问题。",
              "Open the document in Word and use Print to PDF or Save as PDF for the best fidelity.",
            )}
          />
          <div className="tool-seo">
            <h3>{t("推荐步骤", "Recommended steps")}</h3>
            <ol>
              <li>{t("在 Word 或兼容办公软件中打开文档。", "Open the document in Word or a compatible office suite.")}</li>
              <li>{t("选择打印或另存为 PDF。", "Choose Print to PDF or Save as PDF.")}</li>
              <li>{t("确认页面尺寸、页边距和字体后导出。", "Check page size, margins and fonts before exporting.")}</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    );
  }

  const actionMap = {
    "text-reverse": [[t("逆序", "Reverse"), "reverse"]],
    "text-shuffle": [[t("随机打乱", "Shuffle"), "shuffle"]],
    "text-lines": [
      [t("去空行", "Remove empty lines"), "trim-empty"],
      [t("去重", "Remove duplicates"), "dedupe"],
      [t("行号", "Add line numbers"), "number"],
      [t("去首尾空格", "Trim each line"), "trim"],
    ],
    "text-sort": [
      [t("升序", "Ascending"), "asc"],
      [t("降序", "Descending"), "desc"],
    ],
    "case-convert": [
      ["UPPER", "upper"],
      ["lower", "lower"],
      ["camelCase", "camel"],
      ["PascalCase", "pascal"],
      ["snake_case", "snake"],
      ["kebab-case", "kebab"],
      [t("标题格式", "Title Case"), "title"],
    ],
    "invisible-chars": [[t("显示不可见字符", "Visualize characters"), "show"]],
    "ascii-converter": [
      ["ASCII", "encode"],
      [t("转文本", "To text"), "decode"],
    ],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "用于处理文本顺序、列表结构、大小写、不可见字符和编码可读性。",
            "Handle text order, list structure, casing, invisible characters and ASCII readability.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        <Field label={t("输入文本", "Input text")}>
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>
        <div className="button-row">
          {(actionMap[tool.id] || []).map(([label, kind]) => (
            <Button
              key={kind}
              variant={kind === "desc" || kind === "decode" ? "outline" : "primary"}
              onClick={() => {
                if (kind === "reverse") {
                  setOutput(Array.from(input).reverse().join(""));
                  toast(t("处理成功", "Completed"), "success");
                  return;
                }
                if (kind === "shuffle") {
                  setOutput(shuffleText(input));
                  toast(t("处理成功", "Completed"), "success");
                  return;
                }
                process(kind);
              }}
            >
              {label}
            </Button>
          ))}
          <Button variant="outline" onClick={clearPrimaryFields}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button variant="secondary" onClick={() => handleCopy()}>
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
        </div>
        {tool.id === "invisible-chars" ? (
          <Badge tone="warning">{t("空格会显示为 · ，换行会显示为 ↵", "Spaces become · and new lines become ↵")}</Badge>
        ) : null}
        <Field label={t("输出结果", "Output")}>
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}
