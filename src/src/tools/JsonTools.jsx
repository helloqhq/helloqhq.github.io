import { trackToolEvent } from "../lib/analytics.js";
import { indentWithTab } from "@codemirror/commands";
import { json } from "@codemirror/lang-json";
import {
  codeFolding,
  foldAll,
  foldEffect,
  foldedRanges,
  unfoldAll,
  unfoldEffect,
} from "@codemirror/language";
import { EditorSelection, EditorState, RangeSetBuilder } from "@codemirror/state";
import { EditorView, GutterMarker, ViewPlugin, gutter, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  GitCompare,
  Trash2,
} from "lucide-react";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Select,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { STORAGE_KEYS } from "../lib/site";
import {
  readStorageItem,
  removeStorageItem,
  writeStorageItem,
} from "../lib/consent";
import {
  analyzeJsonInput,
  copyText,
  diffJsonValues,
  downloadTextFile,
  escapeJsonString,
  flattenJsonPaths,
  formatJson,
  formatMongoData,
  formatJsonDiffValue,
  jsonToCsv,
  jsonToGo,
  jsonToJava,
  jsonToPython,
  jsonToTypeScript,
  jsonToXml,
  jsonToYaml,
  minifyMongoData,
  minifyJson,
  readFileAsText,
  safeJsonParse,
  sortJsonValue,
  textToUnicode,
  unescapeJsonString,
  unicodeToText,
} from "../lib/tool-utils";
import { jsonToCSharp } from "../lib/json-csharp.js";
import "./local-tools.css";

const SAMPLE_JSON = `{
  "name": "U途工具",
  "category": "developer-tools",
  "active": true,
  "features": ["json", "text", "image"]
}`;

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1dG9vbC1kZW1vIiwicm9sZSI6InRlc3RlciIsInNjb3BlIjpbInJlYWQ6cHJvZmlsZSIsImRlYnVnOnRva2VuIl0sImV4cCI6MTg5MzQ1NjAwMH0.signature-demo";

const SAMPLE_MONGODB = `{
  _id: ObjectId("64f0c8d2ab91c8f1e2c50123"),
  profile: {
    name: "U途工具",
    createdAt: ISODate("2026-05-08T06:30:00.000Z"),
    quota: NumberLong("9007199254740993"),
    score: NumberDecimal("98.75"),
    active: true
  },
  tags: ["mongodb", "formatter"],
  binaryPreview: BinData(0, "SGVsbG8gTW9uZ29EQg=="),
  checkpoint: Timestamp(1715153400, 1),
  archivedAt: null,
  floor: MinKey(),
  ceiling: MaxKey()
}`;

const JSON_EDITOR_SAMPLE = `{
  "project": {
    "name": "U途工具",
    "version": 2,
    "owner": {
      "team": "platform",
      "active": true
    }
  },
  "features": [
    {
      "id": "json-editor",
      "status": "beta",
      "tags": ["json", "editor", "browser"]
    },
    {
      "id": "json-diff",
      "status": "stable",
      "tags": ["compare", "review"]
    }
  ],
  "meta": {
    "updatedAt": "2026-03-18T09:30:00Z",
    "locale": "zh-CN"
  }
}`;

const JSON_DIFF_LEFT_SAMPLE = `{
  "name": "John Doe",
  "address": {
    "street": "123 Main St",
    "zip": "10001"
  },
  "age": 30,
  "city": "New York",
  "hobbies": ["reading", "coding"]
}`;

const JSON_DIFF_RIGHT_SAMPLE = `{
  "name": "John Doe",
  "address": {
    "street": "456 Oak Ave",
    "zip": "94102"
  },
  "age": 31,
  "city": "San Francisco",
  "hobbies": ["reading", "gaming", "cooking"],
  "email": "john@example.com"
}`;

const CODEGEN_TOOL_IDS = ["json-java", "json-ts", "json-python", "json-go", "json-csharp"];
const SAMPLE_CSHARP = `{
  "orderId": 10086,
  "totalAmount": 199.5,
  "paid": true,
  "remark": null,
  "customer": { "id": 7, "name": "小林", "vip": true },
  "items": [
    { "sku": "A-01", "price": 99.5, "count": 1, "tags": ["new"] },
    { "sku": "B-02", "price": 100, "count": 2, "tags": [], "discount": 0.8 }
  ]
}`;
const MAX_PATH_RESULTS = 200;
const JSON_EDITOR_CODEMIRROR_SETUP = [...basicSetup.slice(0, 4), ...basicSetup.slice(5)];
function getJsonEditorFoldRange(state, lineStart) {
  const line = state.doc.lineAt(lineStart);
  const trimmed = line.text.trimEnd();
  const openChar = trimmed.at(-1);
  if (openChar !== "{" && openChar !== "[") {
    return null;
  }

  const closeChar = openChar === "{" ? "}" : "]";
  const doc = state.doc.toString();
  const openOffset = line.from + trimmed.length - 1;
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = openOffset; index < doc.length; index += 1) {
    const char = doc[index];

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (char === "\\") {
        escaped = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === openChar) {
      depth += 1;
      continue;
    }

    if (char === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return openOffset + 1 < index
          ? { from: openOffset + 1, to: index }
          : null;
      }
    }
  }

  return null;
}

function getJsonEditorFoldedRange(state, lineStart) {
  const line = state.doc.lineAt(lineStart);
  let match = null;
  foldedRanges(state).between(line.from, line.to, (from, to) => {
    if (!match) {
      match = { from, to };
    }
  });
  return match;
}

class JsonEditorFoldMarker extends GutterMarker {
  constructor(open) {
    super();
    this.open = open;
  }

  eq(other) {
    return this.open === other.open;
  }

  toDOM() {
    const span = document.createElement("span");
    span.textContent = this.open ? "⌄" : "›";
    return span;
  }
}

