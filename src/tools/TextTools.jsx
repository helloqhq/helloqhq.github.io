import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Bold,
  Copy,
  Eye,
  EyeOff,
  GitCompare,
  Heading1,
  Heading2,
  Heading3,
  Image,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  SquareCheck,
  SquareCode,
  Strikethrough,
  Table,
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
  analyzeInvisibleChars,
  asciiToText,
  cleanInvisibleChars,
  convertCase,
  copyText,
  deduplicateTextLines,
  diffTexts,
  downloadTextFile,
  INVISIBLE_CHAR_GROUPS,
  normalizeInvisibleWhitespace,
  parseMarkdown,
  processTextLines,
  shuffleText,
  sortTextLines,
  textStats,
  textToAscii,
} from "../lib/tool-utils";

const MARKDOWN_SAMPLES = {
  zh: `# Markdown Editor

## 功能亮点

一个简洁的 Markdown 预览工具，支持：

- **粗体** 和 *斜体* 文本
- 无序列表与有序列表
- 代码块
- 引用

### Code Example

\`\`\`js
function hello() {
  console.log("Hello World!");
}
\`\`\`

> 这是一段引用

---

[链接示例](https://utool.top/)`,
  en: `# Markdown Editor

## Features

A simple Markdown preview tool that supports:

- **Bold** and *italic* text
- Lists and numbered lists
- Code blocks
- Blockquotes

### Code Example

\`\`\`js
function hello() {
  console.log("Hello World!");
}
\`\`\`

> This is a blockquote

---

[Link example](https://utool.top/)`,
};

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

const TEXT_DEDUP_SAMPLE = `alice@example.com
bob@example.com
ALICE@example.com
alice@example.com
bob@example.com 
charlie@example.com

charlie@example.com`;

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

