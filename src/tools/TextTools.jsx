import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Copy,
  Eye,
  EyeOff,
  GitCompare,
  Trash2,
} from "lucide-react";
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

const TEXT_DIFF_LEFT_SAMPLE = `README.md
src/App.jsx
src/styles.css
package.json
vite.config.js`;

const TEXT_DIFF_RIGHT_SAMPLE = `package.json
README.md
src/App.jsx
src/styles-new.css
src/utils.js
vite.config.js`;

const EMPTY_TEXT_DIFF_RESULT = () => ({
  rows: [],
  counts: {
    added: 0,
    deleted: 0,
    modified: 0,
    same: 0,
    total: 0,
  },
  changes: 0,
});

function buildTextDiffResult(leftInput, rightInput, mode) {
  return diffTexts(leftInput, rightInput, {
    sortLines: mode === "sort",
  });
}

function TextDiffWorkspace({ language, title }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [leftInput, setLeftInput] = useState(TEXT_DIFF_LEFT_SAMPLE);
  const [rightInput, setRightInput] = useState(TEXT_DIFF_RIGHT_SAMPLE);
  const [mode, setMode] = useState("direct");
  const [showAll, setShowAll] = useState(false);
  const [hasCompared, setHasCompared] = useState(true);
  const [diffResult, setDiffResult] = useState(() =>
    buildTextDiffResult(TEXT_DIFF_LEFT_SAMPLE, TEXT_DIFF_RIGHT_SAMPLE, "direct"),
  );

  const visibleRows = useMemo(
    () => (showAll ? diffResult.rows : diffResult.rows.filter((row) => row.status !== "same")),
    [diffResult.rows, showAll],
  );
  const leftStats = useMemo(() => textStats(leftInput), [leftInput]);
  const rightStats = useMemo(() => textStats(rightInput), [rightInput]);

  const modeMeta = {
    direct: {
      label: t("直接对比", "Direct Compare"),
      note: t(
        "按当前行顺序对比，适合排查插入、删除和修改发生的位置。",
        "Compare using the current line order to inspect where changes happened.",
      ),
      icon: GitCompare,
    },
    sort: {
      label: t("排序后对比", "Sort & Compare"),
      note: t(
        "对比前先按行内容排序，忽略顺序变化，适合清单和配置项。",
        "Sort lines before comparing to ignore ordering changes in lists and config blocks.",
      ),
      icon: ArrowUpDown,
    },
  };

  const statusMeta = {
    added: { label: t("新增", "Added"), symbol: "+" },
    deleted: { label: t("删除", "Deleted"), symbol: "-" },
    modified: { label: t("修改", "Modified"), symbol: "~" },
    same: { label: t("相同", "Same"), symbol: "=" },
  };

  function resetDiffState() {
    setDiffResult(EMPTY_TEXT_DIFF_RESULT());
    setHasCompared(false);
    setShowAll(false);
  }

  function handleCompare(nextLeft = leftInput, nextRight = rightInput, nextMode = mode) {
    const result = buildTextDiffResult(nextLeft, nextRight, nextMode);
    setDiffResult(result);
    setHasCompared(true);
    toast(t("文本对比完成", "Text comparison completed"), "success");
  }

  function handleInputChange(side, value) {
    if (side === "left") {
      setLeftInput(value);
    } else {
      setRightInput(value);
    }
    resetDiffState();
  }

  function handleSwap() {
    const nextLeft = rightInput;
    const nextRight = leftInput;

    setLeftInput(nextLeft);
    setRightInput(nextRight);
    setShowAll(false);

    if (hasCompared) {
      setDiffResult(buildTextDiffResult(nextLeft, nextRight, mode));
    } else {
      setDiffResult(EMPTY_TEXT_DIFF_RESULT());
    }

    toast(t("已交换左右文本", "Swapped left and right text"), "success");
  }

  function handleExample() {
    setLeftInput(TEXT_DIFF_LEFT_SAMPLE);
    setRightInput(TEXT_DIFF_RIGHT_SAMPLE);
    setShowAll(false);
    setHasCompared(true);
    setDiffResult(buildTextDiffResult(TEXT_DIFF_LEFT_SAMPLE, TEXT_DIFF_RIGHT_SAMPLE, mode));
    toast(t("已填充示例文本", "Example text loaded"), "success");
  }

  function handleClear() {
    setLeftInput("");
    setRightInput("");
    resetDiffState();
  }

  function formatLineNumber(value) {
    return value ?? "-";
  }

  function formatCellValue(value) {
    if (value === null || value === undefined) {
      return "-";
    }
    if (value === "") {
      return t("(空行)", "(blank line)");
    }
    return value;
  }

  function handleCopyDiff() {
    if (!visibleRows.length) {
      return;
    }

    const header = [
      t("状态", "Status"),
      t("A 行", "A Line"),
      t("B 行", "B Line"),
      t("文本 A", "Text A"),
      t("文本 B", "Text B"),
    ].join("\t");
    const content = visibleRows
      .map((row) =>
        [
          statusMeta[row.status].label,
          formatLineNumber(row.leftLine),
          formatLineNumber(row.rightLine),
          formatCellValue(row.left),
          formatCellValue(row.right),
        ].join("\t"),
      )
      .join("\n");

    copyText(`${header}\n${content}`)
      .then(() => toast(t("Diff 已复制", "Diff copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  const ActiveModeIcon = modeMeta[mode].icon;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {t(
            "按行比较两段文本，支持直接对比和排序后对比，适合检查清单、配置项和日志片段。",
            "Compare two texts line by line with direct and sorted modes for lists, config blocks, and log snippets.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo json-diff text-diff">
        <section className="json-diff__mode-bar">
          <span className="json-diff__mode-label">{t("对比模式：", "Compare Mode:")}</span>
          <div className="json-diff__mode-switch">
            {Object.entries(modeMeta).map(([key, meta]) => {
              const ModeIcon = meta.icon;
              return (
                <Button
                  key={key}
                  variant={mode === key ? "outline" : "ghost"}
                  size="sm"
                  className={`json-diff__mode-button ${
                    mode === key ? "json-diff__mode-button--active" : ""
                  }`.trim()}
                  onClick={() => {
                    setMode(key);
                    resetDiffState();
                  }}
                >
                  <ModeIcon size={14} />
                  {meta.label}
                </Button>
              );
            })}
          </div>
          <p className="json-diff__mode-note">{modeMeta[mode].note}</p>
        </section>

        <div className="json-diff__editors">
          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">{t("文本 A", "Text A")}</span>
              <span className="helper-text">{t(`${leftStats.lines} 行`, `${leftStats.lines} lines`)}</span>
            </div>
            <Textarea
              mono
              className="json-diff__textarea text-diff__textarea"
              value={leftInput}
              onChange={(event) => handleInputChange("left", event.target.value)}
              placeholder={t("请输入文本 A...", "Please enter text A...")}
            />
          </section>

          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">{t("文本 B", "Text B")}</span>
              <span className="helper-text">{t(`${rightStats.lines} 行`, `${rightStats.lines} lines`)}</span>
            </div>
            <Textarea
              mono
              className="json-diff__textarea text-diff__textarea"
              value={rightInput}
              onChange={(event) => handleInputChange("right", event.target.value)}
              placeholder={t("请输入文本 B...", "Please enter text B...")}
            />
          </section>
        </div>

        <div className="json-diff__toolbar">
          <Button className="json-diff__compare-button" onClick={() => handleCompare()}>
            <ActiveModeIcon size={16} />
            {modeMeta[mode].label}
          </Button>
          <div className="json-diff__toolbar-secondary">
            <Button variant="outline" onClick={handleSwap}>
              <ArrowLeftRight size={16} />
              {t("交换", "Swap")}
            </Button>
            <Button variant="outline" onClick={handleExample}>
              {t("示例", "Example")}
            </Button>
            <Button variant="outline" onClick={handleClear}>
              <Trash2 size={16} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <div className="json-diff__summary">
          <div className="json-diff__summary-badges">
            {[
              ["added", diffResult.counts.added],
              ["deleted", diffResult.counts.deleted],
              ["modified", diffResult.counts.modified],
              ["same", diffResult.counts.same],
              ["total", diffResult.counts.total],
            ].map(([status, value]) => (
              <span
                key={status}
                className={`json-diff__badge json-diff__badge--${status}`}
              >{`${t(
                status === "added"
                  ? "新增"
                  : status === "deleted"
                    ? "删除"
                    : status === "modified"
                      ? "修改"
                      : status === "same"
                        ? "相同"
                        : "总计",
                status === "added"
                  ? "Added"
                  : status === "deleted"
                    ? "Deleted"
                    : status === "modified"
                      ? "Modified"
                      : status === "same"
                        ? "Same"
                        : "Total",
              )}: ${value}`}</span>
            ))}
          </div>

          <div className="json-diff__summary-actions">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAll((current) => !current)}
              disabled={!diffResult.counts.total}
            >
              {showAll ? <EyeOff size={16} /> : <Eye size={16} />}
              {showAll ? t("隐藏相同行", "Hide Same") : t("显示全部", "Show All")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyDiff}
              disabled={!visibleRows.length}
            >
              <Copy size={16} />
              {t("复制 Diff", "Copy Diff")}
            </Button>
          </div>
        </div>

        <div className="json-diff__table-shell text-diff__table-shell">
          {hasCompared ? (
            visibleRows.length ? (
              <div className="json-diff__table-scroll">
                <table className="json-diff__table text-diff__table">
                  <thead>
                    <tr>
                      <th>{t("状态", "Status")}</th>
                      <th>{t("A 行", "A Line")}</th>
                      <th>{t("B 行", "B Line")}</th>
                      <th>{t("文本 A", "Text A")}</th>
                      <th>{t("文本 B", "Text B")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const leftValue = formatCellValue(row.left);
                      const rightValue = formatCellValue(row.right);

                      return (
                        <tr key={row.id} className={`json-diff__row json-diff__row--${row.status}`}>
                          <td>
                            <span
                              className={`json-diff__status-pill json-diff__status-pill--${row.status}`}
                            >
                              {statusMeta[row.status].symbol}
                            </span>
                          </td>
                          <td className="text-diff__line-cell">{formatLineNumber(row.leftLine)}</td>
                          <td className="text-diff__line-cell">{formatLineNumber(row.rightLine)}</td>
                          <td
                            className={`text-diff__value-cell text-diff__value-cell--left ${
                              row.left === null ? "text-diff__value-cell--missing" : ""
                            }`.trim()}
                            title={leftValue}
                          >
                            {leftValue}
                          </td>
                          <td
                            className={`text-diff__value-cell text-diff__value-cell--right ${
                              row.right === null ? "text-diff__value-cell--missing" : ""
                            }`.trim()}
                            title={rightValue}
                          >
                            {rightValue}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="json-diff__empty">
                {showAll
                  ? t("当前没有可显示的对比结果。", "There are no comparison rows to display.")
                  : t(
                      "未发现差异，点击“显示全部”查看相同行。",
                      "No differences found. Turn on Show All to inspect matching rows.",
                    )}
              </div>
            )
          ) : (
            <div className="json-diff__empty">
              {t(
                "填写左右文本后点击上方按钮开始对比。",
                "Enter text on both sides and run the comparison.",
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function TextTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [input, setInput] = useState("online toolbox");
  const [output, setOutput] = useState("");
  const [regexPattern, setRegexPattern] = useState("\\btool\\w*");
  const [regexFlags, setRegexFlags] = useState("gi");
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);

  const stats = useMemo(() => textStats(input), [input]);
  const previewHtml = useMemo(() => parseMarkdown(markdown), [markdown]);

  function handleCopy(value = output) {
    copyText(value)
      .then(() => toast(t("已复制", "Copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function clearPrimaryFields() {
    setInput("");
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
    return <TextDiffWorkspace language={language} title={tool.name[language]} />;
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
      <Card className="card--markdown-tool">
        <CardHeader>
          <CardTitle>{tool.name[language]}</CardTitle>
          <CardDescription>
            {t(
              "输入 Markdown 后即可预览结构，并可导出到打印或 Word 文件。",
              "Preview Markdown structure instantly and export to print or a Word file when needed.",
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="tool-seo markdown-tool">
          <div className="two-column markdown-tool__grid">
            <Field label="Markdown" className="markdown-tool__panel">
              <Textarea
                className="markdown-tool__textarea"
                mono
                size="lg"
                value={markdown}
                onChange={(event) => setMarkdown(event.target.value)}
              />
            </Field>
            <div className="field markdown-tool__panel">
              <span className="field__label">{t("预览", "Preview")}</span>
              <div
                className="result-block markdown-preview markdown-tool__preview"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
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