const JSON_EDITOR_OPEN_FOLD_MARKER = new JsonEditorFoldMarker(true);
const JSON_EDITOR_CLOSED_FOLD_MARKER = new JsonEditorFoldMarker(false);
const JSON_EDITOR_FOLD_GUTTER_PLUGIN = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.markers = this.buildMarkers(view);
    }

    update(update) {
      if (
        update.docChanged ||
        update.viewportChanged ||
        update.startState !== update.state
      ) {
        this.markers = this.buildMarkers(update.view);
      }
    }

    buildMarkers(view) {
      const builder = new RangeSetBuilder();

      for (const block of view.viewportLineBlocks) {
        const line = view.state.doc.lineAt(block.from);
        const folded = getJsonEditorFoldedRange(view.state, line.from);
        const foldable = getJsonEditorFoldRange(view.state, line.from);
        const marker = folded
          ? JSON_EDITOR_CLOSED_FOLD_MARKER
          : foldable
            ? JSON_EDITOR_OPEN_FOLD_MARKER
            : null;

        if (marker) {
          builder.add(line.from, line.from, marker);
        }
      }

      return builder.finish();
    }
  },
);
const JSON_EDITOR_FOLD_GUTTER = [
  JSON_EDITOR_FOLD_GUTTER_PLUGIN,
  gutter({
    class: "cm-foldGutter",
    markers(view) {
      return view.plugin(JSON_EDITOR_FOLD_GUTTER_PLUGIN)?.markers;
    },
    initialSpacer() {
      return JSON_EDITOR_CLOSED_FOLD_MARKER;
    },
    domEventHandlers: {
      click: (view, line) => {
        const folded = getJsonEditorFoldedRange(view.state, line.from);
        if (folded) {
          view.dispatch({ effects: unfoldEffect.of(folded) });
          return true;
        }

        const range = getJsonEditorFoldRange(view.state, line.from);
        if (range) {
          view.dispatch({ effects: foldEffect.of(range) });
          return true;
        }

        return false;
      },
    },
  }),
];
const JSON_EDITOR_CODEMIRROR_THEME = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "0.875rem",
    backgroundColor: "transparent",
  },
  ".cm-scroller": {
    minHeight: "520px",
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.6",
  },
  ".cm-content": {
    minHeight: "520px",
    padding: "12px 14px",
    caretColor: "var(--text)",
  },
  ".cm-line": {
    padding: "0",
  },
  ".cm-focused": {
    outline: "none",
  },
  ".cm-gutters": {
    minWidth: "74px",
    padding: "0",
    borderRight: "1px solid rgba(0, 0, 0, 0.08)",
    backgroundColor: "#eef0f3",
    color: "#99a1af",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    minWidth: "44px",
    padding: "0 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  ".cm-foldGutter .cm-gutterElement": {
    minWidth: "18px",
    padding: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "rgba(37, 99, 235, 0.12)",
    color: "#1447e6",
  },
  ".cm-foldPlaceholder": {
    border: "1px solid #dbeafe",
    borderRadius: "999px",
    padding: "0 8px",
    backgroundColor: "#ffffff",
    color: "#1447e6",
    fontFamily: "var(--font-sans)",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--text)",
  },
  ".cm-selectionBackground": {
    backgroundColor: "rgba(37, 99, 235, 0.15)",
  },
});

const JSON_OUTPUT_CODEMIRROR_THEME = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "0.875rem",
    color: "var(--text)",
    backgroundColor: "transparent",
  },
  ".cm-scroller": {
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.65",
  },
  ".cm-content": {
    minHeight: "100%",
    padding: "14px 16px",
    caretColor: "var(--text)",
  },
  ".cm-line": {
    padding: "0",
  },
  ".cm-gutters": {
    minWidth: "72px",
    padding: "0",
    borderRight: "1px solid var(--border)",
    backgroundColor: "var(--surface-soft)",
    color: "var(--text-faint)",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    minWidth: "42px",
    padding: "0 10px",
    textAlign: "right",
  },
  ".cm-foldGutter .cm-gutterElement": {
    minWidth: "24px",
    padding: "0",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  ".cm-foldPlaceholder": {
    padding: "0 6px",
    border: "1px solid var(--border)",
    borderRadius: "4px",
    backgroundColor: "var(--surface)",
    color: "var(--text-muted)",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--text)",
  },
  ".cm-selectionBackground": {
    backgroundColor: "rgba(37, 99, 235, 0.15)",
  },
});

function JsonOutputViewer({ value, language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const hostRef = useRef(null);
  const viewRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          JSON_EDITOR_CODEMIRROR_SETUP,
          json(),
          codeFolding(),
          JSON_EDITOR_FOLD_GUTTER,
          JSON_OUTPUT_CODEMIRROR_THEME,
          EditorState.readOnly.of(true),
          EditorView.contentAttributes.of({
            role: "textbox",
            "aria-label": t("JSON 输出结果", "JSON output"),
            "aria-multiline": "true",
            "aria-readonly": "true",
            spellcheck: "false",
          }),
        ],
      }),
      parent: host,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [language, value]);

  function handleFoldAll() {
    if (viewRef.current) {
      foldAll(viewRef.current);
    }
  }

  function handleUnfoldAll() {
    if (viewRef.current) {
      unfoldAll(viewRef.current);
    }
  }

  return (
    <div
      className="json-output-viewer"
      role="region"
      aria-label={t("可折叠的 JSON 输出", "Collapsible JSON output")}
    >
      <div className="json-output-viewer__toolbar">
        <span className="json-output-viewer__hint">
          {t(
            "点击节点左侧箭头折叠或展开。",
            "Use the arrows beside a node to fold or unfold it.",
          )}
        </span>
        <div className="json-output-viewer__actions">
          <Button variant="outline" size="sm" onClick={handleFoldAll}>
            {t("全部折叠", "Collapse all")}
          </Button>
          <Button variant="outline" size="sm" onClick={handleUnfoldAll}>
            {t("全部展开", "Expand all")}
          </Button>
        </div>
      </div>
      <div ref={hostRef} className="json-output-viewer__editor" />
    </div>
  );
}

const EMPTY_DIFF_RESULT = () => ({
  rows: [],
  counts: {
    added: 0,
    deleted: 0,
    modified: 0,
    same: 0,
    total: 0,
  },
});

function buildJsonDiffResult(leftInput, rightInput, mode) {
  return diffJsonValues(safeJsonParse(leftInput), safeJsonParse(rightInput), {
    sortKeys: mode === "sort",
  });
}

function getStoredJsonEditorDraft() {
  return readStorageItem(STORAGE_KEYS.jsonEditorDraft);
}

function getInitialJsonToolInput(toolId) {
  if (toolId === "jwt") {
    return SAMPLE_JWT;
  }
  if (toolId === "mongodb-formatter") {
    return SAMPLE_MONGODB;
  }
  if (toolId === "json-csharp") {
    return SAMPLE_CSHARP;
  }
  return SAMPLE_JSON;
}

function getInitialJsonEditorInput() {
  return getStoredJsonEditorDraft() ?? JSON_EDITOR_SAMPLE;
}

function formatPreviewValue(value) {
  if (typeof value === "string") {
    return JSON.stringify(value, null, 2);
  }

  const formatted = JSON.stringify(value, null, 2);
  return formatted ?? String(value);
}