function createTextDedupDefaultOptions() {
  return {
    ignoreCase: false,
    removeEmpty: false,
    trimLines: false,
  };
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

function TextDedupWorkspace({ language, title }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [input, setInput] = useState(TEXT_DEDUP_SAMPLE);
  const [options, setOptions] = useState(() => createTextDedupDefaultOptions());

  const result = useMemo(() => deduplicateTextLines(input, options), [input, options]);
  const hasCustomOptions = useMemo(() => Object.values(options).some(Boolean), [options]);

  const optionMeta = [
    {
      id: "trimLines",
      label: t("比较前裁切空格", "Trim before compare"),
      note: t(
        "把行首和行尾空格去掉后再比较，同时输出裁切后的结果。",
        "Trim leading and trailing spaces before comparing and keep the trimmed output.",
      ),
    },
    {
      id: "ignoreCase",
      label: t("忽略大小写", "Case-insensitive"),
      note: t(
        "把 Apple 和 apple 视为同一条内容，保留第一次出现的版本。",
        "Treat Apple and apple as the same line and keep the first occurrence.",
      ),
    },
    {
      id: "removeEmpty",
      label: t("移除空行", "Remove empty lines"),
      note: t(
        "清除空白行，不再在输出结果里保留单独的空行。",
        "Drop empty lines instead of keeping a single blank line in the output.",
      ),
    },
  ];

  function formatPreviewLine(value) {
    return value || t("(空行)", "(blank line)");
  }

  function handleCopy(value, successMessage) {
    copyText(value)
      .then(() => toast(successMessage, "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function toggleOption(key) {
    setOptions((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function handleExample() {
    setInput(TEXT_DEDUP_SAMPLE);
    setOptions(createTextDedupDefaultOptions());
    toast(t("已填充示例文本", "Example text loaded"), "success");
  }

  function handleClear() {
    setInput("");
    setOptions(createTextDedupDefaultOptions());
    toast(t("已清空文本与规则", "Text and rules cleared"), "success");
  }

  function handleResetOptions() {
    setOptions(createTextDedupDefaultOptions());
    toast(t("已恢复默认规则", "Rules reset"), "success");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {t(
            "按行去重文本，适合整理名单、邮箱、URL、关键词和日志片段，结果会实时更新。",
            "Remove duplicate lines from lists, emails, URLs, keywords, and log snippets with a live preview.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo text-dedup">
        <div className="text-dedup__header">
          <Badge tone={result.stats.removedLines ? "success" : "default"}>
            {result.stats.removedLines
              ? t(`已移除 ${result.stats.removedLines} 行`, `${result.stats.removedLines} lines removed`)
              : t("当前没有检测到重复项", "No duplicates detected")}
          </Badge>
          <div className="button-row button-row--tight">
            <Button variant="outline" onClick={handleExample}>
              {t("示例", "Example")}
            </Button>
            <Button variant="outline" onClick={handleResetOptions} disabled={!hasCustomOptions}>
              {t("重置规则", "Reset rules")}
            </Button>
            <Button variant="outline" onClick={handleClear}>
              <Trash2 size={14} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <Field
          label={t("输入文本", "Input text")}
          hint={t(
            "每行一个条目，例如邮箱、关键词、URL、用户 ID 或文件路径。",
            "Put one item on each line, such as an email, keyword, URL, user ID, or file path.",
          )}
        >
          <Textarea
            mono
            size="lg"
            className="text-dedup__input"
            value={input}
            placeholder={t("每行输入一个条目...", "Enter one item per line...")}
            onChange={(event) => setInput(event.target.value)}
          />
        </Field>

        <section className="text-dedup__options">
          {optionMeta.map((option) => {
            const active = options[option.id];

            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                className={`text-dedup__option ${active ? "text-dedup__option--active" : ""}`.trim()}
                onClick={() => toggleOption(option.id)}
              >
                <span className="text-dedup__option-top">
                  <span className="text-dedup__option-title">{option.label}</span>
                  {active ? <SquareCheck size={16} /> : null}
                </span>
                <span className="text-dedup__option-note">{option.note}</span>
              </button>
            );
          })}
        </section>

        <div className="subtle-note">
          {t(
            "默认只移除完全相同的重复行；开启上面的规则后，可以把大小写变化、首尾空格差异和空白行也一起纳入处理。",
            "By default only exact duplicate lines are removed. Turn on the rules above when case changes, trailing spaces, or empty lines should be merged too.",
          )}
        </div>

        <StatGrid
          items={[
            { label: t("输入行数", "Input lines"), value: result.stats.inputLines },
            { label: t("保留行数", "Kept lines"), value: result.stats.outputLines },
            { label: t("移除重复", "Removed duplicates"), value: result.stats.duplicateLines },
            { label: t("重复项数", "Duplicate groups"), value: result.stats.duplicateGroups },
            { label: t("移除空行", "Empty lines removed"), value: result.stats.removedEmptyLines },
          ]}
        />

        <div className="text-dedup__results">
          <section className="text-dedup__panel">
            <div className="text-dedup__panel-head">
              <div>
                <div className="text-dedup__panel-title">{t("去重结果", "Deduplicated output")}</div>
                <div className="helper-text">
                  {t(`${result.stats.outputLines} 行保留`, `${result.stats.outputLines} lines kept`)}
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleCopy(result.output, t("已复制去重结果", "Deduplicated output copied"))}
                disabled={!result.output}
              >
                <Copy size={14} />
                {t("复制结果", "Copy result")}
              </Button>
            </div>
            <Textarea
              mono
              className="text-dedup__textarea"
              value={result.output}
              readOnly
              placeholder={t("去重结果会显示在这里", "Deduplicated output will appear here")}
            />
          </section>

          <section className="text-dedup__panel text-dedup__panel--secondary">
            <div className="text-dedup__panel-head">
              <div>
                <div className="text-dedup__panel-title">{t("被移除的重复行", "Removed duplicates")}</div>
                <div className="helper-text">
                  {t(
                    `${result.stats.duplicateLines} 行被移除`,
                    `${result.stats.duplicateLines} lines removed`,
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  handleCopy(result.duplicateText, t("已复制重复行", "Duplicate lines copied"))
                }
                disabled={!result.duplicateText}
              >
                <Copy size={14} />
                {t("复制重复行", "Copy duplicates")}
              </Button>
            </div>
            <Textarea
              mono
              className="text-dedup__textarea text-dedup__textarea--secondary"
              value={result.duplicateText}
              readOnly
              placeholder={t("没有重复行被移除", "No duplicate lines were removed")}
            />

            <div className="text-dedup__groups">
              <div className="text-dedup__groups-head">
                <span className="text-dedup__groups-title">{t("重复项概览", "Duplicate summary")}</span>
                <span className="helper-text">
                  {t(
                    `${result.stats.duplicateGroups} 个重复项`,
                    `${result.stats.duplicateGroups} duplicate groups`,
                  )}
                </span>
              </div>
              {result.duplicateGroups.length ? (
                <div className="text-dedup__group-list">
                  {result.duplicateGroups.map((group) => (
                    <div
                      className="text-dedup__group-item"
                      key={`${group.firstLineNumber}-${group.value}-${group.count}`}
                    >
                      <div className="text-dedup__group-main">
                        <span className="text-dedup__group-value" title={formatPreviewLine(group.value)}>
                          {formatPreviewLine(group.value)}
                        </span>
                        <span className="text-dedup__group-meta">
                          {t(
                            `首次出现在第 ${group.firstLineNumber} 行`,
                            `First appeared on line ${group.firstLineNumber}`,
                          )}
                        </span>
                      </div>
                      <span className="text-dedup__group-pill">{`${group.count}x`}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-dedup__empty">
                  {input
                    ? t("当前输入里没有重复项。", "There are no duplicate groups in the current input.")
                    : t("输入内容后，这里会显示重复项概览。", "Duplicate groups will appear here after you enter text.")}
                </div>
              )}
            </div>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}

const INVISIBLE_CHAR_LABELS = {
  space: { zh: "空格", en: "Space" },
  tab: { zh: "制表符", en: "Tab" },
  newline: { zh: "换行", en: "Line feed" },
  "carriage-return": { zh: "回车", en: "Carriage return" },
  nbsp: { zh: "不间断空格", en: "Non-breaking space" },
  "fullwidth-space": { zh: "全角空格", en: "Full-width space" },
  "zero-width-space": { zh: "零宽空格", en: "Zero-width space" },
  "zero-width-non-joiner": { zh: "零宽不连字", en: "Zero-width non-joiner" },
  "zero-width-joiner": { zh: "零宽连字", en: "Zero-width joiner" },
  bom: { zh: "BOM", en: "BOM" },
};

const INVISIBLE_CHAR_PREVIEW_LOOKUP = new Map(
  INVISIBLE_CHAR_GROUPS.flatMap((group) =>
    group.chars.map((char) => [char, group]),
  ),
);

function buildInvisiblePreview(input, language) {
  const nodes = [];
  let buffer = "";

  function flushBuffer() {
    if (!buffer) {
      return;
    }
    nodes.push(buffer);
    buffer = "";
  }

  Array.from(input).forEach((char, index) => {
    const group = INVISIBLE_CHAR_PREVIEW_LOOKUP.get(char);
    if (!group) {
      buffer += char;
      return;
    }

    flushBuffer();

    const label = INVISIBLE_CHAR_LABELS[group.id]?.[language] || group.id;
    nodes.push(
      <span
        className={`invisible-chars__token invisible-chars__token--${group.id}`}
        key={`${group.id}-${index}`}
        title={`${label} · ${group.code}`}
      >
        {group.symbol}
      </span>,
    );

    if (group.preserveLineBreak) {
      nodes.push("\n");
    }
  });

  flushBuffer();
  return nodes;
}

function InvisibleCharsWorkspace({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [input, setInput] = useState("");
  const [showHighlight, setShowHighlight] = useState(false);
  const [analysisRequested, setAnalysisRequested] = useState(false);
  const textareaRef = useRef(null);
  const previewRef = useRef(null);

  const analysis = useMemo(() => analyzeInvisibleChars(input), [input]);
  const hasInput = input.length > 0;
  const previewContent = useMemo(() => buildInvisiblePreview(input, language), [input, language]);
  const legendItems = useMemo(
    () =>
      INVISIBLE_CHAR_GROUPS.map((group) => ({
        ...group,
        label: INVISIBLE_CHAR_LABELS[group.id]?.[language] || group.id,
        count: analysis.counts[group.id] || 0,
      })),
    [analysis.counts, language],
  );
  const summaryItems = useMemo(
    () => legendItems.filter((item) => item.count > 0),
    [legendItems],
  );

  function syncPreviewScroll(target) {
    if (!previewRef.current) {
      return;
    }

    previewRef.current.scrollTop = target.scrollTop;
    previewRef.current.scrollLeft = target.scrollLeft;
  }

  useEffect(() => {
    if (showHighlight && textareaRef.current) {
      syncPreviewScroll(textareaRef.current);
    }
  }, [showHighlight, input]);

  function handleAnalyze() {
    setAnalysisRequested(true);

    if (!analysis.total) {
      toast(t("未检测到不可见字符", "No invisible characters detected"), "success");
      return;
    }

    toast(
      t(
        `分析完成，共发现 ${analysis.total} 个不可见字符`,
        `Analysis complete. Found ${analysis.total} invisible characters.`,
      ),
      "success",
    );
  }

  function handleCopyInput() {
    copyText(input)
      .then(() => toast(t("文本已复制", "Text copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleClean() {
    setInput(cleanInvisibleChars(input));
    toast(t("已清除特殊字符", "Special characters cleaned"), "success");
  }

  function handleNormalize() {
    setInput(normalizeInvisibleWhitespace(input));
    toast(t("已标准化空白字符", "Whitespace normalized"), "success");
  }

  return (
    <Card className="invisible-chars-card">
      <CardHeader>
        <CardTitle className="invisible-chars-card__title">
          <Eye size={16} />
          {t("高亮显示不可见字符", "Highlight Invisible Characters")}
        </CardTitle>
        <CardDescription>
          {t(
            "检测和高亮显示文本中的不可见字符（空格、制表符、换行符、零宽字符等）。",
            "Inspect and highlight invisible characters such as spaces, tabs, line breaks, and zero-width glyphs.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo invisible-chars-card__content">
        <section className="invisible-chars__editor">
          <div className="invisible-chars__editor-bar">
            <span className="field__label">{t("输入文本", "Input text")}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHighlight((current) => !current)}
            >
              {showHighlight ? <EyeOff size={15} /> : <Eye size={15} />}
              {showHighlight ? t("关闭高亮", "Hide highlight") : t("显示高亮", "Show highlight")}
            </Button>
          </div>

          <div className="invisible-chars__editor-shell">
            {showHighlight ? (
              <div aria-hidden="true" className="invisible-chars__preview" ref={previewRef}>
                {hasInput ? (
                  <div className="invisible-chars__preview-content">{previewContent}</div>
                ) : (
                  <span className="invisible-chars__placeholder">
                    {t(
                      "粘贴或输入包含不可见字符的文本...",
                      "Paste or enter text containing invisible characters...",
                    )}
                  </span>
                )}
              </div>
            ) : null}

            <Textarea
              mono
              size="lg"
              ref={textareaRef}
              className={`invisible-chars__textarea ${
                showHighlight ? "invisible-chars__textarea--highlight" : ""
              }`.trim()}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onScroll={(event) => syncPreviewScroll(event.currentTarget)}
              placeholder={t(
                "粘贴或输入包含不可见字符的文本...",
                "Paste or enter text containing invisible characters...",
              )}
              spellCheck={false}
            />
          </div>
        </section>

        <div className="invisible-chars__actions">
          <Button disabled={!hasInput} onClick={handleAnalyze}>
            <Eye size={16} />
            {t("分析文本", "Analyze text")}
          </Button>
          <Button disabled={!hasInput} variant="outline" onClick={handleCopyInput}>
            <Copy size={16} />
            {t("复制文本", "Copy text")}
          </Button>
          <Button disabled={!hasInput} variant="outline" onClick={handleClean}>
            <Trash2 size={16} />
            {t("清除特殊字符", "Clean special characters")}
          </Button>
          <Button disabled={!hasInput} variant="outline" onClick={handleNormalize}>
            {t("标准化空白", "Normalize whitespace")}
          </Button>
        </div>

        {analysisRequested ? (
          <section className="invisible-chars__summary">
            <h3>{t("特殊字符数：", "Special character counts:")}</h3>
            {summaryItems.length ? (
              <div className="invisible-chars__summary-grid">
                {summaryItems.map((item) => (
                  <div className="invisible-chars__summary-item" key={item.id}>
                    <span className={`invisible-chars__token invisible-chars__token--${item.id}`}>
                      {item.symbol}
                    </span>
                    <span className="invisible-chars__summary-label">{item.label}</span>
                    <span className="invisible-chars__summary-count">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="invisible-chars__summary-empty">
                {t("未检测到特殊字符。", "No special characters detected.")}
              </p>
            )}
          </section>
        ) : null}

        <section className="invisible-chars__legend">
          <h3>{t("特殊字符示例：", "Special character examples:")}</h3>
          <div className="invisible-chars__legend-grid">
            {legendItems.map((item) => (
              <div className="invisible-chars__legend-item" key={item.id}>
                <span className={`invisible-chars__token invisible-chars__token--${item.id}`}>
                  {item.symbol}
                </span>
                <span className="invisible-chars__legend-label">{item.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="invisible-chars__notes">
          <h3>{t("功能说明：", "How it works:")}</h3>
          <ul>
            <li>
              {t(
                "点击“显示高亮”可以看到所有不可见字符的可视化表示。",
                'Use "Show highlight" to visualize every invisible character inline.',
              )}
            </li>
            <li>
              {t(
                "“分析文本”会统计各类不可见字符的数量。",
                '"Analyze text" counts each invisible-character type in the current text.',
              )}
            </li>
            <li>
              {t(
                "“清除特殊字符”会移除零宽字符，并把特殊空格替换成普通空格。",
                '"Clean special characters" removes zero-width glyphs and converts special spaces to normal spaces.',
              )}
            </li>
            <li>
              {t(
                "“标准化空白”会将回车、制表符和特殊空白统一为常用格式。",
                '"Normalize whitespace" converts carriage returns, tabs, and uncommon whitespace into standard forms.',
              )}
            </li>
          </ul>
        </section>
      </CardContent>
    </Card>
  );
}

export function TextTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const initialMarkdown = MARKDOWN_SAMPLES[language] ?? MARKDOWN_SAMPLES.zh;
  const [input, setInput] = useState("online toolbox");
  const [output, setOutput] = useState("");
  const [regexPattern, setRegexPattern] = useState("\\btool\\w*");
  const [regexFlags, setRegexFlags] = useState("gi");
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [markdownMode, setMarkdownMode] = useState("split");
  const markdownSeedRef = useRef(initialMarkdown);
  const markdownEditorRef = useRef(null);

  useEffect(() => {
    const nextSample = MARKDOWN_SAMPLES[language] ?? MARKDOWN_SAMPLES.zh;
    setMarkdown((current) => (current === markdownSeedRef.current ? nextSample : current));
    markdownSeedRef.current = nextSample;
  }, [language]);

  const stats = useMemo(() => textStats(input), [input]);
  const previewHtml = useMemo(() => parseMarkdown(markdown), [markdown]);

  const markdownModes = [
    { id: "edit", label: t("编辑", "Edit") },
    { id: "split", label: t("分栏", "Split") },
    { id: "preview", label: t("预览", "Preview") },
  ];

  const markdownCardCopy = {
    markdown: {
      description: t(
        "实时编辑并预览 Markdown 文档，并通过语法工具栏快速组织内容。",
        "Edit and preview Markdown documents in real time, and compose faster with the syntax toolbar.",
      ),
    },
    "markdown-to-pdf": {
      description: t(
        "编辑并预览 Markdown 内容，确认排版后可直接打开打印窗口导出 PDF。",
        "Compose and preview Markdown, then open the print flow to export a PDF.",
      ),
    },
    "markdown-to-word": {
      description: t(
        "编辑并预览 Markdown 内容，确认后可导出为 Word 兼容文档。",
        "Compose and preview Markdown, then export it as a Word-compatible document.",
      ),
    },
  };

  const markdownCardDescription =
    markdownCardCopy[tool.id]?.description ?? markdownCardCopy.markdown.description;

  const focusMarkdownEditor = (selectionStart, selectionEnd) => {
    window.requestAnimationFrame(() => {
      const textarea = markdownEditorRef.current;
      if (!textarea) {
        return;
      }

      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const updateMarkdownSelection = (transformer) => {
    const textarea = markdownEditorRef.current;
    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart ?? markdown.length;
    const end = textarea.selectionEnd ?? markdown.length;
    const result = transformer(markdown, start, end);

    if (!result) {
      return;
    }

    setMarkdown(result.value);
    focusMarkdownEditor(result.selectionStart, result.selectionEnd);
  };

  const wrapMarkdownSelection = (before, after, placeholder) => {
    updateMarkdownSelection((value, start, end) => {
      const selected = value.slice(start, end);
      const content = selected || placeholder;
      const nextValue =
        value.slice(0, start) + before + content + after + value.slice(end);
      const selectionStart = start + before.length;
      const selectionEnd = selectionStart + content.length;

      return {
        value: nextValue,
        selectionStart,
        selectionEnd,
      };
    });
  };

  const prefixMarkdownLines = (prefixBuilder, placeholder) => {
    updateMarkdownSelection((value, start, end) => {
      const blockStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      let blockEnd = value.indexOf("\n", end);
      if (blockEnd === -1) {
        blockEnd = value.length;
      }

      const selectedBlock = value.slice(blockStart, blockEnd);
      const lines = selectedBlock ? selectedBlock.split("\n") : [""];
      const populatedLines = lines.map((line, index) => line || (index === 0 ? placeholder : ""));
      const transformed = populatedLines
        .map((line, index) => `${prefixBuilder(index)}${line}`)
        .join("\n");

      return {
        value: value.slice(0, blockStart) + transformed + value.slice(blockEnd),
        selectionStart: blockStart,
        selectionEnd: blockStart + transformed.length,
      };
    });
  };

  const insertMarkdownSnippet = (snippet, selectionOffsetStart = 0, selectionOffsetEnd = 0) => {
    updateMarkdownSelection((value, start, end) => {
      const nextValue = value.slice(0, start) + snippet + value.slice(end);
      const moveToEnd = selectionOffsetStart === 0 && selectionOffsetEnd === 0;
      const selectionStart = moveToEnd ? start + snippet.length : start + selectionOffsetStart;
      const selectionEnd =
        moveToEnd
          ? selectionStart
          : selectionOffsetEnd > selectionOffsetStart
            ? start + selectionOffsetEnd
          : selectionStart;

      return {
        value: nextValue,
        selectionStart,
        selectionEnd,
      };
    });
  };

  const markdownToolbar = [
    {
      id: "h1",
      icon: Heading1,
      label: t("一级标题", "Heading 1"),
      onClick: () => prefixMarkdownLines(() => "# ", t("输入标题", "Heading")),
    },
    {
      id: "h2",
      icon: Heading2,
      label: t("二级标题", "Heading 2"),
      onClick: () => prefixMarkdownLines(() => "## ", t("输入子标题", "Subheading")),
    },
    {
      id: "h3",
      icon: Heading3,
      label: t("三级标题", "Heading 3"),
      onClick: () => prefixMarkdownLines(() => "### ", t("输入小标题", "Section title")),
    },
    { id: "divider-1", type: "divider" },
    {
      id: "bold",
      icon: Bold,
      label: t("粗体", "Bold"),
      onClick: () => wrapMarkdownSelection("**", "**", t("粗体文本", "Bold text")),
    },
    {
      id: "italic",
      icon: Italic,
      label: t("斜体", "Italic"),
      onClick: () => wrapMarkdownSelection("*", "*", t("斜体文本", "Italic text")),
    },
    {
      id: "strike",
      icon: Strikethrough,
      label: t("删除线", "Strikethrough"),
      onClick: () => wrapMarkdownSelection("~~", "~~", t("删除线文本", "Struck text")),
    },
    {
      id: "inline-code",
      label: "</>",
      textOnly: true,
      onClick: () => wrapMarkdownSelection("`", "`", t("代码", "code")),
    },
    { id: "divider-2", type: "divider" },
    {
      id: "link",
      icon: Link2,
      label: t("链接", "Link"),
      onClick: () =>
        updateMarkdownSelection((value, start, end) => {
          const selected = value.slice(start, end) || t("链接文本", "Link text");
          const snippet = `[${selected}](https://example.com)`;
          const nextValue = value.slice(0, start) + snippet + value.slice(end);
          const urlStart = start + snippet.indexOf("https://example.com");

          return {
            value: nextValue,
            selectionStart: urlStart,
            selectionEnd: urlStart + "https://example.com".length,
          };
        }),
    },
    {
      id: "image",
      icon: Image,
      label: t("图片", "Image"),
      onClick: () =>
        insertMarkdownSnippet(
          "![alt text](https://images.unsplash.com/photo-1557683316-973673baf926)",
          2,
          10,
        ),
    },
    { id: "divider-3", type: "divider" },
    {
      id: "unordered-list",
      icon: List,
      label: t("无序列表", "Bulleted list"),
      onClick: () => prefixMarkdownLines(() => "- ", t("列表项", "List item")),
    },
    {
      id: "ordered-list",
      icon: ListOrdered,
      label: t("有序列表", "Numbered list"),
      onClick: () => prefixMarkdownLines((index) => `${index + 1}. `, t("列表项", "List item")),
    },
    {
      id: "quote",
      icon: Quote,
      label: t("引用", "Quote"),
      onClick: () => prefixMarkdownLines(() => "> ", t("引用内容", "Quoted text")),
    },
    {
      id: "code-block",
      icon: SquareCode,
      label: t("代码块", "Code block"),
      onClick: () =>
        updateMarkdownSelection((value, start, end) => {
          const selected = value.slice(start, end) || 'console.log("Hello World!");';
          const snippet = `\`\`\`js\n${selected}\n\`\`\``;
          const nextValue = value.slice(0, start) + snippet + value.slice(end);
          const codeStart = start + 6;

          return {
            value: nextValue,
            selectionStart: codeStart,
            selectionEnd: codeStart + selected.length,
          };
        }),
    },
    { id: "divider-4", type: "divider" },
    {
      id: "table",
      icon: Table,
      label: t("表格", "Table"),
      onClick: () =>
        insertMarkdownSnippet(
          "| Column A | Column B |\n| --- | --- |\n| Value 1 | Value 2 |",
          2,
          10,
        ),
    },
    {
      id: "rule",
      icon: Minus,
      label: t("分隔线", "Horizontal rule"),
      onClick: () => insertMarkdownSnippet("\n---\n"),
    },
    {
      id: "task",
      icon: SquareCheck,
      label: t("任务列表", "Task list"),
      onClick: () => prefixMarkdownLines(() => "- [ ] ", t("待办事项", "Todo item")),
    },
  ];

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
      `<!doctype html><html><head><title>Markdown PDF</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;line-height:1.8;padding:40px;max-width:860px;margin:0 auto;color:#111827;}h1,h2,h3,h4{color:#0f172a;margin:0 0 16px;}p,ul,ol,blockquote,table,pre{margin:0 0 20px;}code{background:#eff2f7;padding:2px 6px;border-radius:6px;font-family:"SFMono-Regular",Consolas,monospace;font-size:.92em;}pre{background:#f3f4f6;color:#111827;padding:16px;border-radius:12px;overflow:auto;border:1px solid #e5e7eb;}pre code{background:transparent;padding:0;}blockquote{padding:0 0 0 16px;border-left:4px solid #d1d5db;color:#4b5563;}table{border-collapse:collapse;width:100%;font-size:14px;}th,td{border:1px solid #e5e7eb;padding:10px 12px;text-align:left;}th{background:#f9fafb;}img{max-width:100%;border-radius:12px;}hr{border:none;border-top:1px solid #d1d5db;margin:24px 0;}a{color:#2563eb;text-decoration:none;}li + li{margin-top:8px;}</style></head><body>${previewHtml}</body></html>`,
    );
    win.document.close();
    win.focus();
    win.print();
    toast(t("已打开打印窗口，可另存为 PDF", "Print window opened for PDF export"), "success");
  }

  function restoreMarkdownSample() {
    const sample = MARKDOWN_SAMPLES[language] ?? MARKDOWN_SAMPLES.zh;
    markdownSeedRef.current = sample;
    setMarkdown(sample);
    toast(t("已恢复示例内容", "Example restored"), "success");
  }

  function clearMarkdownEditor() {
    setMarkdown("");
    toast(t("已清空 Markdown", "Markdown cleared"), "success");
    focusMarkdownEditor(0, 0);
  }

  if (tool.id === "text-diff") {
    return <TextDiffWorkspace language={language} title={tool.name[language]} />;
  }

  if (tool.id === "text-dedup") {
    return <TextDedupWorkspace language={language} title={tool.name[language]} />;
  }

  if (tool.id === "invisible-chars") {
    return <InvisibleCharsWorkspace language={language} />;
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
          <CardDescription>{markdownCardDescription}</CardDescription>
        </CardHeader>
        <CardContent className="tool-seo markdown-tool">
          <div className="markdown-tool__mode-switch" role="tablist" aria-label={t("编辑模式", "Editor mode")}>
            {markdownModes.map((mode) => (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={markdownMode === mode.id}
                className={`markdown-tool__mode-button ${
                  markdownMode === mode.id ? "markdown-tool__mode-button--active" : ""
                }`.trim()}
                onClick={() => setMarkdownMode(mode.id)}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <div className={`markdown-tool__workspace markdown-tool__workspace--${markdownMode}`.trim()}>
            {markdownMode !== "preview" ? (
              <div className="field markdown-tool__panel markdown-tool__panel--editor">
                <div className="markdown-tool__panel-head">
                  <span className="field__label">Markdown</span>
                </div>
                <div
                  className="markdown-tool__toolbar"
                  role="toolbar"
                  aria-label={t("Markdown 语法工具栏", "Markdown syntax toolbar")}
                >
                  {markdownToolbar.map((item) => {
                    if (item.type === "divider") {
                      return <span key={item.id} className="markdown-tool__toolbar-divider" aria-hidden="true" />;
                    }

                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`markdown-tool__tool-button ${
                          item.textOnly ? "markdown-tool__tool-button--text" : ""
                        }`.trim()}
                        title={item.label}
                        aria-label={item.label}
                        onClick={item.onClick}
                      >
                        {Icon ? <Icon size={14} /> : item.textOnly ? <span>{item.label}</span> : null}
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  ref={markdownEditorRef}
                  className="markdown-tool__textarea"
                  mono
                  size="lg"
                  value={markdown}
                  placeholder={t("输入 Markdown 文本...", "Enter Markdown text...")}
                  onChange={(event) => setMarkdown(event.target.value)}
                />
              </div>
            ) : null}
            {markdownMode !== "edit" ? (
              <div className="field markdown-tool__panel markdown-tool__panel--preview">
                <div className="markdown-tool__panel-head">
                  <span className="field__label">{t("预览", "Preview")}</span>
                </div>
                <div className="result-block markdown-preview markdown-tool__preview">
                  {markdown.trim() ? (
                    <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
                  ) : (
                    <div className="markdown-tool__preview-empty">
                      <EyeOff size={18} />
                      <span>
                        {t(
                          "输入 Markdown 后，这里会实时显示预览结果。",
                          "The rendered preview will appear here as you type.",
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
          <div className="button-row markdown-tool__actions">
            <Button variant="outline" onClick={restoreMarkdownSample}>
              {t("恢复示例", "Restore example")}
            </Button>
            <Button variant="outline" onClick={clearMarkdownEditor}>
              {t("清空", "Clear")}
            </Button>
            <Button variant="outline" onClick={() => handleCopy(markdown)}>
              <Copy size={14} />
              {t("复制 Markdown", "Copy Markdown")}
            </Button>
            {tool.id === "markdown-to-pdf" ? (
              <Button onClick={() => exportMarkdown("pdf")}>{t("生成 PDF", "Export PDF")}</Button>
            ) : null}
            {tool.id === "markdown-to-word" ? (
              <Button onClick={() => exportMarkdown("word")}>{t("导出 Word", "Export Word")}</Button>
            ) : null}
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
