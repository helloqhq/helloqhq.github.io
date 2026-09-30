import { trackToolEvent } from "../lib/analytics.js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Bold,
  Copy,
  Download,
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
  Maximize2,
  Minus,
  Play,
  Quote,
  RotateCcw,
  SquareCheck,
  SquareCode,
  Strikethrough,
  Table,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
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
  Select,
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
import { indentWithTab } from "@codemirror/commands";
import { codeFolding, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorSelection, EditorState, RangeSetBuilder } from "@codemirror/state";
import { EditorView, ViewPlugin, Decoration, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { markdown as markdownLang } from "@codemirror/lang-markdown";
import { tags } from "@lezer/highlight";
import { MermaidWorkspace } from "./MermaidWorkspace";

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

// ─── Markdown 编辑器 CodeMirror 高亮主题 ───────────────────────────────────

const MARKDOWN_EDITOR_HIGHLIGHT_STYLE = HighlightStyle.define([
  // 标题
  { tag: tags.heading1, color: "#f87171", fontWeight: "700", fontSize: "1.08em" },
  { tag: tags.heading2, color: "#fb923c", fontWeight: "700" },
  { tag: tags.heading3, color: "#fbbf24", fontWeight: "700" },
  { tag: tags.heading4, color: "#facc15", fontWeight: "600" },
  { tag: tags.heading5, color: "#a3e635", fontWeight: "600" },
  { tag: tags.heading6, color: "#4ade80", fontWeight: "600" },
  // 强调
  { tag: tags.strong, color: "#f0f4ff", fontWeight: "700" },
  { tag: tags.emphasis, color: "#a78bfa", fontStyle: "italic" },
  { tag: tags.strikethrough, color: "#6b7280", textDecoration: "line-through" },
  // 代码
  { tag: tags.monospace, color: "#34d399", fontFamily: "var(--font-mono)", fontSize: "0.9em" },
  // 链接
  { tag: tags.link, color: "#93c5fd" },
  { tag: tags.url, color: "#60a5fa" },
  // 列表 & 引用
  { tag: tags.list, color: "#c4b5fd" },
  { tag: tags.quote, color: "#9ca3af", fontStyle: "italic" },
  // 分隔线 & meta
  { tag: tags.contentSeparator, color: "#4b5563" },
  { tag: tags.meta, color: "#6b7280" },
  { tag: tags.processingInstruction, color: "#6b7280" },
  // 属性 & 其他
  { tag: tags.labelName, color: "#60a5fa" },
  { tag: tags.invalid, color: "#f87171" },
]);

const MARKDOWN_EDITOR_CODEMIRROR_THEME = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "0.875rem",
    backgroundColor: "#101828",
    color: "#d1d5db",
  },
  ".cm-scroller": {
    minHeight: "360px",
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.7",
  },
  ".cm-content": {
    minHeight: "360px",
    padding: "16px 20px",
    caretColor: "#e5f7ee",
  },
  ".cm-focused": {
    outline: "none",
  },
  "&.cm-focused": {
    boxShadow: "inset 0 0 0 1px rgba(43, 127, 255, 0.28)",
  },
  ".cm-gutters": {
    minWidth: "44px",
    padding: "0",
    borderRight: "1px solid rgba(255,255,255,0.07)",
    backgroundColor: "#0d131f",
    color: "#4e5a70",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: "0 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  ".cm-activeLine": {
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "rgba(255,255,255,0.06)",
    color: "#d1d5db",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "#e5f7ee",
  },
  ".cm-selectionBackground": {
    backgroundColor: "rgba(37,99,235,0.28)",
  },
  ".cm-matchingBracket": {
    backgroundColor: "rgba(196,181,253,0.15)",
    outline: "1px solid rgba(196,181,253,0.4)",
  },
});