function getLineColumnFromOffset(input, offset) {
  const safeOffset = Math.max(0, Math.min(Number(offset) || 0, input.length));
  let line = 1;
  let column = 1;

  for (let index = 0; index < safeOffset; index += 1) {
    if (input[index] === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return { line, column };
}

function JsonDiffWorkspace({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const [leftInput, setLeftInput] = useState(JSON_DIFF_LEFT_SAMPLE);
  const [rightInput, setRightInput] = useState(JSON_DIFF_RIGHT_SAMPLE);
  const [mode, setMode] = useState("sort");
  const [showAll, setShowAll] = useState(false);
  const [hasCompared, setHasCompared] = useState(true);
  const [diffResult, setDiffResult] = useState(() =>
    buildJsonDiffResult(JSON_DIFF_LEFT_SAMPLE, JSON_DIFF_RIGHT_SAMPLE, "sort"),
  );

  const visibleRows = useMemo(
    () =>
      showAll
        ? diffResult.rows
        : diffResult.rows.filter((row) => row.status !== "same"),
    [diffResult.rows, showAll],
  );

  const modeMeta = {
    direct: {
      label: t("直接对比", "Direct Compare"),
      note: t(
        "按原始 JSON 结构直接对比，键顺序变化也会被视为差异。",
        "Compare raw JSON structures directly, including key order differences.",
      ),
      icon: GitCompare,
    },
    sort: {
      label: t("排序后对比", "Sort & Compare"),
      note: t(
        "对比前先按键名排序，忽略对象键顺序差异。",
        "Sort keys before comparing, ignoring key order differences.",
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
    setDiffResult(EMPTY_DIFF_RESULT());
    setHasCompared(false);
    setShowAll(false);
  }

  function handleCompare(
    nextLeft = leftInput,
    nextRight = rightInput,
    nextMode = mode,
  ) {
    try {
      const result = buildJsonDiffResult(nextLeft, nextRight, nextMode);
      setDiffResult(result);
      setHasCompared(true);
      toast(t("JSON 对比完成", "JSON comparison completed"), "success");
    } catch (error) {
      toast(
        error.message || t("请输入有效的 JSON", "Please enter valid JSON"),
        "error",
      );
    }
  }

  function handleFormat(side) {
    try {
      const nextLeft = side === "left" ? formatJson(leftInput, 2) : leftInput;
      const nextRight =
        side === "right" ? formatJson(rightInput, 2) : rightInput;
      setLeftInput(nextLeft);
      setRightInput(nextRight);

      if (hasCompared) {
        setDiffResult(buildJsonDiffResult(nextLeft, nextRight, mode));
      } else {
        setDiffResult(EMPTY_DIFF_RESULT());
      }

      toast(t("JSON 已格式化", "JSON formatted"), "success");
    } catch (error) {
      toast(
        error.message || t("JSON 格式化失败", "Unable to format JSON"),
        "error",
      );
    }
  }

  function handleSwap() {
    const nextLeft = rightInput;
    const nextRight = leftInput;
    setLeftInput(nextLeft);
    setRightInput(nextRight);
    setShowAll(false);

    if (hasCompared) {
      setDiffResult(buildJsonDiffResult(nextLeft, nextRight, mode));
    } else {
      setDiffResult(EMPTY_DIFF_RESULT());
    }

    toast(t("已交换左右 JSON", "Swapped left and right JSON"), "success");
  }

  function handleExample() {
    setLeftInput(JSON_DIFF_LEFT_SAMPLE);
    setRightInput(JSON_DIFF_RIGHT_SAMPLE);
    setShowAll(false);
    setHasCompared(true);
    setDiffResult(
      buildJsonDiffResult(JSON_DIFF_LEFT_SAMPLE, JSON_DIFF_RIGHT_SAMPLE, mode),
    );
    toast(t("已填充示例数据", "Example data loaded"), "success");
  }

  function handleClear() {
    setLeftInput("");
    setRightInput("");
    resetDiffState();
  }

  function handleInputChange(side, value) {
    if (side === "left") {
      setLeftInput(value);
    } else {
      setRightInput(value);
    }
    resetDiffState();
  }

  function handleCopyDiff() {
    if (!visibleRows.length) {
      return;
    }

    const header = [
      t("状态", "Status"),
      t("路径", "Path"),
      t("旧值", "Old Value"),
      t("新值", "New Value"),
    ].join("\t");
    const content = visibleRows
      .map((row) =>
        [
          statusMeta[row.status].label,
          row.path,
          formatJsonDiffValue(row.leftValue),
          formatJsonDiffValue(row.rightValue),
        ].join("\t"),
      )
      .join("\n");

    copyText(`${header}\n${content}`)
      .then(() => toast(t("Diff 已复制", "Diff copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  const ActiveModeIcon = modeMeta[mode].icon;

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact json-diff">
        <section className="json-diff__mode-bar">
          <span className="json-diff__mode-label">
            {t("对比模式：", "Compare Mode:")}
          </span>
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
              <span className="json-diff__editor-title">
                {t("左侧 JSON", "Left JSON")}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFormat("left")}
              >
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={leftInput}
              onChange={(event) =>
                handleInputChange("left", event.target.value)
              }
              placeholder={t(
                "请输入 JSON 数据...",
                "Please enter JSON data...",
              )}
            />
          </section>

          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">
                {t("右侧 JSON", "Right JSON")}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleFormat("right")}
              >
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={rightInput}
              onChange={(event) =>
                handleInputChange("right", event.target.value)
              }
              placeholder={t(
                "请输入 JSON 数据...",
                "Please enter JSON data...",
              )}
            />
          </section>
        </div>

        <div className="json-diff__toolbar">
          <Button
            className="json-diff__compare-button"
            onClick={() => handleCompare()}
          >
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
              {showAll
                ? t("隐藏相同项", "Hide Same")
                : t("显示全部", "Show All")}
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

        <div className="json-diff__table-shell">
          {hasCompared ? (
            visibleRows.length ? (
              <div className="json-diff__table-scroll">
                <table className="json-diff__table">
                  <thead>
                    <tr>
                      <th>{t("状态", "Status")}</th>
                      <th>{t("路径", "Path")}</th>
                      <th>{t("旧值", "Old Value")}</th>
                      <th>{t("新值", "New Value")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRows.map((row) => {
                      const leftValue = formatJsonDiffValue(row.leftValue);
                      const rightValue = formatJsonDiffValue(row.rightValue);

                      return (
                        <tr
                          key={row.id}
                          className={`json-diff__row json-diff__row--${row.status}`}
                        >
                          <td>
                            <span
                              className={`json-diff__status-pill json-diff__status-pill--${row.status}`}
                            >
                              {statusMeta[row.status].symbol}
                            </span>
                          </td>
                          <td className="json-diff__path-cell" title={row.path}>
                            {row.path}
                          </td>
                          <td
                            className="json-diff__value-cell json-diff__value-cell--old"
                            title={leftValue}
                          >
                            {leftValue}
                          </td>
                          <td
                            className="json-diff__value-cell json-diff__value-cell--new"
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
                  ? t(
                      "当前没有可显示的对比结果。",
                      "There are no comparison rows to display.",
                    )
                  : t(
                      "未发现差异，点击“显示全部”查看相同项。",
                      "No differences found. Turn on Show All to inspect matching rows.",
                    )}
              </div>
            )
          ) : (
            <div className="json-diff__empty">
              {t(
                "填写左右 JSON 后点击上方按钮开始对比。",
                "Enter JSON on both sides and run the comparison.",
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function JsonEditorWorkspace({ language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const fileInputRef = useRef(null);
  const editorHostRef = useRef(null);
  const editorViewRef = useRef(null);
  const editorSelectionRef = useRef({ start: 0, end: 0 });
  const initialDraftRef = useRef(getStoredJsonEditorDraft());
  const [input, setInput] = useState(
    () => initialDraftRef.current ?? JSON_EDITOR_SAMPLE,
  );
  const [analysis, setAnalysis] = useState(() =>
    analyzeJsonInput(initialDraftRef.current ?? JSON_EDITOR_SAMPLE),
  );
  const [draftEnabled, setDraftEnabled] = useState(
    () => initialDraftRef.current !== null,
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pathQuery, setPathQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState("$");
  const [quickInsertExpanded, setQuickInsertExpanded] = useState(false);
  const [cursorMeta, setCursorMeta] = useState({
    start: 0,
    end: 0,
    line: 1,
    column: 1,
  });

  useEffect(() => {
    if (!editorHostRef.current || editorViewRef.current) {
      return undefined;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: input,
        extensions: [
          JSON_EDITOR_CODEMIRROR_SETUP,
          keymap.of([indentWithTab]),
          json(),
          codeFolding(),
          JSON_EDITOR_FOLD_GUTTER,
          JSON_EDITOR_CODEMIRROR_THEME,
          EditorView.contentAttributes.of({
            "aria-label": language === "en" ? "JSON editor" : "JSON 编辑器",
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
              setInput(nextValue);
              setDraftEnabled(true);
              setIsAnalyzing(true);
            }

            editorSelectionRef.current = {
              start: selection.from,
              end: selection.to,
            };
            setCursorMeta({
              start: selection.from,
              end: selection.to,
              ...getLineColumnFromOffset(nextValue, selection.from),
            });
          }),
        ],
      }),
      parent: editorHostRef.current,
    });

    editorViewRef.current = view;

    const selection = view.state.selection.main;
    editorSelectionRef.current = {
      start: selection.from,
      end: selection.to,
    };
    setCursorMeta({
      start: selection.from,
      end: selection.to,
      ...getLineColumnFromOffset(view.state.doc.toString(), selection.from),
    });

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
  }, [language]);

  useEffect(() => {
    if (!isAnalyzing) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setAnalysis(analyzeJsonInput(input));
      setIsAnalyzing(false);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [input, isAnalyzing]);

  useEffect(() => {
    if (typeof window === "undefined" || !draftEnabled) {
      return;
    }

    if (input) {
      const persisted = writeStorageItem(STORAGE_KEYS.jsonEditorDraft, input);
      if (!persisted) {
        setDraftEnabled(false);
      }
    } else {
      removeStorageItem(STORAGE_KEYS.jsonEditorDraft);
    }
  }, [draftEnabled, input]);

  const pathNodes = useMemo(
    () => (analysis.valid ? flattenJsonPaths(analysis.parsed) : []),
    [analysis],
  );

  const filteredNodes = useMemo(() => {
    if (!pathNodes.length) {
      return [];
    }

    const keyword = pathQuery.trim().toLowerCase();
    const matches = keyword
      ? pathNodes.filter((node) => {
          const haystacks = [
            node.path,
            node.key,
            node.type,
            node.preview,
            node.valueSnippet,
          ]
            .filter(Boolean)
            .map((value) => String(value).toLowerCase());
          return haystacks.some((value) => value.includes(keyword));
        })
      : pathNodes;

    return matches.slice(0, MAX_PATH_RESULTS);
  }, [pathNodes, pathQuery]);

  useEffect(() => {
    if (!filteredNodes.length) {
      if (selectedPath !== null) {
        setSelectedPath(null);
      }
      return;
    }

    if (!filteredNodes.some((node) => node.path === selectedPath)) {
      setSelectedPath(filteredNodes[0].path);
    }
  }, [filteredNodes, selectedPath]);

  const selectedNode = useMemo(() => {
    if (!selectedPath) {
      return filteredNodes[0] || null;
    }

    return (
      pathNodes.find((node) => node.path === selectedPath) ||
      filteredNodes.find((node) => node.path === selectedPath) ||
      filteredNodes[0] ||
      null
    );
  }, [filteredNodes, pathNodes, selectedPath]);

  const canTransform = !isAnalyzing && analysis.valid;
  const canBrowsePaths = analysis.valid;
  const validationState = !input.trim()
    ? "idle"
    : isAnalyzing
      ? "pending"
      : analysis.valid
        ? "valid"
        : "invalid";

  const validationLabel =
    validationState === "idle"
      ? t("等待输入", "Waiting for input")
      : validationState === "pending"
        ? t("正在分析", "Analyzing")
        : validationState === "valid"
          ? t("JSON 有效", "JSON valid")
          : t("JSON 无效", "Invalid JSON");

  const validationMeta =
    validationState === "valid"
      ? t(
          "解析成功，可进行格式化、排序和路径检索。",
          "Parsed successfully. Formatting and path search are ready.",
        )
      : validationState === "pending"
        ? t(
            "输入已变更，250ms 后自动重新校验。",
            "Input changed. Validation refreshes after 250ms.",
          )
        : validationState === "invalid"
          ? t(
              "当前文本不是有效 JSON，可继续编辑或手动校验。",
              "The current text is not valid JSON yet. Keep editing or run validation.",
            )
          : t(
              "粘贴 JSON 后会自动解锁路径搜索和节点预览。",
              "Paste JSON to unlock path search and node preview.",
            );

  function syncCursorPosition(source, start = 0, end = start) {
    editorSelectionRef.current = { start, end };
    setCursorMeta({
      start,
      end,
      ...getLineColumnFromOffset(source, start),
    });
  }

  function restoreEditorFocus(view) {
    if (!view) {
      return;
    }

    view.focus();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        if (editorViewRef.current === view) {
          view.focus();
        }
      });
    }
  }

  function getEditorDocument() {
    const view = editorViewRef.current;
    return view ? view.state.doc.toString() : input;
  }

  function getEditorSelection() {
    const view = editorViewRef.current;
    if (view) {
      const editorHasFocus =
        typeof document !== "undefined" &&
        document.activeElement?.closest(".cm-editor");
      const selection = editorHasFocus
        ? view.state.selection.main
        : {
            from: editorSelectionRef.current.start,
            to: editorSelectionRef.current.end,
          };
      return {
        start: selection.from,
        end: selection.to,
        doc: view.state.doc.toString(),
      };
    }

    return {
      start: cursorMeta.start,
      end: cursorMeta.end,
      doc: input,
    };
  }

  function replaceDocument(
    nextValue,
    {
      selectionStart = 0,
      selectionEnd = selectionStart,
      immediate = false,
      focus = true,
    } = {},
  ) {
    const safeSelectionStart = Math.max(
      0,
      Math.min(selectionStart, nextValue.length),
    );
    const safeSelectionEnd = Math.max(
      0,
      Math.min(selectionEnd, nextValue.length),
    );
    const view = editorViewRef.current;

    if (view) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: nextValue },
        selection: EditorSelection.range(safeSelectionStart, safeSelectionEnd),
        effects: EditorView.scrollIntoView(safeSelectionStart, { y: "center" }),
      });

      if (focus) {
        restoreEditorFocus(view);
      }
    } else {
      setInput(nextValue);
      syncCursorPosition(nextValue, safeSelectionStart, safeSelectionEnd);
      if (!immediate) {
        setIsAnalyzing(true);
      }
    }

    if (immediate) {
      setAnalysis(analyzeJsonInput(nextValue));
      setIsAnalyzing(false);
    }
  }

  function replaceSelection(
    insert,
    {
      selectionStartOffset,
      selectionEndOffset = selectionStartOffset,
      focus = true,
    } = {},
  ) {
    const { start, end, doc } = getEditorSelection();
    const nextSelectionStart =
      start +
      (selectionStartOffset === undefined
        ? insert.length
        : selectionStartOffset);
    const nextSelectionEnd =
      start +
      (selectionEndOffset === undefined
        ? nextSelectionStart
        : selectionEndOffset);
    const view = editorViewRef.current;

    if (view) {
      view.dispatch({
        changes: { from: start, to: end, insert },
        selection: EditorSelection.range(nextSelectionStart, nextSelectionEnd),
        effects: EditorView.scrollIntoView(nextSelectionStart, { y: "center" }),
      });

      if (focus) {
        restoreEditorFocus(view);
      }
      return;
    }

    const nextValue = `${doc.slice(0, start)}${insert}${doc.slice(end)}`;
    setInput(nextValue);
    setDraftEnabled(true);
    setIsAnalyzing(true);
    syncCursorPosition(nextValue, nextSelectionStart, nextSelectionEnd);
  }

  function handleTransform(action, successMessage) {
    try {
      const { start, end, doc } = getEditorSelection();
      const nextValue = action(doc);
      setDraftEnabled(true);
      replaceDocument(nextValue, {
        immediate: true,
        selectionStart: Math.min(start, nextValue.length),
        selectionEnd: Math.min(end, nextValue.length),
      });
      toast(successMessage, "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleValidate() {
    const currentValue = getEditorDocument();
    const result = analyzeJsonInput(currentValue);
    setAnalysis(result);
    setIsAnalyzing(false);

    if (!currentValue.trim()) {
      toast(t("请输入 JSON 后再校验", "Enter JSON before validating"), "error");
      return;
    }

    if (result.valid) {
      toast(t("JSON 校验通过", "JSON is valid"), "success");
      return;
    }

    const detail =
      result.line && result.column
        ? t(
            `第 ${result.line} 行，第 ${result.column} 列`,
            `Line ${result.line}, column ${result.column}`,
          )
        : result.message;
    if (result.position !== null) {
      jumpToOffset(result.position);
    }
    toast(
      `${t("JSON 校验失败", "JSON validation failed")}: ${detail}`,
      "error",
    );
  }

  function handleLoadExample() {
    setDraftEnabled(true);
    replaceDocument(JSON_EDITOR_SAMPLE, { immediate: true });
    setPathQuery("");
    setSelectedPath("$");
    syncCursorPosition(JSON_EDITOR_SAMPLE, 0, 0);
    toast(t("已加载示例 JSON", "Example JSON loaded"), "success");
  }

  function handleCopyInput() {
    copyText(getEditorDocument())
      .then(() =>
        toast(t("已复制当前内容", "Current content copied"), "success"),
      )
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleDownloadInput() {
    downloadTextFile(
      "json-editor.json",
      getEditorDocument(),
      "text/plain;charset=utf-8",
    );
    toast(t("当前内容已下载", "Current content downloaded"), "success");
  }

  function handleClear() {
    if (typeof window !== "undefined") {
      removeStorageItem(STORAGE_KEYS.jsonEditorDraft);
    }
    setDraftEnabled(false);
    setPathQuery("");
    setSelectedPath("$");
    replaceDocument("", { immediate: true });
    syncCursorPosition("", 0, 0);
    toast(t("编辑器已清空", "Editor cleared"), "success");
  }

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    try {
      const fileText = await readFileAsText(file);
      setDraftEnabled(true);
      replaceDocument(fileText, { immediate: true });
      setPathQuery("");
      setSelectedPath("$");
      syncCursorPosition(fileText, 0, 0);
      toast(t("JSON 文件已导入", "JSON file imported"), "success");
    } catch (error) {
      toast(error.message || t("文件读取失败", "Unable to read file"), "error");
    }
  }

  function handleSelectNode(node) {
    setSelectedPath(node.path);
    copyText(node.path)
      .then(() => toast(t("路径已复制", "Path copied"), "success"))
      .catch(() => toast(t("路径复制失败", "Unable to copy path"), "error"));
  }

  function preventToolbarFocus(event) {
    event.preventDefault();
  }

  function insertSnippet(
    snippet,
    { selectionStartOffset, selectionEndOffset = selectionStartOffset } = {},
  ) {
    setDraftEnabled(true);
    replaceSelection(snippet, { selectionStartOffset, selectionEndOffset });
  }

  function handleInsertKeyValue() {
    const { start, end, doc } = getEditorSelection();
    const selectedText = doc.slice(start, end);
    const snippet = selectedText ? `"key": ${selectedText}` : `"key": ""`;
    insertSnippet(snippet, { selectionStartOffset: 1, selectionEndOffset: 4 });
  }

  function jumpToOffset(offset) {
    const view = editorViewRef.current;
    const doc = view ? view.state.doc.toString() : input;
    const safeOffset = Math.max(0, Math.min(Number(offset) || 0, doc.length));

    if (view) {
      view.dispatch({
        selection: EditorSelection.range(safeOffset, safeOffset),
        effects: EditorView.scrollIntoView(safeOffset, { y: "center" }),
      });
      view.focus();
    }

    syncCursorPosition(doc, safeOffset, safeOffset);
  }

  const cursorLabel = t(
    `第 ${cursorMeta.line} 行，第 ${cursorMeta.column} 列`,
    `Line ${cursorMeta.line}, column ${cursorMeta.column}`,
  );

  const errorLocationLabel =
    validationState === "invalid" && analysis.line && analysis.column
      ? t(
          `第 ${analysis.line} 行，第 ${analysis.column} 列`,
          `Line ${analysis.line}, column ${analysis.column}`,
        )
      : null;
  const quickInsertActions = [
    {
      key: "key-value",
      label: t("键值对", "Key/Value"),
      action: handleInsertKeyValue,
    },
    {
      key: "string",
      label: t("字符串", "String"),
      action: () => insertSnippet('""', { selectionStartOffset: 1 }),
    },
    {
      key: "object",
      label: t("对象", "Object"),
      action: () => insertSnippet("{}", { selectionStartOffset: 1 }),
    },
    {
      key: "array",
      label: t("数组", "Array"),
      action: () => insertSnippet("[]", { selectionStartOffset: 1 }),
    },
    {
      key: "number",
      label: t("数字", "Number"),
      action: () => insertSnippet("0"),
    },
    {
      key: "boolean",
      label: t("布尔", "Boolean"),
      action: () => insertSnippet("true"),
    },
    {
      key: "null",
      label: "null",
      action: () => insertSnippet("null"),
    },
  ];

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo json-editor">
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json,text/plain"
          className="json-editor__file-input"
          onChange={handleFileChange}
        />

        <div className="json-editor__toolbar">
          <div className="json-editor__toolbar-group">
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={() => fileInputRef.current?.click()}
            >
              {t("导入 JSON", "Import JSON")}
            </Button>
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={handleLoadExample}
            >
              {t("加载示例", "Load Example")}
            </Button>
          </div>
          <div className="json-editor__toolbar-group">
            <Button
              variant="outline"
              disabled={!canTransform}
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={() =>
                handleTransform(
                  (currentValue) => formatJson(currentValue, 2),
                  t("JSON 已格式化", "JSON formatted"),
                )
              }
            >
              {t("格式化", "Format")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={() =>
                handleTransform(
                  (currentValue) => minifyJson(currentValue),
                  t("JSON 已压缩", "JSON minified"),
                )
              }
            >
              {t("压缩", "Minify")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={() =>
                handleTransform(
                  (currentValue) =>
                    JSON.stringify(
                      sortJsonValue(safeJsonParse(currentValue)),
                      null,
                      2,
                    ),
                  t("JSON 已按键排序", "JSON keys sorted"),
                )
              }
            >
              {t("按键排序", "Sort Keys")}
            </Button>
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={handleValidate}
            >
              {t("校验", "Validate")}
            </Button>
          </div>
          <div className="json-editor__toolbar-group">
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={handleCopyInput}
            >
              <Copy size={16} />
              {t("复制全文", "Copy")}
            </Button>
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={handleDownloadInput}
            >
              {t("下载内容", "Download")}
            </Button>
            <Button
              variant="outline"
              onPointerDown={preventToolbarFocus}
              onMouseDown={preventToolbarFocus}
              onClick={handleClear}
            >
              <Trash2 size={16} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        <div className="json-editor__layout">
          <section className="json-editor__main">
            <div className="json-editor__editor-shell">
              <div className="json-editor__editor-status">
                <div className="json-editor__status-block">
                  <span
                    className={`json-editor__status-pill json-editor__status-pill--${validationState}`}
                  >
                    {validationLabel}
                  </span>
                  <span className="json-editor__status-meta">
                    {validationMeta}
                  </span>
                </div>
                <div className="json-editor__status-side">
                  <span className="json-editor__status-summary">
                    {t("光标", "Cursor")}: {cursorLabel}
                  </span>
                  <span className="json-editor__status-summary">
                    {t("草稿", "Draft")}:{" "}
                    {draftEnabled
                      ? t("已开启自动保存", "Auto-save on")
                      : t("未保存示例", "Sample not persisted")}
                  </span>
                </div>
              </div>
              {validationState === "invalid" ? (
                <div className="json-editor__inline-message json-editor__inline-message--error">
                  <div className="json-editor__message-copy">
                    <span>{analysis.message}</span>
                    {errorLocationLabel ? (
                      <span className="json-editor__message-detail">
                        {t("错误", "Error")}: {errorLocationLabel}
                      </span>
                    ) : null}
                  </div>
                  {analysis.position !== null ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onPointerDown={preventToolbarFocus}
                      onMouseDown={preventToolbarFocus}
                      onClick={() => jumpToOffset(analysis.position)}
                    >
                      {t("定位到错误", "Jump to Error")}
                    </Button>
                  ) : null}
                </div>
              ) : null}

              <div className="json-editor__editor-board json-editor__editor-board--code">
                <div
                  ref={editorHostRef}
                  className="json-editor__code-editor"
                  aria-label={t("JSON 编辑器", "JSON editor")}
                />
              </div>
            </div>
          </section>

          <aside className="json-editor__sidebar">
            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("快速插入", "Quick Insert")}</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  className="json-editor__collapse-toggle"
                  aria-expanded={quickInsertExpanded}
                  aria-controls="json-editor-quick-insert"
                  onPointerDown={preventToolbarFocus}
                  onMouseDown={preventToolbarFocus}
                  onClick={() => setQuickInsertExpanded((expanded) => !expanded)}
                >
                  {quickInsertExpanded ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                  {quickInsertExpanded
                    ? t("收起", "Collapse")
                    : t("展开", "Expand")}
                </Button>
              </div>
              {quickInsertExpanded ? (
                <div
                  id="json-editor-quick-insert"
                  className="json-editor__collapsible-content"
                >
                  <span className="json-editor__insert-hint">
                    {t(
                      "可在当前光标或选区位置插入常用 JSON 结构。Tab 缩进、Shift+Tab 反缩进由编辑器直接处理。",
                      "Insert common JSON structures at the current cursor or selection. Tab indents and Shift+Tab outdents inside the editor.",
                    )}
                  </span>
                  <div className="json-editor__insert-actions json-editor__insert-actions--sidebar">
                    {quickInsertActions.map((item) => (
                      <Button
                        key={item.key}
                        variant="ghost"
                        size="sm"
                        onPointerDown={preventToolbarFocus}
                        onMouseDown={preventToolbarFocus}
                        onClick={item.action}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("路径搜索", "Path Search")}</h3>
                <span>
                  {filteredNodes.length}/{pathNodes.length}
                </span>
              </div>

              <Field
                label={t("筛选路径 / 键 / 值", "Filter path / key / value")}
                hint={t(
                  "支持模糊匹配。点击结果会复制路径并更新右侧预览。",
                  "Fuzzy match is supported. Clicking a result copies the path and updates the preview.",
                )}
              >
                <Input
                  value={pathQuery}
                  onChange={(event) => setPathQuery(event.target.value)}
                  placeholder={t(
                    "例如 meta.locale 或 status",
                    "For example meta.locale or status",
                  )}
                />
              </Field>

              {canBrowsePaths ? (
                filteredNodes.length ? (
                  <div className="json-editor__path-list">
                    {filteredNodes.map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        className={`json-editor__path-item ${
                          selectedPath === node.path
                            ? "json-editor__path-item--active"
                            : ""
                        }`.trim()}
                        onClick={() => handleSelectNode(node)}
                        style={{
                          paddingInlineStart: `${12 + node.depth * 12}px`,
                        }}
                      >
                        <span className="json-editor__path-line">
                          <span className="json-editor__path-path">
                            {node.path}
                          </span>
                          <span className="json-editor__path-type">
                            {node.type}
                          </span>
                        </span>
                        <span className="json-editor__path-preview">
                          {node.preview}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="json-editor__empty">
                    {t("没有匹配的路径结果。", "No matching paths found.")}
                  </div>
                )
              ) : (
                <div className="json-editor__empty">
                  {t(
                    "输入有效 JSON 后即可浏览路径结构。",
                    "Enter valid JSON to browse the path structure.",
                  )}
                </div>
              )}
            </section>

            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("节点预览", "Node Preview")}</h3>
                <span>{selectedNode?.path || "$"}</span>
              </div>
              <Textarea
                mono
                readOnly
                size="lg"
                className="json-editor__preview"
                value={
                  selectedNode ? formatPreviewValue(selectedNode.value) : ""
                }
                placeholder={t(
                  "选择路径后查看节点内容。",
                  "Select a path to preview the node value.",
                )}
              />
            </section>
          </aside>
        </div>
      </CardContent>
    </Card>
  );
}

export function JsonTools({ tool, language }) {
  const toast = useToast();
  const [input, setInput] = useState(() => getInitialJsonToolInput(tool.id));
  const [output, setOutput] = useState("");
  const inputTextareaRef = useRef(null);
  const outputTextareaRef = useRef(null);
  const [typeName, setTypeName] = useState("ToolData");
  const [csharpOptions, setCsharpOptions] = useState({
    attributes: "newtonsoft",
    nullable: true,
    naming: "pascal",
  });
  const [lastOutputKind, setLastOutputKind] = useState("json");

  const t = (zh, en) => (language === "en" ? en : zh);

  useLayoutEffect(() => {
    if (tool.id !== "json") {
      return undefined;
    }
    const syncTextareaHeight = (element) => {
      if (!element) {
        return;
      }
      const isDesktopSplit = typeof window !== "undefined" && window.innerWidth >= 1024;
      const minHeight = isDesktopSplit
        ? Math.max(360, window.innerHeight - 228)
        : 220;
      const maxHeight = 1600;
      element.style.height = "auto";
      const nextHeight = Math.max(minHeight, Math.min(element.scrollHeight, maxHeight));
      element.style.height = `${nextHeight}px`;
      element.style.overflowY = element.scrollHeight > maxHeight ? "auto" : "hidden";
    };
    const syncAll = () => {
      syncTextareaHeight(inputTextareaRef.current);
      syncTextareaHeight(outputTextareaRef.current);
    };
    syncAll();
    window.addEventListener("resize", syncAll);
    return () => window.removeEventListener("resize", syncAll);
  }, [tool.id, input, output]);

  function run(action, outputKind = "text", operation = "format") {
    trackToolEvent("tool_start", tool.id, language, operation, "bson");
    try {
      const value = action();
      const nextOutputKind =
        outputKind === "detect"
          ? typeof value === "string"
            ? "text"
            : "json"
          : outputKind === "text-or-json"
            ? (() => {
                if (typeof value !== "string") {
                  return "json";
                }

                try {
                  safeJsonParse(value);
                  return "json";
                } catch {
                  return "text";
                }
              })()
            : outputKind;
      setOutput(
        typeof value === "string" ? value : JSON.stringify(value, null, 2),
      );
      setLastOutputKind(nextOutputKind);
      trackToolEvent("tool_success", tool.id, language, operation, "bson");
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      trackToolEvent("tool_error", tool.id, language, operation, "bson", "invalid_input");
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleCopy() {
    copyText(output)
      .then(() => { trackToolEvent("result_copy", tool.id, language, "copy", "bson"); toast(t("已复制结果", "Copied"), "success"); })
      .catch(() => { trackToolEvent("tool_error", tool.id, language, "copy", "bson", "copy_failed"); toast(t("复制失败", "Copy failed"), "error"); });
  }

  function handleClear() {
    setInput("");
    setOutput("");
    setLastOutputKind("json");
    if (CODEGEN_TOOL_IDS.includes(tool.id)) {
      setTypeName("ToolData");
    }
  }

  function handleDownload() {
    if (!output) {
      return;
    }

    const extensionMap = {
      json: "json",
      "mongodb-formatter": "txt",
      "json-sort": "json",
      "json-xml": "xml",
      "json-csv": "csv",
      "json-yaml": "yaml",
      "json-java": "java",
      "json-ts": "ts",
      "json-python": "py",
      "json-go": "go",
      "json-csharp": "cs",
      jwt: "json",
    };
    const extension =
      tool.id === "json"
        ? lastOutputKind === "json"
          ? "json"
          : "txt"
        : extensionMap[tool.id] || "txt";
    downloadTextFile(
      `${tool.id}.${extension}`,
      output,
      "text/plain;charset=utf-8",
    );
    trackToolEvent("result_download", tool.id, language, "download", "bson");
    toast(t("文件已下载", "File downloaded"), "success");
  }

  if (tool.id === "json-diff") {
    return <JsonDiffWorkspace language={language} />;
  }

  if (tool.id === "json-editor") {
    return <JsonEditorWorkspace language={language} />;
  }

  const isJwtTool = tool.id === "jwt";
  const isMongoTool = tool.id === "mongodb-formatter";
  const hasJsonOutputViewer =
    tool.id === "json" &&
    Boolean(output) &&
    lastOutputKind === "json" &&
    /[\r\n]/.test(output);

  const actions = {
    json: [
      [t("格式化", "Format"), () => formatJson(input, 2), "json"],
      [t("视图", "View"), () => formatJson(input, 2), "json"],
      [t("压缩", "Minify"), () => minifyJson(input), "json"],
      [t("校验", "Validate"), () => formatJson(input, 2), "json"],
      [t("转义", "Escape"), () => escapeJsonString(input), "text"],
      [t("反转义", "Unescape"), () => unescapeJsonString(input), "detect"],
      [
        t("中文转 Unicode", "Text to Unicode"),
        () => textToUnicode(input, { preserveAscii: true }),
        "text-or-json",
      ],
      [
        t("Unicode 转中文", "Unicode to Text"),
        () => unicodeToText(input),
        "text-or-json",
      ],
    ],
    "mongodb-formatter": [
      [t("格式化", "Format"), () => formatMongoData(input, 2), "text", "format"],
      [t("视图", "View"), () => formatMongoData(input, 2), "text"],
      [t("压缩", "Minify"), () => minifyMongoData(input), "text", "minify"],
      [t("校验", "Validate"), () => formatMongoData(input, 2), "text", "validate"],
    ],
    "json-sort": [
      [
        t("按键排序", "Sort Keys"),
        () => JSON.stringify(sortJsonValue(safeJsonParse(input)), null, 2),
        "json",
      ],
    ],
    "json-xml": [
      [
        t("转换为 XML", "Convert to XML"),
        () => jsonToXml(safeJsonParse(input)),
        "text",
      ],
    ],
    "json-csv": [
      [
        t("转换为 CSV", "Convert to CSV"),
        () => jsonToCsv(safeJsonParse(input)),
        "text",
      ],
    ],
    "json-yaml": [
      [
        t("转换为 YAML", "Convert to YAML"),
        () => jsonToYaml(safeJsonParse(input)),
        "text",
      ],
    ],
    "json-java": [
      [
        t("生成 Java", "Generate Java"),
        () => jsonToJava(typeName, safeJsonParse(input)),
        "text",
      ],
    ],
    "json-ts": [
      [
        t("生成 TypeScript", "Generate TypeScript"),
        () => jsonToTypeScript(typeName, safeJsonParse(input)),
        "text",
      ],
    ],
    "json-python": [
      [
        t("生成 Python", "Generate Python"),
        () => jsonToPython(typeName, safeJsonParse(input)),
        "text",
      ],
    ],
    "json-go": [
      [
        t("生成 Go", "Generate Go"),
        () => jsonToGo(typeName, safeJsonParse(input)),
        "text",
      ],
    ],
    "json-csharp": [
      [
        t("生成 C#", "Generate C#"),
        () => jsonToCSharp(typeName, safeJsonParse(input), csharpOptions),
        "text",
      ],
    ],
    jwt: [
      [t("解析 JWT", "Decode JWT"), () => decodeJwt(input, language), "json"],
    ],
  };

  if (tool.id === "json") {
    const jsonActions = actions.json || [];
    const primaryActions = jsonActions.slice(0, 4);
    const secondaryActions = jsonActions.slice(4);
    const inputLines = input ? input.split(/\r\n|\r|\n/).length : 0;
    const outputLines = output ? output.split(/\r\n|\r|\n/).length : 0;

    return (
      <Card className="workspace-card--compact json-workbench-card">
        <CardContent className="json-workbench">
          <div className="json-workbench__toolbar" role="toolbar" aria-label={t("JSON 工具栏", "JSON toolbar")}>
            <div className="json-workbench__group json-workbench__group--primary">
              {primaryActions.map(([label, action, outputKind, operation], index) => (
                <Button
                  key={label}
                  size="sm"
                  variant={index === 0 ? "primary" : "secondary"}
                  onClick={() => run(action, outputKind, operation)}
                >
                  {label}
                </Button>
              ))}
            </div>
            <span className="json-workbench__divider" aria-hidden="true" />
            <div className="json-workbench__group json-workbench__group--secondary">
              {secondaryActions.map(([label, action, outputKind, operation]) => (
                <Button
                  key={label}
                  size="sm"
                  variant="ghost"
                  onClick={() => run(action, outputKind, operation)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>

          <div className="json-workbench__panes">
            <section className="json-pane json-pane--input" aria-label={t("输入内容", "Input")}>
              <header className="json-pane__header">
                <div className="json-pane__title-group">
                  <label className="json-pane__title" htmlFor="json-tool-input">
                    {t("输入内容", "Input")}
                  </label>
                  <span className="json-pane__meta">
                    {t(`${inputLines} 行 · ${input.length} 字符`, `${inputLines} lines · ${input.length} chars`)}
                  </span>
                </div>
                <div className="json-pane__actions">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="json-pane__action-btn"
                    onClick={handleClear}
                    disabled={!input && !output}
                  >
                    <Trash2 size={14} />
                    <span>{t("清空", "Clear")}</span>
                  </Button>
                </div>
              </header>
              <div className="json-pane__body">
                <Textarea
                  ref={inputTextareaRef}
                  id="json-tool-input"
                  mono
                  rows={6}
                  className="json-pane__textarea json-pane__textarea--autogrow"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={t("粘贴或输入 JSON 文本...", "Paste or enter JSON text...")}
                />
              </div>
            </section>

            <section className="json-pane json-pane--output" aria-label={t("输出结果", "Output")}>
              <header className="json-pane__header">
                <div className="json-pane__title-group">
                  <span className="json-pane__title">{t("输出结果", "Output")}</span>
                  <span className="json-pane__meta">
                    {output
                      ? t(`${outputLines} 行 · ${output.length} 字符`, `${outputLines} lines · ${output.length} chars`)
                      : t("等待处理", "Ready")}
                  </span>
                </div>
                <div className="json-pane__actions">
                  {output ? (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="json-pane__action-btn"
                        onClick={handleCopy}
                      >
                        <Copy size={14} />
                        <span>{t("复制结果", "Copy")}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="json-pane__action-btn"
                        onClick={handleDownload}
                      >
                        <Download size={14} />
                        <span>{t("下载结果", "Download")}</span>
                      </Button>
                    </>
                  ) : null}
                </div>
              </header>
              <div className="json-pane__body">
                {hasJsonOutputViewer ? (
                  <JsonOutputViewer value={output} language={language} />
                ) : output ? (
                  <Textarea
                    ref={outputTextareaRef}
                    mono
                    rows={6}
                    className="json-pane__textarea json-pane__textarea--autogrow"
                    value={output}
                    readOnly
                  />
                ) : (
                  <div className="json-pane__empty">
                    <p>{t("点击上方「格式化」或任意转换按钮，结果将显示在这里。", "Click Format or any action above to view the result here.")}</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo tool-seo--compact">
        {CODEGEN_TOOL_IDS.includes(tool.id) && (
          <Field
            label={t("类型名称", "Type name")}
            hint={t(
              "用于生成类名或接口名。",
              "Used as the generated type or class name.",
            )}
          >
            <Input
              value={typeName}
              onChange={(event) => setTypeName(event.target.value)}
            />
          </Field>
        )}

        {tool.id === "json-csharp" && (
          <div className="local-tool__controls">
            <Field
              label={t("序列化特性", "Serializer attributes")}
              hint={t(
                "属性名与 JSON 键不一致时生成映射特性。",
                "Emits mapping attributes when property names differ from JSON keys.",
              )}
            >
              <Select
                value={csharpOptions.attributes}
                onChange={(event) =>
                  setCsharpOptions((previous) => ({ ...previous, attributes: event.target.value }))
                }
              >
                <option value="newtonsoft">Newtonsoft.Json [JsonProperty]</option>
                <option value="system-text-json">System.Text.Json [JsonPropertyName]</option>
                <option value="none">{t("不生成特性", "No attributes")}</option>
              </Select>
            </Field>
            <Field
              label={t("属性命名", "Property naming")}
              hint={t(
                "PascalCase 符合 C# 命名规范。",
                "PascalCase follows C# naming conventions.",
              )}
            >
              <Select
                value={csharpOptions.naming}
                onChange={(event) =>
                  setCsharpOptions((previous) => ({ ...previous, naming: event.target.value }))
                }
              >
                <option value="pascal">PascalCase</option>
                <option value="original">{t("保留原始键名", "Keep original keys")}</option>
              </Select>
            </Field>
            <Field
              label={t("可空类型", "Nullable types")}
              hint={t(
                "对出现 null 或缺失的字段标注 ?。",
                "Marks fields that are null or missing in samples with ?.",
              )}
            >
              <Select
                value={String(csharpOptions.nullable)}
                onChange={(event) =>
                  setCsharpOptions((previous) => ({ ...previous, nullable: event.target.value === "true" }))
                }
              >
                <option value="true">{t("启用（推荐）", "Enabled (recommended)")}</option>
                <option value="false">{t("禁用", "Disabled")}</option>
              </Select>
            </Field>
          </div>
        )}

        <Field
          label={
            tool.id === "json"
              ? t("输入内容", "Input")
              : isMongoTool
                ? t("输入 MongoDB 文档", "Input MongoDB document")
                : tool.id === "jwt"
                  ? t("输入 JWT", "Input JWT")
                  : t("输入 JSON", "Input JSON")
          }
          hint={
            isJwtTool
              ? t(
                  "粘贴完整 JWT 字符串，通常为 `header.payload.signature` 格式。当前工具只做解码展示，不校验签名。",
                  "Paste the full JWT string, usually in `header.payload.signature` format. This tool decodes for inspection only and does not verify signatures.",
                )
              : isMongoTool
                ? t(
                    "支持 ObjectId()、ISODate()、NumberLong()、BinData() 等常见 Mongo shell / BSON 片段。当前页面用于整理文档或结果片段，不执行查询脚本。",
                    "Supports common Mongo shell / BSON snippets such as ObjectId(), ISODate(), NumberLong(), and BinData(). This page formats document or result fragments locally and does not execute query scripts.",
                  )
                : undefined
          }
        >
          <Textarea
            mono
            size="lg"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
        </Field>

        <div className="button-row">
          {(actions[tool.id] || []).map(([label, action, outputKind, operation], index) => (
            <Button
              key={label}
              variant={index === 0 ? "primary" : "secondary"}
              onClick={() => run(action, outputKind, operation)}
            >
              {label}
            </Button>
          ))}
          <Button variant="ghost" onClick={handleClear}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button variant="outline" onClick={handleCopy}>
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
          {output ? (
            <Button variant="secondary" onClick={handleDownload}>
              {t("下载结果", "Download")}
            </Button>
          ) : null}
        </div>

        {hasJsonOutputViewer ? (
          <div className="field">
            <div className="field__meta">
              <span className="field__label">{t("输出结果", "Output")}</span>
            </div>
            <JsonOutputViewer value={output} language={language} />
          </div>
        ) : (
          <Field label={t("输出结果", "Output")}>
            <Textarea
              mono
              size="lg"
              value={output}
              readOnly
              placeholder={t("等待处理结果", "Waiting for output")}
            />
          </Field>
        )}
      </CardContent>
    </Card>
  );
}

function parseJwtToken(token, t) {
  const normalizedToken = token.trim();
  const invalidError = () =>
    new Error(t("请输入有效的 JWT", "Enter a valid JWT"));
  const parts = normalizedToken.split(".");

  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw invalidError();
  }

  const parsePart = (part) =>
    JSON.parse(
      decodeURIComponent(
        atob(part.replaceAll("-", "+").replaceAll("_", "/"))
          .split("")
          .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join(""),
      ),
    );

  try {
    return {
      header: parsePart(parts[0]),
      payload: parsePart(parts[1]),
    };
  } catch (error) {
    throw invalidError();
  }
}

function decodeJwt(token, language) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const { header, payload } = parseJwtToken(token, t);
  return JSON.stringify(
    {
      header,
      payload,
      expiredAt: payload.exp
        ? new Date(payload.exp * 1000).toLocaleString()
        : t("未提供", "Not provided"),
    },
    null,
    2,
  );
}