const PLANTUML_TEMPLATE_LIBRARY = {
  sequence: {
    label: { zh: "时序图模板", en: "Sequence Template" },
    source: {
      zh: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false
actor 用户 as User
participant "PlantUML 编辑器" as Editor
participant "PlantUML Web Server" as Server

User -> Editor: 输入图源码
Editor -> Editor: 做基础语法检查
Editor -> Server: 请求 SVG 预览
Server --> Editor: 返回渲染结果
Editor --> User: 展示预览与状态
@enduml`,
      en: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false
actor User
participant "PlantUML Editor" as Editor
participant "PlantUML Web Server" as Server

User -> Editor: Write PlantUML source
Editor -> Editor: Run basic syntax checks
Editor -> Server: Request SVG preview
Server --> Editor: Return rendered output
Editor --> User: Show preview and status
@enduml`,
    },
  },
  class: {
    label: { zh: "类图模板", en: "Class Diagram" },
    source: {
      zh: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false

class PlantUmlEditor {
  +validate()
  +render()
  +copyPreviewUrl()
}

class PreviewService {
  +svg()
  +png()
}

PlantUmlEditor --> PreviewService : 请求渲染
@enduml`,
      en: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false

class PlantUmlEditor {
  +validate()
  +render()
  +copyPreviewUrl()
}

class PreviewService {
  +svg()
  +png()
}

PlantUmlEditor --> PreviewService : render request
@enduml`,
    },
  },
  state: {
    label: { zh: "状态图模板", en: "State Diagram" },
    source: {
      zh: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false

[*] --> Draft
Draft --> Validating : 点击 Render
Validating --> PreviewReady : 语法通过
Validating --> NeedsFix : 发现问题
NeedsFix --> Draft : 修改源码
PreviewReady --> [*]
@enduml`,
      en: `@startuml
skinparam backgroundColor #fbfdff
skinparam shadowing false

[*] --> Draft
Draft --> Validating : click Render
Validating --> PreviewReady : syntax ok
Validating --> NeedsFix : issue found
NeedsFix --> Draft : update source
PreviewReady --> [*]
@enduml`,
    },
  },
};

const PLANTUML_REFERENCE_ITEMS = [
  { code: "A -> B : msg", label: { zh: "同步消息", en: "Sync message" } },
  { code: "A --> B : msg", label: { zh: "返回消息", en: "Reply" } },
  { code: "class Foo { }", label: { zh: "类定义", en: "Class" } },
  { code: "A --|> B", label: { zh: "继承", en: "Inheritance" } },
  { code: "A ..|> B", label: { zh: "实现", en: "Implementation" } },
  { code: "[*] --> State", label: { zh: "状态起点", en: "State start" } },
  { code: ":action;", label: { zh: "活动动作", en: "Activity action" } },
  { code: "if (cond) then", label: { zh: "条件分支", en: "Condition" } },
  { code: "note right : text", label: { zh: "注释", en: "Note" } },
];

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

const WORD_PDF_ACCEPT = ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const WORD_PDF_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PLANTUML_SERVER_BASE_URL = "https://www.plantuml.com/plantuml";
const PLANTUML_ZOOM_LEVELS = [50, 75, 100, 125, 150, 200, 300];

const WORD_PDF_PRINT_CSS = `
  @page { margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 24px;
    background: #f8fafc;
    color: #0f172a;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", sans-serif;
    line-height: 1.75;
  }
  .word-pdf-print__sheet {
    width: min(210mm, 100%);
    margin: 0 auto;
    padding: 18mm 16mm;
    background: #ffffff;
    box-shadow: 0 18px 44px rgba(15, 23, 42, 0.12);
  }
  h1, h2, h3, h4, h5, h6 { color: #0f172a; margin: 0 0 16px; line-height: 1.25; }
  p, ul, ol, table, blockquote, pre { margin: 0 0 16px; }
  ul, ol { padding-left: 20px; }
  li + li { margin-top: 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th, td { border: 1px solid #dbe1ea; padding: 10px 12px; vertical-align: top; text-align: left; }
  th { background: #f8fafc; }
  blockquote {
    margin-left: 0;
    padding-left: 16px;
    border-left: 4px solid #cbd5e1;
    color: #475569;
  }
  pre {
    overflow: auto;
    border-radius: 12px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    padding: 16px;
    white-space: pre-wrap;
    word-break: break-word;
  }
  code {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
    font-size: 0.92em;
    background: #eff3f8;
    border-radius: 6px;
    padding: 2px 6px;
  }
  pre code {
    background: transparent;
    border-radius: 0;
    padding: 0;
  }
  img { max-width: 100%; height: auto; }
  a { color: #1d4ed8; }
  @media print {
    body {
      padding: 0;
      background: #ffffff;
    }
    .word-pdf-print__sheet {
      width: auto;
      padding: 0;
      box-shadow: none;
    }
  }
`;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildWordPdfPrintDocument(title, html) {
  return `<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(
    title,
  )}</title><style>${WORD_PDF_PRINT_CSS}</style></head><body><main class="word-pdf-print__sheet">${html}</main></body></html>`;
}

function isUserCancelledPicker(error) {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || /aborted|cancelled|canceled/i.test(error.message))
  );
}

function encodeTextAsHex(input) {
  return Array.from(new TextEncoder().encode(String(input ?? "")))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function normalizePlantUmlOutputFormat(format) {
  return format === "png" ? "png" : "svg";
}

function buildPlantUmlPreviewUrl(source, format = "svg") {
  return `${PLANTUML_SERVER_BASE_URL}/${normalizePlantUmlOutputFormat(format)}/~h${encodeTextAsHex(source)}`;
}

function getNextPlantUmlZoomValue(currentZoom, direction) {
  const currentIndex = PLANTUML_ZOOM_LEVELS.indexOf(currentZoom);
  const safeIndex = currentIndex === -1 ? PLANTUML_ZOOM_LEVELS.indexOf(100) : currentIndex;
  const nextIndex = Math.min(
    PLANTUML_ZOOM_LEVELS.length - 1,
    Math.max(0, safeIndex + direction),
  );
  return PLANTUML_ZOOM_LEVELS[nextIndex];
}

function getPlantUmlTemplates(language) {
  return Object.entries(PLANTUML_TEMPLATE_LIBRARY).map(([id, entry]) => ({
    id,
    label: entry.label[language] ?? entry.label.zh,
    source: entry.source[language] ?? entry.source.zh,
  }));
}

function normalizePlantUmlBlockType(value) {
  return (value || "uml").toLowerCase();
}

function isRenderablePlantUmlLine(line) {
  const trimmed = line.trim();
  return Boolean(trimmed && !trimmed.startsWith("'") && !trimmed.startsWith("//"));
}

function analyzePlantUmlSource(input) {
  const normalized = String(input ?? "").replace(/\r\n?/g, "\n");

  if (!normalized.trim()) {
    return {
      status: "idle",
      canPreview: false,
      errorKey: null,
      diagramType: null,
      line: null,
      startLine: null,
      endLine: null,
      bodyLineCount: 0,
      sourceForPreview: "",
      hasDetachedContent: false,
    };
  }

  const lines = normalized.split("\n");
  const startRegex = /^\s*@start([a-z0-9_-]+)?(?=\s|$|[({])/i;
  const endRegex = /^\s*@end([a-z0-9_-]+)?(?=\s|$|[({])/i;
  const starts = [];
  const ends = [];

  lines.forEach((line, index) => {
    const startMatch = line.match(startRegex);
    if (startMatch) {
      starts.push({
        line: index + 1,
        type: normalizePlantUmlBlockType(startMatch[1]),
      });
    }

    const endMatch = line.match(endRegex);
    if (endMatch) {
      ends.push({
        line: index + 1,
        type: normalizePlantUmlBlockType(endMatch[1]),
      });
    }
  });

  function invalid(errorKey, line, meta = {}) {
    return {
      status: "invalid",
      canPreview: false,
      errorKey,
      diagramType: meta.diagramType ?? null,
      line,
      startLine: meta.startLine ?? null,
      endLine: meta.endLine ?? null,
      bodyLineCount: meta.bodyLineCount ?? 0,
      sourceForPreview: "",
      hasDetachedContent: false,
    };
  }

  if (!starts.length) {
    return invalid("missing-start", 1);
  }

  if (!ends.length) {
    return invalid("missing-end", starts[0].line, {
      diagramType: starts[0].type,
      startLine: starts[0].line,
    });
  }

  if (starts.length > 1 || ends.length > 1) {
    const duplicateLine = starts[1]?.line ?? ends[1]?.line ?? starts[0].line;
    return invalid("multiple-diagrams", duplicateLine);
  }

  const start = starts[0];
  const end = ends[0];

  if (end.line < start.line) {
    return invalid("end-before-start", end.line, {
      diagramType: start.type,
      startLine: start.line,
      endLine: end.line,
    });
  }

  if (start.type !== end.type) {
    return invalid("mismatched-end", end.line, {
      diagramType: start.type,
      startLine: start.line,
      endLine: end.line,
    });
  }

  const blockLines = lines.slice(start.line, end.line - 1);
  const bodyLineCount = blockLines.filter(isRenderablePlantUmlLine).length;

  if (!bodyLineCount) {
    return invalid("empty-body", start.line, {
      diagramType: start.type,
      startLine: start.line,
      endLine: end.line,
    });
  }

  const beforeBlock = lines.slice(0, start.line - 1).join("\n").trim();
  const afterBlock = lines.slice(end.line).join("\n").trim();

  return {
    status: "valid",
    canPreview: true,
    errorKey: null,
    diagramType: start.type,
    line: null,
    startLine: start.line,
    endLine: end.line,
    bodyLineCount,
    sourceForPreview: lines.slice(start.line - 1, end.line).join("\n"),
    hasDetachedContent: Boolean(beforeBlock || afterBlock),
  };
}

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
        "先按行拆分，再做对齐比对；相同内容自动对齐，只在单侧出现的行会让另一侧留空。",
        "Split both texts into lines and align matching content; lines that exist on only one side leave the other side blank.",
      ),
      icon: GitCompare,
    },
    sort: {
      label: t("排序后对比", "Sort & Compare"),
      note: t(
        "先按行内容排序，再做对齐比对，适合清单和配置项这类不关心原始顺序的文本。",
        "Sort lines before alignment to ignore ordering changes in lists and config blocks.",
      ),
      icon: ArrowUpDown,
    },
  };

  const statusMeta = {
    added: { label: t("仅 B", "B Only"), symbol: "B" },
    deleted: { label: t("仅 A", "A Only"), symbol: "A" },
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
    return value ?? "";
  }

  function formatCellValue(value) {
    if (value === null || value === undefined) {
      return "";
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

  function handleCopyIntersection() {
    const intersection = diffResult.rows
      .filter((row) => row.status === "same")
      .map((row) => row.left ?? row.right ?? "")
      .join("\n");

    if (!diffResult.counts.same) {
      return;
    }

    copyText(intersection)
      .then(() => toast(t("交集已复制", "Intersection copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  const ActiveModeIcon = modeMeta[mode].icon;

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact json-diff text-diff">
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
              ["same", diffResult.counts.same],
              ["total", diffResult.counts.total],
            ].map(([status, value]) => (
              <span
                key={status}
                className={`json-diff__badge json-diff__badge--${status}`}
              >{`${t(
                status === "added"
                  ? "仅 B"
                  : status === "deleted"
                    ? "仅 A"
                    : status === "same"
                      ? "相同"
                      : "总计",
                status === "added"
                  ? "B Only"
                  : status === "deleted"
                    ? "A Only"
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
              onClick={handleCopyIntersection}
              disabled={!diffResult.counts.same}
            >
              <Copy size={16} />
              {t("复制交集", "Copy Intersection")}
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
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact text-dedup">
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
              </button>
            );
          })}
        </section>

        <div className="text-dedup__stats">
          <StatGrid
            compact
            items={[
              { label: t("输入行数", "Input lines"), value: result.stats.inputLines },
              { label: t("保留行数", "Kept lines"), value: result.stats.outputLines },
              { label: t("移除重复", "Removed duplicates"), value: result.stats.duplicateLines },
              { label: t("重复项数", "Duplicate groups"), value: result.stats.duplicateGroups },
              { label: t("移除空行", "Empty lines removed"), value: result.stats.removedEmptyLines },
            ]}
          />
        </div>

        <div className="text-dedup__results">
          <section className="text-dedup__panel text-dedup__panel--output">
            <div className="text-dedup__panel-head">
              <div>
                <div className="text-dedup__panel-title">{t("去重结果", "Deduplicated output")}</div>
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

const PLANTUML_TOKEN_DECORATIONS = {
  comment: Decoration.mark({ class: "cm-plantuml-comment" }),
  string: Decoration.mark({ class: "cm-plantuml-string" }),
  keyword: Decoration.mark({ class: "cm-plantuml-keyword" }),
  meta: Decoration.mark({ class: "cm-plantuml-meta" }),
  arrow: Decoration.mark({ class: "cm-plantuml-arrow" }),
  type: Decoration.mark({ class: "cm-plantuml-type" }),
};

const PLANTUML_HIGHLIGHT_RULES = [
  // 1. Multi-line comment: /' ... '/
  { type: "comment", regex: /\/'[\s\S]*?'\//g },
  // 2. Single-line comment: ' ...
  { type: "comment", regex: /(?:^|\s)'.*$/gm },
  // 3. String: "..."
  { type: "string", regex: /"[^"\\]*(?:\\.[^"\\]*)*"/g },
  // 4. Meta markers: @startuml, @enduml, etc.
  { type: "meta", regex: /@(start|end)(uml|mindmap|gantt|wbs|json|yaml|salt|board|git|math|creole|latex)\b/gi },
  // 5. Types
  { type: "type", regex: /\b(actor|boundary|control|entity|database|collections|queue|participant|class|interface|usecase|state|object|component|node|cloud|package|folder|frame|archimate|card|rectangle|agent|artifact)\b/g },
  // 6. Keywords
  { type: "keyword", regex: /\b(as|autonumber|alt|else|opt|loop|par|break|critical|group|end|note|left|right|of|over|activate|deactivate|destroy|newpage|title|header|footer|legend|skinparam|show|hide|allowmixing)\b/g },
  // 7. Arrows and Lines
  { type: "arrow", regex: /(?:-+(?:[ox]|[vV]?)?>|<-+(?:[ox]|[vV]?)?|-[.#\\]+>|<[.#\\]+-|-[.#\\]+-|={2,}|[.:]{2,3})/g },
];

function buildPlantUmlDecorations(state) {
  const builder = new RangeSetBuilder();
  const text = state.doc.toString();
  const matches = [];

  for (const rule of PLANTUML_HIGHLIGHT_RULES) {
    rule.regex.lastIndex = 0;
    let match;
    while ((match = rule.regex.exec(text)) !== null) {
      const from = match.index;
      const to = from + match[0].length;
      if (to > from) {
        matches.push({ from, to, type: rule.type });
      }
    }
  }

  matches.sort((a, b) => a.from - b.from || b.to - a.to);

  let lastTo = 0;
  for (const match of matches) {
    if (match.from >= lastTo) {
      builder.add(match.from, match.to, PLANTUML_TOKEN_DECORATIONS[match.type]);
      lastTo = match.to;
    }
  }

  return builder.finish();
}

const plantUmlHighlightPlugin = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.decorations = buildPlantUmlDecorations(view.state);
    }
    update(update) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildPlantUmlDecorations(update.state);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  }
);

const PLANTUML_EDITOR_CODEMIRROR_THEME = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "0.875rem",
    backgroundColor: "#101828",
    color: "#e5f7ee",
  },
  ".cm-scroller": {
    minHeight: "488px",
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.65",
  },
  ".cm-content": {
    minHeight: "488px",
    padding: "18px 16px",
    caretColor: "#e5f7ee",
  },
  ".cm-focused": {
    outline: "none",
  },
  "&.cm-focused": {
    boxShadow: "inset 0 0 0 1px rgba(43, 127, 255, 0.28)",
  },
  ".cm-gutters": {
    minWidth: "48px",
    padding: "0",
    borderRight: "1px solid rgba(255, 255, 255, 0.08)",
    backgroundColor: "#0d131f",
    color: "#4e5a70",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    padding: "0 8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  ".cm-activeLine": {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    color: "#e5f7ee",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "#e5f7ee",
  },
  ".cm-selectionBackground": {
    backgroundColor: "rgba(37, 99, 235, 0.3)",
  },
  ".cm-plantuml-comment": {
    color: "#6b7280",
    fontStyle: "italic",
  },
  ".cm-plantuml-string": {
    color: "#34d399",
  },
  ".cm-plantuml-keyword": {
    color: "#a78bfa",
    fontWeight: "bold",
  },
  ".cm-plantuml-meta": {
    color: "#f87171",
    fontWeight: "bold",
  },
  ".cm-plantuml-arrow": {
    color: "#60a5fa",
    fontWeight: "bold",
  },
  ".cm-plantuml-type": {
    color: "#2dd4bf",
    fontWeight: "600",
  },
});

function PlantUmlWorkspace({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const templates = useMemo(() => getPlantUmlTemplates(language), [language]);
  const defaultTemplateId = templates[0]?.id ?? "sequence";
  const templateMap = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates],
  );
  const [templateId, setTemplateId] = useState(defaultTemplateId);
  const templateSourceRef = useRef(templateMap.get(defaultTemplateId)?.source ?? "");
  const [source, setSource] = useState(() => templateMap.get(defaultTemplateId)?.source ?? "");
  const [renderSource, setRenderSource] = useState("");
  const [previewNonce, setPreviewNonce] = useState(0);
  const [previewState, setPreviewState] = useState("idle");
  const [previewError, setPreviewError] = useState("");
  const [outputFormat, setOutputFormat] = useState("svg");
  const [previewZoom, setPreviewZoom] = useState(100);
  const [isFullscreenPreviewOpen, setIsFullscreenPreviewOpen] = useState(false);

  const editorHostRef = useRef(null);
  const editorViewRef = useRef(null);
  const editorSelectionRef = useRef({ start: 0, end: 0 });
  const trackedPreviewUrlRef = useRef("");

  function replaceDocument(
    nextValue,
    { selectionStart = 0, selectionEnd = selectionStart, focus = true } = {},
  ) {
    const safeSelectionStart = Math.max(0, Math.min(selectionStart, nextValue.length));
    const safeSelectionEnd = Math.max(0, Math.min(selectionEnd, nextValue.length));
    const view = editorViewRef.current;

    if (view) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: nextValue },
        selection: EditorSelection.range(safeSelectionStart, safeSelectionEnd),
        effects: EditorView.scrollIntoView(safeSelectionStart, { y: "center" }),
      });

      if (focus) {
        view.focus();
        if (typeof window !== "undefined") {
          window.requestAnimationFrame(() => {
            if (editorViewRef.current === view) {
              view.focus();
            }
          });
        }
      }
    } else {
      setSource(nextValue);
    }
  }

  const refreshPreviewRef = useRef(null);

  const stats = useMemo(() => textStats(source), [source]);
  const analysis = useMemo(() => analyzePlantUmlSource(source), [source]);
  const activeTemplate = templateMap.get(templateId) ?? templates[0] ?? null;
  const outputModeNote =
    outputFormat === "png"
      ? t(
          "PNG 更适合截图、工单附件与即时分享。",
          "PNG works better for screenshots, ticket attachments, and quick sharing.",
        )
      : t(
          "SVG 更适合检查连线细节，也更适合嵌入文档。",
          "SVG is better for inspecting connections and embedding in docs.",
        );
  const handleRefreshPreview = useCallback(() => {
    if (!analysis.canPreview) {
      toast(t("请先修正语法问题", "Fix syntax issues first"), "error");
      return;
    }

    setRenderSource(analysis.sourceForPreview);
    setPreviewNonce((current) => current + 1);
    setPreviewState("loading");
    setPreviewError("");
  }, [analysis.canPreview, analysis.sourceForPreview, toast, t]);

  useEffect(() => {
    refreshPreviewRef.current = handleRefreshPreview;
  }, [handleRefreshPreview]);

  useEffect(() => {
    if (!editorHostRef.current || editorViewRef.current) {
      return undefined;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: source,
        extensions: [
          basicSetup,
          keymap.of([
            indentWithTab,
            {
              key: "Mod-Enter",
              run: () => {
                if (refreshPreviewRef.current) {
                  refreshPreviewRef.current();
                }
                return true;
              },
            },
          ]),
          codeFolding(),
          plantUmlHighlightPlugin,
          PLANTUML_EDITOR_CODEMIRROR_THEME,
          EditorView.contentAttributes.of({
            "aria-label": language === "en" ? "PlantUML editor" : "PlantUML 编辑器",
            spellcheck: "false",
            autocorrect: "off",
            autocapitalize: "off",
          }),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged && !update.selectionSet) {
              return;
            }

            const nextValue = update.state.doc.toString();
            const selection = update.state.selection.main;

            if (update.docChanged) {
              setSource(nextValue);
            }

            editorSelectionRef.current = {
              start: selection.from,
              end: selection.to,
            };
          }),
        ],
      }),
      parent: editorHostRef.current,
    });

    editorViewRef.current = view;

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
  }, [language]);

  useEffect(() => {
    const fallbackTemplateId = templateMap.has(templateId) ? templateId : defaultTemplateId;
    if (fallbackTemplateId !== templateId) {
      setTemplateId(fallbackTemplateId);
    }

    const nextTemplateSource = templateMap.get(fallbackTemplateId)?.source ?? "";
    const currentDoc = editorViewRef.current ? editorViewRef.current.state.doc.toString() : source;
    if (currentDoc === templateSourceRef.current) {
      replaceDocument(nextTemplateSource);
    }
    templateSourceRef.current = nextTemplateSource;
  }, [defaultTemplateId, templateId, templateMap]);

  useEffect(() => {
    if (!analysis.canPreview) {
      setRenderSource("");
      setPreviewState(analysis.status === "idle" ? "idle" : "invalid");
      setPreviewError("");
      return undefined;
    }

    setPreviewState("loading");
    setPreviewError("");

    const timer = window.setTimeout(() => {
      setRenderSource(analysis.sourceForPreview);
      setPreviewNonce((current) => current + 1);
    }, 360);

    return () => window.clearTimeout(timer);
  }, [analysis.canPreview, analysis.sourceForPreview, analysis.status]);

  const previewUrl = useMemo(() => {
    if (!renderSource) {
      return "";
    }
    return `${buildPlantUmlPreviewUrl(renderSource, outputFormat)}?v=${previewNonce}`;
  }, [outputFormat, renderSource, previewNonce]);
  useEffect(() => {
    if (previewUrl && analysis.status === "valid" && previewUrl !== trackedPreviewUrlRef.current) {
      trackedPreviewUrlRef.current = previewUrl;
      trackToolEvent("tool_start", "plantuml-editor", language, "preview", outputFormat);
    }
  }, [previewUrl, analysis.status, language, outputFormat]);
  const hasPreviewImage = Boolean(previewUrl) && analysis.status === "valid" && previewState !== "error";
  const previewZoomStyle = useMemo(
    () => ({
      zoom: previewZoom / 100,
    }),
    [previewZoom],
  );

  const validationMeta = useMemo(() => {
    if (analysis.status === "idle") {
      return {
        tone: "default",
        label: t("等待输入", "Waiting for input"),
        detail: t(
          "输入单个 @start... / @end... PlantUML 图块后，这里会显示基础语法检查结果。",
          "Enter a single @start... / @end... PlantUML block to see basic syntax feedback here.",
        ),
      };
    }

    if (analysis.status === "valid") {
      return {
        tone: "success",
        label: t("基础检查通过", "Basic checks passed"),
        detail: analysis.hasDetachedContent
          ? t(
              "已识别首个完整图块。块外文本会被忽略，预览只渲染这一段 PlantUML。",
              "The first complete block was detected. Text outside the block is ignored and only that diagram is rendered.",
            )
          : t(
              `已识别 ${analysis.diagramType?.toUpperCase() ?? "UML"} 图块，预览会自动刷新。`,
              `Detected a ${analysis.diagramType?.toUpperCase() ?? "UML"} block. The preview refreshes automatically.`,
            ),
      };
    }

    const issueLocation = analysis.line
      ? t(`定位到第 ${analysis.line} 行。`, `Located near line ${analysis.line}.`)
      : "";

    const messages = {
      "missing-start": t(
        "未找到开始标记，请补上 @startuml 或其他 @start... 图块头。",
        "No start marker found. Add @startuml or another @start... block header.",
      ),
      "missing-end": t(
        "已找到开始标记，但缺少对应的 @end... 结束标记。",
        "A start marker was found, but the matching @end... marker is missing.",
      ),
      "multiple-diagrams": t(
        "当前编辑器一次只预览一个图块，请保留单个 @start... / @end... 结构。",
        "This editor previews one diagram block at a time. Keep only one @start... / @end... block.",
      ),
      "end-before-start": t(
        "结束标记出现在开始标记之前，请调整顺序。",
        "The end marker appears before the start marker. Reorder the block.",
      ),
      "mismatched-end": t(
        "开始和结束标记类型不一致，请检查 @start... 与 @end... 是否成对。",
        "The start and end marker types do not match. Make sure @start... and @end... are paired correctly.",
      ),
      "empty-body": t(
        "图块内没有可渲染内容，请至少保留一行 PlantUML 指令。",
        "The diagram body is empty. Add at least one PlantUML instruction line.",
      ),
    };

    return {
      tone: "warning",
      label: t("需要修正", "Needs attention"),
      detail: [messages[analysis.errorKey] ?? "", issueLocation].filter(Boolean).join(" "),
    };
  }, [analysis, language]);

  const previewMeta = useMemo(() => {
    if (analysis.status === "idle") {
      return {
        tone: "default",
        label: t("等待预览", "Preview pending"),
        detail: t(
          "输入有效 PlantUML 后会自动请求图像预览。",
          "A rendered preview will load automatically after the PlantUML block becomes valid.",
        ),
      };
    }

    if (analysis.status === "invalid") {
      return {
        tone: "warning",
        label: t("预览已暂停", "Preview paused"),
        detail: t(
          "基础语法检查未通过，右侧不会发起渲染请求。",
          "The basic syntax check failed, so rendering requests are paused.",
        ),
      };
    }

    if (previewState === "error") {
      return {
        tone: "warning",
        label: t("预览失败", "Preview failed"),
        detail:
          previewError ||
          t(
            "无法从 PlantUML Web Server 加载预览图像，请检查网络连接后重试。",
            "Unable to load the rendered preview from the PlantUML Web Server. Check your network and try again.",
          ),
      };
    }

    if (previewState === "ready") {
      return {
        tone: "success",
        label: t("预览已同步", "Preview ready"),
        detail: t(
          "预览图已根据当前图块更新，可直接检查布局与连线。",
          "The preview has been refreshed for the current block and is ready for review.",
        ),
      };
    }

    return {
      tone: "default",
      label: t("生成中", "Rendering"),
      detail: t(
        "正在请求官方 PlantUML 服务并生成预览图像。",
        "Requesting the official PlantUML service to render the preview image.",
      ),
    };
  }, [analysis.status, previewError, previewState, language]);

  useEffect(() => {
    if (!isFullscreenPreviewOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsFullscreenPreviewOpen(false);
      }
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreenPreviewOpen]);

  useEffect(() => {
    if (isFullscreenPreviewOpen && !hasPreviewImage) {
      setIsFullscreenPreviewOpen(false);
    }
  }, [hasPreviewImage, isFullscreenPreviewOpen]);

  function handleTemplateChange(event) {
    const nextTemplateId = event.target.value;
    const nextTemplate = templateMap.get(nextTemplateId);
    if (!nextTemplate) {
      return;
    }

    setTemplateId(nextTemplateId);
    replaceDocument(nextTemplate.source);
    templateSourceRef.current = nextTemplate.source;
    setPreviewError("");
  }

  function handleRestoreSample() {
    if (!activeTemplate) {
      return;
    }

    replaceDocument(activeTemplate.source);
    templateSourceRef.current = activeTemplate.source;
    toast(t("已恢复当前模板", "Current template restored"), "success");
  }

  function handleClear() {
    replaceDocument("");
    setRenderSource("");
    setPreviewState("idle");
    setPreviewError("");
    setIsFullscreenPreviewOpen(false);
  }

  function handleCopySource() {
    copyText(source)
      .then(() => { trackToolEvent("result_copy", "plantuml-editor", language, "copy", "source"); toast(t("已复制 PlantUML 源码", "PlantUML source copied"), "success"); })
      .catch(() => { trackToolEvent("tool_error", "plantuml-editor", language, "copy", "text", "copy_failed"); toast(t("复制失败", "Copy failed"), "error"); });
  }

  function handleCopyPreviewUrl() {
    if (!previewUrl) {
      toast(t("当前没有可复制的预览地址", "There is no preview URL to copy yet"), "error");
      return;
    }

    copyText(previewUrl)
      .then(() => { trackToolEvent("result_copy", "plantuml-editor", language, "copy", "preview_url"); toast(t("已复制预览地址", "Preview URL copied"), "success"); })
      .catch(() => { trackToolEvent("tool_error", "plantuml-editor", language, "copy", "text", "copy_failed"); toast(t("复制失败", "Copy failed"), "error"); });
  }

  function handleOpenPreview() {
    if (!previewUrl) {
      toast(t("当前没有可打开的预览", "There is no preview to open yet"), "error");
      return;
    }

    window.open(previewUrl, "_blank", "noopener,noreferrer");
  }

  function handleFormatChange(nextFormat) {
    const normalizedFormat = normalizePlantUmlOutputFormat(nextFormat);
    if (normalizedFormat === outputFormat) {
      return;
    }

    setOutputFormat(normalizedFormat);
    if (analysis.canPreview) {
      setPreviewState("loading");
      setPreviewError("");
    }
  }

  function handleOpenFullscreenPreview() {
    if (!hasPreviewImage) {
      toast(t("请等待预览图加载完成", "Wait for the preview image to finish loading"), "error");
      return;
    }

    setPreviewZoom(100);
    setIsFullscreenPreviewOpen(true);
  }

  function handlePreviewZoom(direction) {
    setPreviewZoom((current) => getNextPlantUmlZoomValue(current, direction));
  }

  return (
    <Card className="card--plantuml-tool">
      <CardContent className="tool-seo plantuml-tool">
        <div className="plantuml-tool__toolbar">
          <div className="plantuml-tool__toolbar-group">
            <Select
              className="plantuml-tool__template-select"
              value={templateId}
              onChange={handleTemplateChange}
              aria-label={t("选择模板", "Select template")}
            >
              {templates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.label}
                </option>
              ))}
            </Select>

            <div className="plantuml-tool__format-switch" role="tablist" aria-label={t("输出格式", "Output format")}>
              {["svg", "png"].map((format) => (
                <button
                  key={format}
                  type="button"
                  className={`plantuml-tool__format-button ${
                    outputFormat === format ? "plantuml-tool__format-button--active" : ""
                  }`.trim()}
                  onClick={() => handleFormatChange(format)}
                  aria-pressed={outputFormat === format}
                >
                  {format.toUpperCase()}
                </button>
              ))}
            </div>

            <Button className="plantuml-tool__render-button" onClick={handleRefreshPreview} disabled={!analysis.canPreview}>
              <Play size={14} />
              {t("Render", "Render")}
              <span className="plantuml-tool__shortcut">⌘↵</span>
            </Button>
          </div>

          <div className="plantuml-tool__toolbar-group plantuml-tool__toolbar-group--end">
            <Button
              variant="ghost"
              size="icon"
              className="plantuml-tool__icon-button"
              onClick={handleCopySource}
              disabled={!source}
              aria-label={t("复制源码", "Copy source")}
            >
              <Copy size={15} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="plantuml-tool__icon-button"
              onClick={handleOpenPreview}
              disabled={!previewUrl}
              aria-label={t("打开原始预览", "Open raw preview")}
            >
              <Download size={15} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="plantuml-tool__icon-button"
              onClick={handleClear}
              aria-label={t("清空编辑器", "Clear editor")}
            >
              <Trash2 size={15} />
            </Button>
          </div>
        </div>

        <div className="plantuml-tool__workspace">
          <section className="plantuml-tool__panel-card plantuml-tool__panel-card--editor">
            <div className="plantuml-tool__panel-top">
              <span className="plantuml-tool__panel-label">{t("PlantUML Code", "PlantUML Code")}</span>
              <span className="plantuml-tool__panel-meta">{t(`${stats.lines} 行`, `${stats.lines} lines`)}</span>
            </div>

            <div className="plantuml-tool__editor-container" ref={editorHostRef} />

            <div className="plantuml-tool__panel-bottom">
              <div className="plantuml-tool__status">
                <Badge tone={validationMeta.tone}>{validationMeta.label}</Badge>
                <span className="plantuml-tool__status-copy">{validationMeta.detail}</span>
              </div>

              <div className="button-row plantuml-tool__panel-actions">
                <Button variant="ghost" size="sm" onClick={handleRestoreSample}>
                  {t("恢复当前模板", "Restore template")}
                </Button>
                <Button variant="ghost" size="sm" onClick={handleCopySource} disabled={!source}>
                  <Copy size={14} />
                  {t("复制源码", "Copy source")}
                </Button>
              </div>
            </div>
          </section>

          <section className="plantuml-tool__panel-card plantuml-tool__panel-card--preview">
            <div className="plantuml-tool__panel-top">
              <span className="plantuml-tool__panel-label">{t("Preview", "Preview")}</span>
              <div className="plantuml-tool__preview-actions">
                <Button
                  variant="ghost"
                  size="sm"
                  className="plantuml-tool__copy-link"
                  onClick={handleCopyPreviewUrl}
                  disabled={!previewUrl}
                >
                  <Link2 size={14} />
                  {t("复制 URL", "Copy URL")}
                </Button>
                <button
                  type="button"
                  className="plantuml-tool__preview-action"
                  onClick={handleOpenFullscreenPreview}
                  disabled={!hasPreviewImage}
                  aria-label={t("全屏预览图形", "Open fullscreen preview")}
                  title={t("全屏预览图形", "Open fullscreen preview")}
                >
                  <Maximize2 size={14} />
                </button>
              </div>
            </div>

            <div className="plantuml-tool__preview-stage">
              {analysis.status === "idle" ? (
                <EmptyState
                  title={t("这里会显示图像预览", "Rendered preview will appear here")}
                  description={t(
                    "输入完整的 PlantUML 图块后，右侧会自动生成预览。",
                    "Once the PlantUML block is complete, the preview will appear here automatically.",
                  )}
                />
              ) : analysis.status === "invalid" ? (
                <EmptyState
                  title={t("先修正语法问题", "Fix syntax issues first")}
                  description={validationMeta.detail}
                />
              ) : previewState === "error" ? (
                <EmptyState
                  title={t("预览加载失败", "Preview failed to load")}
                  description={previewMeta.detail}
                />
              ) : (
                <div className="plantuml-tool__preview-surface">
                  {previewUrl ? (
                    <img
                      key={previewUrl}
                      className={`plantuml-tool__preview-image ${
                        previewState === "loading" ? "plantuml-tool__preview-image--loading" : ""
                      }`.trim()}
                      src={previewUrl}
                      alt={t("PlantUML 图预览", "PlantUML diagram preview")}
                      onLoad={() => {
                        trackToolEvent("preview_loaded", "plantuml-editor", language, "preview", outputFormat);
                        setPreviewState("ready");
                        setPreviewError("");
                      }}
                      onError={() => {
                        trackToolEvent("tool_error", "plantuml-editor", language, "preview", outputFormat, "render_failed");
                        setPreviewState("error");
                        setPreviewError(
                          t(
                            "无法从 PlantUML Web Server 加载图像，请稍后重试或检查网络连接。",
                            "Unable to load the rendered image from the PlantUML Web Server. Try again later or check your network connection.",
                          ),
                        );
                      }}
                    />
                  ) : null}
                </div>
              )}

              {analysis.status === "valid" && previewState === "loading" ? (
                <div className="plantuml-tool__preview-loading">
                  {t("正在生成预览...", "Rendering preview...")}
                </div>
              ) : null}
            </div>

            <div className="plantuml-tool__panel-bottom">
              <div className="plantuml-tool__status">
                <Badge tone={previewMeta.tone}>{previewMeta.label}</Badge>
                <span className="plantuml-tool__status-copy">{previewMeta.detail}</span>
              </div>
              <p className="plantuml-tool__preview-note">{outputModeNote}</p>
            </div>
          </section>
        </div>

        <section className="plantuml-tool__reference">
          <div className="plantuml-tool__reference-title">{t("Quick Reference", "Quick Reference")}</div>
          <div className="plantuml-tool__reference-grid">
            {PLANTUML_REFERENCE_ITEMS.map((item) => (
              <div className="plantuml-tool__reference-item" key={item.code}>
                <code>{item.code}</code>
                <span>{item.label[language] ?? item.label.zh}</span>
              </div>
            ))}
          </div>
        </section>

        {isFullscreenPreviewOpen && hasPreviewImage ? (
          <div
            className="plantuml-tool__fullscreen"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plantuml-fullscreen-title"
            onClick={() => setIsFullscreenPreviewOpen(false)}
          >
            <div className="plantuml-tool__fullscreen-panel" onClick={(event) => event.stopPropagation()}>
              <div className="plantuml-tool__fullscreen-bar">
                <div className="plantuml-tool__fullscreen-title">
                  <span id="plantuml-fullscreen-title">{t("全屏预览", "Fullscreen preview")}</span>
                  <small>{previewMeta.detail}</small>
                </div>
                <div className="plantuml-tool__fullscreen-controls">
                  <div className="plantuml-tool__zoom" aria-label={t("预览缩放", "Preview zoom")}>
                    <button
                      type="button"
                      className="plantuml-tool__zoom-button"
                      onClick={() => handlePreviewZoom(-1)}
                      disabled={previewZoom === PLANTUML_ZOOM_LEVELS[0]}
                      aria-label={t("缩小预览", "Zoom out")}
                    >
                      <ZoomOut size={14} />
                    </button>
                    <span className="plantuml-tool__zoom-value">{`${previewZoom}%`}</span>
                    <button
                      type="button"
                      className="plantuml-tool__zoom-button"
                      onClick={() => handlePreviewZoom(1)}
                      disabled={previewZoom === PLANTUML_ZOOM_LEVELS[PLANTUML_ZOOM_LEVELS.length - 1]}
                      aria-label={t("放大预览", "Zoom in")}
                    >
                      <ZoomIn size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="plantuml-tool__fullscreen-control"
                    onClick={() => setPreviewZoom(100)}
                    disabled={previewZoom === 100}
                    aria-label={t("重置缩放", "Reset zoom")}
                    title={t("重置缩放", "Reset zoom")}
                  >
                    <RotateCcw size={15} />
                  </button>
                  <button
                    type="button"
                    className="plantuml-tool__fullscreen-close"
                    onClick={() => setIsFullscreenPreviewOpen(false)}
                    aria-label={t("关闭全屏预览", "Close fullscreen preview")}
                    title={t("关闭全屏预览", "Close fullscreen preview")}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              <div className="plantuml-tool__fullscreen-stage">
                <div className="plantuml-tool__fullscreen-surface">
                  <img
                    className="plantuml-tool__fullscreen-image"
                    src={previewUrl}
                    alt={t("PlantUML 图全屏预览", "Fullscreen PlantUML diagram preview")}
                    style={previewZoomStyle}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : null}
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
  const [wordPdfFileName, setWordPdfFileName] = useState("");
  const [wordPdfHtml, setWordPdfHtml] = useState("");
  const [wordPdfText, setWordPdfText] = useState("");
  const [wordPdfMessages, setWordPdfMessages] = useState([]);
  const [wordPdfError, setWordPdfError] = useState("");
  const [wordPdfLoading, setWordPdfLoading] = useState(false);
  const [wordPdfLoaded, setWordPdfLoaded] = useState(false);
  const [wordPdfDragging, setWordPdfDragging] = useState(false);
  const markdownSeedRef = useRef(initialMarkdown);
  const markdownEditorHostRef = useRef(null);
  const markdownCmViewRef = useRef(null);
  const wordPdfInputRef = useRef(null);

  useEffect(() => {
    const nextSample = MARKDOWN_SAMPLES[language] ?? MARKDOWN_SAMPLES.zh;
    if (markdown === markdownSeedRef.current) {
      replaceMarkdownDocument(nextSample);
    }
    markdownSeedRef.current = nextSample;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const stats = useMemo(() => textStats(input), [input]);
  const previewHtml = useMemo(() => parseMarkdown(markdown), [markdown]);
  const wordPdfStats = useMemo(() => textStats(wordPdfText), [wordPdfText]);

  // ─── CodeMirror 初始化（Markdown 编辑器）─────────────────────────────────
  useEffect(() => {
    if (!markdownEditorHostRef.current || markdownCmViewRef.current) {
      return undefined;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: markdownSeedRef.current,
        extensions: [
          basicSetup,
          keymap.of([indentWithTab]),
          markdownLang(),
          syntaxHighlighting(MARKDOWN_EDITOR_HIGHLIGHT_STYLE),
          MARKDOWN_EDITOR_CODEMIRROR_THEME,
          EditorView.contentAttributes.of({
            "aria-label": language === "en" ? "Markdown editor" : "Markdown 编辑器",
            spellcheck: "true",
            autocorrect: "off",
            autocapitalize: "off",
          }),
          EditorView.updateListener.of((update) => {
            if (!update.docChanged) {
              return;
            }
            const nextValue = update.state.doc.toString();
            markdownSeedRef.current = nextValue;
            setMarkdown(nextValue);
          }),
        ],
      }),
      parent: markdownEditorHostRef.current,
    });

    markdownCmViewRef.current = view;

    return () => {
      view.destroy();
      markdownCmViewRef.current = null;
    };
  // 语言切换或模式切换时重建/同步编辑器实例
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, markdownMode]);

  const markdownModes = [
    { id: "edit", label: t("编辑", "Edit") },
    { id: "split", label: t("分栏", "Split") },
    { id: "preview", label: t("预览", "Preview") },
  ];

  const focusMarkdownEditor = (selectionStart, selectionEnd) => {
    window.requestAnimationFrame(() => {
      const view = markdownCmViewRef.current;
      if (!view) {
        return;
      }
      const docLength = view.state.doc.length;
      const safeStart = Math.max(0, Math.min(selectionStart, docLength));
      const safeEnd = Math.max(0, Math.min(selectionEnd, docLength));
      view.dispatch({
        selection: EditorSelection.range(safeStart, safeEnd),
        effects: EditorView.scrollIntoView(safeStart, { y: "nearest" }),
      });
      view.focus();
    });
  };

  function replaceMarkdownDocument(nextValue, selectionStart = 0, selectionEnd = 0) {
    markdownSeedRef.current = nextValue;
    const view = markdownCmViewRef.current;
    if (view) {
      const docLength = view.state.doc.length;
      view.dispatch({
        changes: { from: 0, to: docLength, insert: nextValue },
        selection: EditorSelection.range(
          Math.min(selectionStart, nextValue.length),
          Math.min(selectionEnd, nextValue.length),
        ),
      });
      view.focus();
    }
    setMarkdown(nextValue);
  }

  const updateMarkdownSelection = (transformer) => {
    const view = markdownCmViewRef.current;
    const currentValue = view ? view.state.doc.toString() : markdown;
    const sel = view ? view.state.selection.main : { from: currentValue.length, to: currentValue.length };
    const start = sel.from;
    const end = sel.to;
    const result = transformer(currentValue, start, end);

    if (!result) {
      return;
    }

    if (view) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: result.value },
        selection: EditorSelection.range(result.selectionStart, result.selectionEnd),
      });
      view.focus();
    }
    setMarkdown(result.value);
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
    replaceMarkdownDocument(sample);
    toast(t("已恢复示例内容", "Example restored"), "success");
  }

  function clearMarkdownEditor() {
    replaceMarkdownDocument("");
    toast(t("已清空 Markdown", "Markdown cleared"), "success");
  }

  function resetWordPdfState() {
    setWordPdfFileName("");
    setWordPdfHtml("");
    setWordPdfText("");
    setWordPdfMessages([]);
    setWordPdfError("");
    setWordPdfLoading(false);
    setWordPdfLoaded(false);
    setWordPdfDragging(false);
    if (wordPdfInputRef.current) {
      wordPdfInputRef.current.value = "";
    }
  }

  async function convertWordToPdfReadyHtml(file) {
    if (!file) {
      return;
    }

    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith(".doc")) {
      resetWordPdfState();
      const message = t(
        "暂不支持旧版 .doc 文件，请先在 Office 或 WPS 中另存为 .docx 后再转换。",
        "Legacy .doc files are not supported. Please resave the document as .docx first.",
      );
      setWordPdfError(message);
      toast(message, "error");
      return;
    }

    if (!lowerName.endsWith(".docx")) {
      resetWordPdfState();
      const message = t(
        "仅支持 .docx Word 文档。",
        "Only .docx Word documents are supported.",
      );
      setWordPdfError(message);
      toast(message, "error");
      return;
    }

    setWordPdfFileName(file.name);
    setWordPdfHtml("");
    setWordPdfText("");
    setWordPdfMessages([]);
    setWordPdfError("");
    setWordPdfLoading(true);
    setWordPdfLoaded(false);

    try {
      const mammothModule = await import("mammoth/mammoth.browser.js");
      const mammoth = mammothModule.default ?? mammothModule;
      const arrayBuffer = await file.arrayBuffer();
      const options = {
        convertImage: mammoth.images.imgElement((image) =>
          image.read("base64").then((imageBuffer) => ({
            src: `data:${image.contentType};base64,${imageBuffer}`,
          })),
        ),
      };
      const [htmlResult, rawTextResult] = await Promise.all([
        mammoth.convertToHtml({ arrayBuffer }, options),
        mammoth.extractRawText({ arrayBuffer }),
      ]);

      setWordPdfHtml((htmlResult.value ?? "").trim());
      setWordPdfText(rawTextResult.value ?? "");
      setWordPdfMessages(Array.isArray(htmlResult.messages) ? htmlResult.messages : []);
      setWordPdfLoaded(true);
      toast(t("文档已解析，可导出 PDF", "Document parsed and ready for PDF export"), "success");
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : t("Word 文档解析失败", "Failed to parse the Word document");
      setWordPdfError(message);
      toast(message, "error");
    } finally {
      setWordPdfLoading(false);
    }
  }

  function handleWordPdfFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    void convertWordToPdfReadyHtml(file);
  }

  function openWordPdfPicker() {
    if (wordPdfLoading) {
      return;
    }

    setWordPdfError("");

    const input = wordPdfInputRef.current;

    // 优先使用隐藏的 <input type="file"> 触发文件对话框。
    // 这比 showOpenFilePicker API 更可靠：input.click() 在用户手势的
    // 同步调用栈内执行，不存在 transient activation 过期问题。
    if (input) {
      try {
        input.click();
        return;
      } catch (_ignored) {
        // 极少数情况下 click 可能失败，继续走 fallback。
      }
    }

    // Fallback: 尝试 File System Access API（仅当 input 不可用时）
    if (typeof window.showOpenFilePicker === "function") {
      window
        .showOpenFilePicker({
          multiple: false,
          excludeAcceptAllOption: false,
          types: [
            {
              description: "Word Document",
              accept: {
                [WORD_PDF_MIME]: [".docx"],
              },
            },
          ],
        })
        .then(async ([handle]) => {
          if (handle) {
            const file = await handle.getFile();
            await convertWordToPdfReadyHtml(file);
          }
        })
        .catch((error) => {
          if (isUserCancelledPicker(error)) {
            return;
          }
          const pickerMessage = t(
            "当前环境阻止了文件选择器。请改用下方系统文件控件，或直接把 .docx 文件拖到上传区。",
            "This environment blocked the file picker. Use the native file input below or drag a .docx file into the upload area.",
          );
          setWordPdfError(pickerMessage);
          toast(pickerMessage, "error");
        });
      return;
    }

    // 所有方式都不可用
    const pickerMessage = t(
      "当前环境阻止了文件选择器。请直接把 .docx 文件拖到上传区。",
      "This environment blocked the file picker. Drag a .docx file into the upload area.",
    );
    setWordPdfError(pickerMessage);
    toast(pickerMessage, "error");
  }

  function preventWordPdfDragDefaults(event) {
    event.preventDefault();
    event.stopPropagation();
  }

  function handleWordPdfDragEnter(event) {
    preventWordPdfDragDefaults(event);
    if (!wordPdfLoading) {
      setWordPdfDragging(true);
    }
  }

  function handleWordPdfDragOver(event) {
    preventWordPdfDragDefaults(event);
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
    if (!wordPdfLoading) {
      setWordPdfDragging(true);
    }
  }

  function handleWordPdfDragLeave(event) {
    preventWordPdfDragDefaults(event);
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setWordPdfDragging(false);
    }
  }

  function handleWordPdfDrop(event) {
    preventWordPdfDragDefaults(event);
    setWordPdfDragging(false);
    if (wordPdfLoading) {
      return;
    }
    const file = event.dataTransfer?.files?.[0];
    if (!file) {
      return;
    }
    void convertWordToPdfReadyHtml(file);
  }

  function exportWordAsPdf() {
    if (!wordPdfLoaded || !wordPdfHtml) {
      toast(
        t("请先上传并解析 .docx 文件", "Upload and parse a .docx file first"),
        "error",
      );
      return;
    }

    const win = window.open("", "_blank");
    if (!win) {
      toast(t("无法打开打印窗口", "Unable to open print window"), "error");
      return;
    }

    const exportTitle = wordPdfFileName
      ? `${wordPdfFileName.replace(/\.[^.]+$/, "")}.pdf`
      : "word-export.pdf";

    win.document.write(buildWordPdfPrintDocument(exportTitle, wordPdfHtml));
    win.document.close();
    win.onafterprint = () => win.close();

    const triggerPrint = () => {
      win.focus();
      win.print();
    };

    const images = Array.from(win.document.images ?? []);
    if (!images.length) {
      window.setTimeout(triggerPrint, 120);
    } else {
      Promise.all(
        images.map(
          (image) =>
            new Promise((resolve) => {
              if (image.complete) {
                resolve();
                return;
              }
              image.addEventListener("load", resolve, { once: true });
              image.addEventListener("error", resolve, { once: true });
            }),
        ),
      ).finally(() => window.setTimeout(triggerPrint, 80));
    }

    toast(t("已打开打印窗口，可另存为 PDF", "Print window opened for PDF export"), "success");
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
      <Card className="workspace-card--compact">
        <CardContent className="tool-seo tool-seo--compact">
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
          <Field label={t("匹配结果", "Matches")}>
            <Textarea mono size="lg" value={output} readOnly />
          </Field>
        </CardContent>
      </Card>
    );
  }

  if (tool.id === "word-count") {
    return (
      <Card className="workspace-card--compact">
        <CardContent className="tool-seo tool-seo--compact">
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

  if (tool.id === "plantuml-editor") {
    return <PlantUmlWorkspace language={language} />;
  }

  if (tool.id === "mermaid-editor") {
    return <MermaidWorkspace language={language} title={tool.name[language]} />;
  }

  if (tool.id === "markdown" || tool.id === "markdown-to-pdf" || tool.id === "markdown-to-word") {
    return (
      <Card className="card--markdown-tool workspace-card--compact">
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
                <div
                  ref={markdownEditorHostRef}
                  className="markdown-tool__cm-host"
                  aria-label={t("Markdown 编辑器", "Markdown editor")}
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
    const hasRenderableWordDocument = wordPdfLoaded && Boolean(wordPdfHtml);

    return (
      <Card className="card--word-pdf-tool workspace-card--compact">
        <CardContent className="tool-seo word-pdf-tool">
          <div className="word-pdf-tool__badges">
            <Badge tone="success">{t("本地处理", "Local processing")}</Badge>
            <Badge tone="warning">{t("仅支持 .docx", "DOCX only")}</Badge>
          </div>

          <div className="word-pdf-tool__layout">
            <section className="word-pdf-tool__panel">
              <div className="field word-pdf-tool__upload-field">
                <span className="field__meta">
                  <span className="field__label">{t("上传 Word 文档", "Upload Word document")}</span>
                  <span className="field__hint">
                    {t(
                      "选择一个 .docx 文件，内容会在当前浏览器内解析，不会上传到服务器。",
                      "Choose a .docx file. It is parsed locally in your browser and not uploaded anywhere.",
                    )}
                  </span>
                </span>
                <div
                  className={`word-pdf-tool__upload ${
                    wordPdfDragging ? "word-pdf-tool__upload--dragging" : ""
                  }`.trim()}
                  onDragEnter={handleWordPdfDragEnter}
                  onDragOver={handleWordPdfDragOver}
                  onDragLeave={handleWordPdfDragLeave}
                  onDrop={handleWordPdfDrop}
                >
                  <Button type="button" className="word-pdf-tool__file-trigger" onClick={openWordPdfPicker}>
                    {wordPdfLoading ? t("解析中...", "Parsing...") : t("选择 .docx 文件", "Choose .docx file")}
                  </Button>
                  <span className="word-pdf-tool__upload-note">
                    {t("或将 .docx 文件拖到这里", "Or drag a .docx file here")}
                  </span>
                  <div className="word-pdf-tool__native-input-wrap">
                    <span className="word-pdf-tool__native-input-label">
                      {t("系统文件控件", "Native file control")}
                    </span>
                    <input
                      ref={wordPdfInputRef}
                      className="word-pdf-tool__native-input"
                      type="file"
                      accept={WORD_PDF_ACCEPT}
                      disabled={wordPdfLoading}
                      onChange={handleWordPdfFileChange}
                    />
                  </div>
                </div>
              </div>

              <div className="button-row word-pdf-tool__actions">
                <Button disabled={wordPdfLoading || !hasRenderableWordDocument} onClick={exportWordAsPdf}>
                  {wordPdfLoading ? t("解析中...", "Parsing...") : t("导出 PDF", "Export PDF")}
                </Button>
                <Button
                  variant="outline"
                  disabled={
                    wordPdfLoading &&
                    !wordPdfFileName &&
                    !wordPdfLoaded &&
                    !wordPdfHtml &&
                    !wordPdfError
                  }
                  onClick={resetWordPdfState}
                >
                  {t("清空", "Clear")}
                </Button>
              </div>

              {wordPdfFileName ? (
                <div className="word-pdf-tool__file-card">
                  <div className="word-pdf-tool__file-name">{wordPdfFileName}</div>
                  <div className="word-pdf-tool__file-status">
                    {wordPdfLoading
                      ? t("正在解析文档...", "Parsing document...")
                      : wordPdfError
                        ? wordPdfError
                        : hasRenderableWordDocument
                          ? t("文档已就绪，可打开打印窗口导出 PDF。", "Document ready. Open the print window to export PDF.")
                          : t("文档内容为空，暂时没有可预览内容。", "The document is empty, so there is nothing to preview yet.")}
                  </div>
                </div>
              ) : (
                <EmptyState
                  title={t("选择一个 .docx 文件", "Choose a .docx file")}
                  description={t(
                    "适合常见的现代 Word 文档；如果你手里是旧版 .doc，请先另存为 .docx。",
                    "Best for modern Word documents. If you have a legacy .doc file, resave it as .docx first.",
                  )}
                />
              )}

              {wordPdfLoaded ? (
                <StatGrid
                  items={[
                    { label: t("字符数", "Characters"), value: wordPdfStats.chars },
                    { label: t("单词数", "Words"), value: wordPdfStats.words },
                    { label: t("行数", "Lines"), value: wordPdfStats.lines },
                    { label: t("段落数", "Paragraphs"), value: wordPdfStats.paragraphs },
                  ]}
                />
              ) : null}

              {wordPdfMessages.length ? (
                <div className="word-pdf-tool__message-list">
                  {wordPdfMessages.map((message, index) => (
                    <div className="word-pdf-tool__message" key={`${message.type}-${index}`}>
                      <Badge tone={message.type === "warning" ? "warning" : "default"}>
                        {message.type === "warning" ? t("提示", "Warning") : message.type}
                      </Badge>
                      <span>{message.message}</span>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="subtle-note">
                {t(
                  "解析依赖浏览器端的 .docx 转 HTML 能力，复杂版式、批注或宏文档可能与原始排版略有差异。请只处理你信任的文件。",
                  "This feature relies on browser-side .docx to HTML conversion, so complex layouts, comments, or macro-heavy documents may differ slightly from the original. Only open documents you trust.",
                )}
              </div>
            </section>

            <section className="word-pdf-tool__panel">
              <div className="word-pdf-tool__panel-head">
                <span className="field__label">{t("文档预览", "Document preview")}</span>
                {hasRenderableWordDocument ? (
                  <span className="field__hint">
                    {t("确认内容后点击“导出 PDF”", 'Click "Export PDF" after checking the preview')}
                  </span>
                ) : null}
              </div>

              {wordPdfLoading ? (
                <EmptyState
                  title={t("正在解析文档", "Parsing document")}
                  description={t(
                    "正在提取正文、图片和基础结构，请稍候。",
                    "Extracting text, images, and basic structure. Please wait.",
                  )}
                />
              ) : wordPdfError ? (
                <EmptyState
                  title={t("解析失败", "Parsing failed")}
                  description={wordPdfError}
                />
              ) : hasRenderableWordDocument ? (
                <div className="result-block word-pdf-tool__preview">
                  <article
                    className="word-pdf-rendered"
                    dangerouslySetInnerHTML={{ __html: wordPdfHtml }}
                  />
                </div>
              ) : (
                <EmptyState
                  title={t("这里会显示 Word 预览", "Word preview will appear here")}
                  description={t(
                    "上传 .docx 文件后，即可在导出前检查标题、段落、表格和图片是否正常。",
                    "After you upload a .docx file, you can verify headings, paragraphs, tables, and images before exporting.",
                  )}
                />
              )}
            </section>
          </div>

          <div className="word-pdf-tool__notes">
            <h3>{t("使用说明", "How to use")}</h3>
            <ul>
              <li>
                {t(
                  "如果想得到最接近原稿的结果，优先处理结构清晰的 .docx 文档。",
                  "For the closest result, use cleanly structured .docx documents.",
                )}
              </li>
              <li>
                {t(
                  "点击“导出 PDF”后会打开浏览器打印窗口，再选择“另存为 PDF”。",
                  'Click "Export PDF" to open the browser print dialog, then choose "Save as PDF".',
                )}
              </li>
              <li>
                {t(
                  "旧版 .doc、启用宏的文档或极复杂排版建议直接在 Office / WPS 中导出。",
                  "For legacy .doc files, macro-enabled files, or very complex layouts, export directly from Office or WPS.",
                )}
              </li>
            </ul>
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
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact">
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
