import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import { STORAGE_KEYS } from "../lib/site";
import {
  analyzeJsonInput,
  copyText,
  diffJsonValues,
  downloadTextFile,
  escapeJsonString,
  flattenJsonPaths,
  formatJson,
  formatJsonDiffValue,
  jsonToCsv,
  jsonToGo,
  jsonToJava,
  jsonToPython,
  jsonToTypeScript,
  jsonToXml,
  jsonToYaml,
  minifyJson,
  readFileAsText,
  safeJsonParse,
  sortJsonValue,
  textToUnicode,
  unescapeJsonString,
  unicodeToText,
} from "../lib/tool-utils";

const SAMPLE_JSON = `{
  "name": "U途工具",
  "category": "developer-tools",
  "active": true,
  "features": ["json", "text", "image"]
}`;

const SAMPLE_JWT = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1dG9vbC1kZW1vIiwicm9sZSI6InRlc3RlciIsInNjb3BlIjpbInJlYWQ6cHJvZmlsZSIsImRlYnVnOnRva2VuIl0sImV4cCI6MTg5MzQ1NjAwMH0.signature-demo";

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

const CODEGEN_TOOL_IDS = ["json-java", "json-ts", "json-python", "json-go"];
const MAX_PATH_RESULTS = 200;
const JSON_INDENT_UNIT = "  ";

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
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(STORAGE_KEYS.jsonEditorDraft);
}

function getInitialJsonToolInput(toolId) {
  return toolId === "jwt" ? SAMPLE_JWT : SAMPLE_JSON;
}

function getInitialJsonEditorInput() {
  return getStoredJsonEditorDraft() ?? JSON_EDITOR_SAMPLE;
}

function getJsonValueTypeLabel(value) {
  if (Array.isArray(value)) {
    return "Array";
  }
  if (value === null) {
    return "null";
  }
  if (typeof value === "object") {
    return "object";
  }
  return typeof value;
}

function getTopLevelSize(value) {
  if (Array.isArray(value)) {
    return value.length;
  }
  if (value && typeof value === "object") {
    return Object.keys(value).length;
  }
  return 1;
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

function getLineStartOffset(input, targetLine) {
  const safeLine = Math.max(1, Number(targetLine) || 1);
  if (safeLine === 1) {
    return 0;
  }

  let line = 1;
  for (let index = 0; index < input.length; index += 1) {
    if (input[index] === "\n") {
      line += 1;
      if (line === safeLine) {
        return index + 1;
      }
    }
  }

  return input.length;
}

function getLeadingIndent(value) {
  return value.match(/^[\t ]*/)?.[0] ?? "";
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
    () => (showAll ? diffResult.rows : diffResult.rows.filter((row) => row.status !== "same")),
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

  function handleCompare(nextLeft = leftInput, nextRight = rightInput, nextMode = mode) {
    try {
      const result = buildJsonDiffResult(nextLeft, nextRight, nextMode);
      setDiffResult(result);
      setHasCompared(true);
      toast(t("JSON 对比完成", "JSON comparison completed"), "success");
    } catch (error) {
      toast(error.message || t("请输入有效的 JSON", "Please enter valid JSON"), "error");
    }
  }

  function handleFormat(side) {
    try {
      const nextLeft = side === "left" ? formatJson(leftInput, 2) : leftInput;
      const nextRight = side === "right" ? formatJson(rightInput, 2) : rightInput;
      setLeftInput(nextLeft);
      setRightInput(nextRight);

      if (hasCompared) {
        setDiffResult(buildJsonDiffResult(nextLeft, nextRight, mode));
      } else {
        setDiffResult(EMPTY_DIFF_RESULT());
      }

      toast(t("JSON 已格式化", "JSON formatted"), "success");
    } catch (error) {
      toast(error.message || t("JSON 格式化失败", "Unable to format JSON"), "error");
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
    setDiffResult(buildJsonDiffResult(JSON_DIFF_LEFT_SAMPLE, JSON_DIFF_RIGHT_SAMPLE, mode));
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
    <Card>
      <CardHeader>
        <CardTitle>{t("JSON 对比工具", "JSON Diff Tool")}</CardTitle>
        <CardDescription>
          {t(
            "对比两段 JSON 数据的结构和值差异，支持直接对比和排序后对比。",
            "Compare structure and value differences between two JSON payloads.",
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo json-diff">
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
              <span className="json-diff__editor-title">{t("左侧 JSON", "Left JSON")}</span>
              <Button variant="ghost" size="sm" onClick={() => handleFormat("left")}>
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={leftInput}
              onChange={(event) => handleInputChange("left", event.target.value)}
              placeholder={t("请输入 JSON 数据...", "Please enter JSON data...")}
            />
          </section>

          <section className="json-diff__editor-panel">
            <div className="json-diff__editor-header">
              <span className="json-diff__editor-title">{t("右侧 JSON", "Right JSON")}</span>
              <Button variant="ghost" size="sm" onClick={() => handleFormat("right")}>
                {t("格式化", "Format")}
              </Button>
            </div>
            <Textarea
              mono
              className="json-diff__textarea"
              value={rightInput}
              onChange={(event) => handleInputChange("right", event.target.value)}
              placeholder={t("请输入 JSON 数据...", "Please enter JSON data...")}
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
              {showAll ? t("隐藏相同项", "Hide Same") : t("显示全部", "Show All")}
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
                          <td className="json-diff__value-cell json-diff__value-cell--old" title={leftValue}>
                            {leftValue}
                          </td>
                          <td className="json-diff__value-cell json-diff__value-cell--new" title={rightValue}>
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
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);
  const pendingEditorStateRef = useRef(null);
  const initialDraftRef = useRef(getStoredJsonEditorDraft());
  const [input, setInput] = useState(() => initialDraftRef.current ?? JSON_EDITOR_SAMPLE);
  const [analysis, setAnalysis] = useState(() =>
    analyzeJsonInput(initialDraftRef.current ?? JSON_EDITOR_SAMPLE),
  );
  const [draftEnabled, setDraftEnabled] = useState(() => initialDraftRef.current !== null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pathQuery, setPathQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState("$");
  const [cursorMeta, setCursorMeta] = useState({ start: 0, end: 0, line: 1, column: 1 });
  const [editorMetrics, setEditorMetrics] = useState({
    lineHeight: 26,
    paddingTop: 12,
    scrollTop: 0,
  });

  useLayoutEffect(() => {
    const pending = pendingEditorStateRef.current;
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    const styles = window.getComputedStyle(textarea);
    const nextLineHeight = parseFloat(styles.lineHeight) || 26;
    const nextPaddingTop = parseFloat(styles.paddingTop) || 12;

    setEditorMetrics((current) =>
      current.lineHeight === nextLineHeight && current.paddingTop === nextPaddingTop
        ? current
        : { ...current, lineHeight: nextLineHeight, paddingTop: nextPaddingTop },
    );

    if (!pending) {
      return;
    }

    if (pending.focus) {
      textarea.focus();
    }

    textarea.setSelectionRange(pending.start, pending.end);

    if (typeof pending.scrollTop === "number") {
      textarea.scrollTop = pending.scrollTop;
    }

    if (typeof pending.scrollLeft === "number") {
      textarea.scrollLeft = pending.scrollLeft;
    }

    setCursorMeta({
      start: pending.start,
      end: pending.end,
      ...getLineColumnFromOffset(input, pending.start),
    });

    syncEditorViewport(textarea.scrollTop);

    pendingEditorStateRef.current = null;
  }, [input]);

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
      window.localStorage.setItem(STORAGE_KEYS.jsonEditorDraft, input);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.jsonEditorDraft);
    }
  }, [draftEnabled, input]);

  const pathNodes = useMemo(
    () => (!isAnalyzing && analysis.valid ? flattenJsonPaths(analysis.parsed) : []),
    [analysis, isAnalyzing],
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

  const lineCount = input ? input.split(/\r?\n/).length : 1;
  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, lineCount) }, (_, index) => index + 1),
    [lineCount],
  );

  const canTransform = !isAnalyzing && analysis.valid;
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
      ? t("解析成功，可进行格式化、排序和路径检索。", "Parsed successfully. Formatting and path search are ready.")
      : validationState === "pending"
        ? t("输入已变更，250ms 后自动重新校验。", "Input changed. Validation refreshes after 250ms.")
        : validationState === "invalid"
          ? t("当前文本不是有效 JSON，可继续编辑或手动校验。", "The current text is not valid JSON yet. Keep editing or run validation.")
          : t("粘贴 JSON 后会自动显示结构统计和路径列表。", "Paste JSON to unlock structure stats and path search.");

  const statsItems = useMemo(
    () => [
      { label: t("字符", "Chars"), value: input.length },
      { label: t("行数", "Lines"), value: input ? input.split(/\r?\n/).length : 0 },
      {
        label: t("类型", "Type"),
        value: canTransform ? getJsonValueTypeLabel(analysis.parsed) : "--",
      },
      {
        label: t("顶层键", "Top-level"),
        value: canTransform ? getTopLevelSize(analysis.parsed) : "--",
      },
      {
        label: t("路径", "Paths"),
        value: pathNodes.length,
      },
      {
        label: t("状态", "Status"),
        value: validationLabel,
      },
    ],
    [analysis.parsed, canTransform, input, pathNodes.length, t, validationLabel],
  );

  function syncCursorPosition(source, start = 0, end = start) {
    setCursorMeta({
      start,
      end,
      ...getLineColumnFromOffset(source, start),
    });
  }

  function updateEditorText(
    nextValue,
    { immediate = false, persist = true, restoreSelection = null } = {},
  ) {
    setInput(nextValue);
    if (persist) {
      setDraftEnabled(true);
    }

    if (restoreSelection) {
      pendingEditorStateRef.current = restoreSelection;
    }

    if (immediate) {
      setAnalysis(analyzeJsonInput(nextValue));
      setIsAnalyzing(false);
      return;
    }

    setIsAnalyzing(true);
  }

  function syncEditorViewport(scrollTop) {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
    setEditorMetrics((current) =>
      current.scrollTop === scrollTop ? current : { ...current, scrollTop },
    );
  }

  function handleEditorScroll(event) {
    syncEditorViewport(event.target.scrollTop);
  }

  function handleSelectionChange(event) {
    syncCursorPosition(
      event.target.value,
      event.target.selectionStart ?? 0,
      event.target.selectionEnd ?? event.target.selectionStart ?? 0,
    );
  }

  function jumpToOffset(offset) {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const safeOffset = Math.max(0, Math.min(Number(offset) || 0, input.length));
    const { line } = getLineColumnFromOffset(input, safeOffset);
    const lineHeight = parseFloat(window.getComputedStyle(textarea).lineHeight) || 24;
    const targetScrollTop = Math.max(
      0,
      (line - 1) * lineHeight - textarea.clientHeight / 2 + lineHeight * 2,
    );
    textarea.focus();
    textarea.setSelectionRange(safeOffset, safeOffset);
    textarea.scrollTop = targetScrollTop;
    textarea.scrollLeft = 0;
    syncEditorViewport(textarea.scrollTop);
    syncCursorPosition(input, safeOffset, safeOffset);
  }

  function jumpToLine(line) {
    jumpToOffset(getLineStartOffset(input, line));
  }

  function buildRestoreSelection(start, end = start, focus = true) {
    const textarea = textareaRef.current;

    return {
      start,
      end,
      scrollTop: textarea?.scrollTop ?? 0,
      scrollLeft: textarea?.scrollLeft ?? 0,
      focus,
    };
  }

  function handleInputChange(event) {
    const nextValue = event.target.value;
    setInput(nextValue);
    setDraftEnabled(true);
    setIsAnalyzing(true);
    syncCursorPosition(
      nextValue,
      event.target.selectionStart ?? 0,
      event.target.selectionEnd ?? event.target.selectionStart ?? 0,
    );
  }

  function handleEditorKeyDown(event) {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSmartEnter();
      return;
    }

    if (event.key === "Tab") {
      event.preventDefault();
      handleIndent(event.shiftKey);
    }
  }

  function handleSmartEnter() {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart ?? cursorMeta.start ?? 0;
    const end = textarea.selectionEnd ?? start;
    const before = input.slice(0, start);
    const after = input.slice(end);
    const currentLine = before.slice(before.lastIndexOf("\n") + 1);
    const baseIndent = getLeadingIndent(currentLine);
    const previousToken = before.trimEnd().slice(-1);
    const nextToken = after.trimStart().charAt(0);
    const shouldIncreaseIndent = previousToken === "{" || previousToken === "[";
    const nextIndent = `${baseIndent}${shouldIncreaseIndent ? JSON_INDENT_UNIT : ""}`;
    const closingIndent = nextToken === "}" || nextToken === "]" ? `\n${baseIndent}` : "";
    const insertion = `\n${nextIndent}${closingIndent}`;
    const nextValue = `${before}${insertion}${after}`;
    const caretOffset = start + 1 + nextIndent.length;

    updateEditorText(nextValue, {
      restoreSelection: buildRestoreSelection(caretOffset, caretOffset),
    });
  }

  function handleIndent(isOutdent) {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart ?? cursorMeta.start ?? 0;
    const end = textarea.selectionEnd ?? start;

    if (start === end && !isOutdent) {
      insertSnippet(JSON_INDENT_UNIT);
      return;
    }

    if (start === end && isOutdent) {
      const lineStart = input.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const prefix = input.slice(lineStart, start);
      const removable = prefix.match(/[ \t]{1,2}$/)?.[0] ?? "";

      if (!removable) {
        return;
      }

      const removeStart = start - removable.length;
      const nextValue = `${input.slice(0, removeStart)}${input.slice(start)}`;
      updateEditorText(nextValue, {
        restoreSelection: buildRestoreSelection(removeStart, removeStart),
      });
      return;
    }

    const lineStart = input.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
    const lineEndIndex = input.indexOf("\n", end);
    const blockEnd = lineEndIndex === -1 ? input.length : lineEndIndex;
    const selectedBlock = input.slice(lineStart, blockEnd);
    const lines = selectedBlock.split("\n");

    const nextLines = isOutdent
      ? lines.map((line) => {
          if (line.startsWith(JSON_INDENT_UNIT)) {
            return line.slice(JSON_INDENT_UNIT.length);
          }
          if (line.startsWith(" ") || line.startsWith("\t")) {
            return line.slice(1);
          }
          return line;
        })
      : lines.map((line) => `${JSON_INDENT_UNIT}${line}`);

    const removedByLine = lines.map((line, index) => line.length - nextLines[index].length);
    const nextBlock = nextLines.join("\n");
    const nextValue = `${input.slice(0, lineStart)}${nextBlock}${input.slice(blockEnd)}`;
    const startDelta = isOutdent ? removedByLine[0] || 0 : -JSON_INDENT_UNIT.length;
    const totalRemoved = removedByLine.reduce((sum, value) => sum + value, 0);
    const nextStart = isOutdent
      ? Math.max(lineStart, start - startDelta)
      : start + JSON_INDENT_UNIT.length;
    const nextEnd = isOutdent
      ? Math.max(nextStart, end - totalRemoved)
      : end + JSON_INDENT_UNIT.length * lines.length;

    updateEditorText(nextValue, {
      restoreSelection: buildRestoreSelection(nextStart, nextEnd),
    });
  }

  function handleTransform(action, successMessage) {
    try {
      const textarea = textareaRef.current;
      const nextValue = action();
      const selectionStart = Math.min(textarea?.selectionStart ?? 0, nextValue.length);
      const selectionEnd = Math.min(textarea?.selectionEnd ?? selectionStart, nextValue.length);
      updateEditorText(nextValue, {
        immediate: true,
        restoreSelection: buildRestoreSelection(selectionStart, selectionEnd),
      });
      toast(successMessage, "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleValidate() {
    const result = analyzeJsonInput(input);
    setAnalysis(result);
    setIsAnalyzing(false);

    if (!input.trim()) {
      toast(t("请输入 JSON 后再校验", "Enter JSON before validating"), "error");
      return;
    }

    if (result.valid) {
      toast(t("JSON 校验通过", "JSON is valid"), "success");
      return;
    }

    const detail =
      result.line && result.column
        ? t(`第 ${result.line} 行，第 ${result.column} 列`, `Line ${result.line}, column ${result.column}`)
        : result.message;
    if (result.position !== null) {
      jumpToOffset(result.position);
    }
    toast(`${t("JSON 校验失败", "JSON validation failed")}: ${detail}`, "error");
  }

  function handleLoadExample() {
    updateEditorText(JSON_EDITOR_SAMPLE, { immediate: true });
    setPathQuery("");
    setSelectedPath("$");
    syncCursorPosition(JSON_EDITOR_SAMPLE, 0, 0);
    toast(t("已加载示例 JSON", "Example JSON loaded"), "success");
  }

  function handleCopyInput() {
    copyText(input)
      .then(() => toast(t("已复制当前内容", "Current content copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleDownloadInput() {
    downloadTextFile("json-editor.json", input, "text/plain;charset=utf-8");
    toast(t("当前内容已下载", "Current content downloaded"), "success");
  }

  function handleClear() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEYS.jsonEditorDraft);
    }
    setDraftEnabled(false);
    setPathQuery("");
    setSelectedPath("$");
    updateEditorText("", { immediate: true, persist: false });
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
      updateEditorText(fileText, { immediate: true });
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

  function insertSnippet(snippet, { selectionStartOffset, selectionEndOffset = selectionStartOffset } = {}) {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? cursorMeta.start ?? 0;
    const end = textarea?.selectionEnd ?? start;
    const nextValue = `${input.slice(0, start)}${snippet}${input.slice(end)}`;
    const nextSelectionStart =
      start + (selectionStartOffset === undefined ? snippet.length : selectionStartOffset);
    const nextSelectionEnd =
      start + (selectionEndOffset === undefined ? nextSelectionStart : selectionEndOffset);

    updateEditorText(nextValue, {
      restoreSelection: buildRestoreSelection(nextSelectionStart, nextSelectionEnd),
    });
  }

  function handleInsertKeyValue() {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? cursorMeta.start ?? 0;
    const end = textarea?.selectionEnd ?? start;
    const selectedText = input.slice(start, end);
    const snippet = selectedText ? `"key": ${selectedText}` : `"key": ""`;
    insertSnippet(snippet, { selectionStartOffset: 1, selectionEndOffset: 4 });
  }

  const cursorLabel = t(
    `第 ${cursorMeta.line} 行，第 ${cursorMeta.column} 列`,
    `Line ${cursorMeta.line}, column ${cursorMeta.column}`,
  );

  const errorLocationLabel =
    analysis.line && analysis.column
      ? t(`第 ${analysis.line} 行，第 ${analysis.column} 列`, `Line ${analysis.line}, column ${analysis.column}`)
      : null;
  const errorLine = validationState === "invalid" ? analysis.line : null;
  const errorHighlightStyle =
    errorLine && editorMetrics.lineHeight
      ? {
          top: `${editorMetrics.paddingTop + (errorLine - 1) * editorMetrics.lineHeight - editorMetrics.scrollTop}px`,
          height: `${editorMetrics.lineHeight}px`,
        }
      : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("JSON编辑器", "JSON Editor")}</CardTitle>
        <CardDescription>
          {t(
            "以文本编辑为主，提供自动校验、错误定位、路径检索、导入导出和本地草稿恢复。",
            "A text-first JSON workspace with validation, error location, path search, import/export and local draft restore.",
          )}
        </CardDescription>
      </CardHeader>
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
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              {t("导入 JSON", "Import JSON")}
            </Button>
            <Button variant="outline" onClick={handleLoadExample}>
              {t("加载示例", "Load Example")}
            </Button>
          </div>
          <div className="json-editor__toolbar-group">
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() =>
                handleTransform(() => formatJson(input, 2), t("JSON 已格式化", "JSON formatted"))
              }
            >
              {t("格式化", "Format")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() =>
                handleTransform(() => minifyJson(input), t("JSON 已压缩", "JSON minified"))
              }
            >
              {t("压缩", "Minify")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() =>
                handleTransform(
                  () => JSON.stringify(sortJsonValue(safeJsonParse(input)), null, 2),
                  t("JSON 已按键排序", "JSON keys sorted"),
                )
              }
            >
              {t("按键排序", "Sort Keys")}
            </Button>
            <Button variant="outline" onClick={handleValidate}>
              {t("校验", "Validate")}
            </Button>
          </div>
          <div className="json-editor__toolbar-group">
            <Button variant="outline" onClick={handleCopyInput}>
              <Copy size={16} />
              {t("复制全文", "Copy")}
            </Button>
            <Button variant="outline" onClick={handleDownloadInput}>
              {t("下载内容", "Download")}
            </Button>
            <Button variant="outline" onClick={handleClear}>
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
                  <span className={`json-editor__status-pill json-editor__status-pill--${validationState}`}>
                    {validationLabel}
                  </span>
                  <span className="json-editor__status-meta">{validationMeta}</span>
                </div>
                <span className="json-editor__status-summary">
                  {t("草稿", "Draft")}:{" "}
                  {draftEnabled ? t("已开启自动保存", "Auto-save on") : t("未保存示例", "Sample not persisted")}
                </span>
              </div>

              <div
                className={`json-editor__message ${
                  validationState === "invalid" ? "json-editor__message--error" : ""
                }`.trim()}
              >
                <div className="json-editor__message-copy">
                  <strong>
                    {validationState === "invalid"
                      ? t("错误定位", "Error Location")
                      : t("编辑位置", "Cursor Position")}
                  </strong>
                  <span>
                    {validationState === "invalid" && analysis.message
                      ? analysis.message
                      : t(
                          "支持点击左侧行号跳转，或用下方快速插入按钮补全 key / value。",
                          "Click line numbers to jump, or use the quick insert buttons below to add keys and values.",
                        )}
                  </span>
                  <span className="json-editor__message-detail">
                    {t("光标", "Cursor")}: {cursorLabel}
                    {errorLocationLabel ? ` · ${t("错误", "Error")}: ${errorLocationLabel}` : ""}
                  </span>
                </div>
                <div className="json-editor__message-actions">
                  {analysis.position !== null ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onMouseDown={preventToolbarFocus}
                      onClick={() => jumpToOffset(analysis.position)}
                    >
                      {t("定位到错误", "Jump to Error")}
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="json-editor__insert-bar">
                <span className="json-editor__insert-label">{t("快速插入", "Quick Insert")}</span>
                <span className="json-editor__insert-hint">
                  {t("Enter 自动缩进，Tab / Shift+Tab 调整对齐。", "Enter auto-indents, Tab / Shift+Tab adjusts alignment.")}
                </span>
                <div className="json-editor__insert-actions">
                  <Button variant="ghost" size="sm" onMouseDown={preventToolbarFocus} onClick={handleInsertKeyValue}>
                    {t("键值对", "Key/Value")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={preventToolbarFocus}
                    onClick={() => insertSnippet('""', { selectionStartOffset: 1 })}
                  >
                    {t("字符串", "String")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={preventToolbarFocus}
                    onClick={() => insertSnippet("{}", { selectionStartOffset: 1 })}
                  >
                    {t("对象", "Object")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={preventToolbarFocus}
                    onClick={() => insertSnippet("[]", { selectionStartOffset: 1 })}
                  >
                    {t("数组", "Array")}
                  </Button>
                  <Button variant="ghost" size="sm" onMouseDown={preventToolbarFocus} onClick={() => insertSnippet("0")}>
                    {t("数字", "Number")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={preventToolbarFocus}
                    onClick={() => insertSnippet("true")}
                  >
                    {t("布尔", "Boolean")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={preventToolbarFocus}
                    onClick={() => insertSnippet("null")}
                  >
                    null
                  </Button>
                </div>
              </div>

              <div className="json-editor__editor-board">
                <div className="json-editor__gutter" ref={gutterRef}>
                  {lineNumbers.map((line) => (
                    <button
                      key={line}
                      type="button"
                      className={`json-editor__line-number ${
                        line === cursorMeta.line ? "json-editor__line-number--active" : ""
                      } ${
                        line === analysis.line ? "json-editor__line-number--error" : ""
                      }`.trim()}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => jumpToLine(line)}
                    >
                      {line}
                    </button>
                  ))}
                </div>
                <div className="json-editor__editor-stage">
                  {errorHighlightStyle ? (
                    <div className="json-editor__error-highlight" style={errorHighlightStyle} aria-hidden="true" />
                  ) : null}
                  <Textarea
                    ref={textareaRef}
                    mono
                    size="lg"
                    className="json-editor__textarea"
                    value={input}
                    spellCheck={false}
                    onChange={handleInputChange}
                    onSelect={handleSelectionChange}
                    onClick={handleSelectionChange}
                    onKeyDown={handleEditorKeyDown}
                    onKeyUp={handleSelectionChange}
                    onScroll={handleEditorScroll}
                    placeholder={t("在这里粘贴或编辑 JSON...", "Paste or edit JSON here...")}
                  />
                </div>
              </div>
            </div>
          </section>

          <aside className="json-editor__sidebar">
            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("结构概览", "Structure Overview")}</h3>
                <span>{canTransform ? t("已解析", "Parsed") : t("等待有效 JSON", "Waiting for valid JSON")}</span>
              </div>
              <div className="json-editor__stats-grid">
                <StatGrid items={statsItems} compact />
              </div>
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
                hint={t("支持模糊匹配。点击结果会复制路径并更新右侧预览。", "Fuzzy match is supported. Clicking a result copies the path and updates the preview.")}
              >
                <Input
                  value={pathQuery}
                  onChange={(event) => setPathQuery(event.target.value)}
                  placeholder={t("例如 meta.locale 或 status", "For example meta.locale or status")}
                />
              </Field>

              {canTransform ? (
                filteredNodes.length ? (
                  <div className="json-editor__path-list">
                    {filteredNodes.map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        className={`json-editor__path-item ${
                          selectedPath === node.path ? "json-editor__path-item--active" : ""
                        }`.trim()}
                        onClick={() => handleSelectNode(node)}
                        style={{ paddingInlineStart: `${12 + node.depth * 12}px` }}
                      >
                        <span className="json-editor__path-line">
                          <span className="json-editor__path-path">{node.path}</span>
                          <span className="json-editor__path-type">{node.type}</span>
                        </span>
                        <span className="json-editor__path-preview">{node.preview}</span>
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
                  {t("输入有效 JSON 后即可浏览路径结构。", "Enter valid JSON to browse the path structure.")}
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
                value={selectedNode ? formatPreviewValue(selectedNode.value) : ""}
                placeholder={t("选择路径后查看节点内容。", "Select a path to preview the node value.")}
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
  const [typeName, setTypeName] = useState("ToolData");
  const [lastOutputKind, setLastOutputKind] = useState("json");

  const t = (zh, en) => (language === "en" ? en : zh);

  const jsonStats = useMemo(() => {
    const baseStats = [
      { label: t("字符", "Chars"), value: input.length },
      { label: t("行数", "Lines"), value: input ? input.split(/\r?\n/).length : 0 },
    ];

    if (tool.id === "jwt") {
      const trimmedInput = input.trim();
      const segments = trimmedInput ? trimmedInput.split(".").filter(Boolean).length : 0;

      try {
        parseJwtToken(trimmedInput, t);
        return {
          valid: true,
          stats: [
            ...baseStats,
            {
              label: t("分段", "Segments"),
              value: segments,
            },
            {
              label: t("状态", "Status"),
              value: t("JWT 可解析", "JWT ready to decode"),
            },
          ],
        };
      } catch (error) {
        return {
          valid: false,
          stats: [
            ...baseStats,
            {
              label: t("分段", "Segments"),
              value: segments,
            },
            {
              label: t("状态", "Status"),
              value: trimmedInput ? t("JWT 格式无效", "Invalid JWT format") : t("空输入", "Empty"),
            },
          ],
        };
      }
    }

    try {
      const parsed = safeJsonParse(input);
      return {
        valid: true,
        stats: [
          ...baseStats,
          {
            label: t("顶层键", "Top-level keys"),
            value:
              parsed && typeof parsed === "object" && !Array.isArray(parsed)
                ? Object.keys(parsed).length
                : Array.isArray(parsed)
                  ? parsed.length
                  : 1,
          },
          {
            label: t("类型", "Type"),
            value: Array.isArray(parsed) ? "Array" : typeof parsed,
          },
        ],
      };
    } catch (error) {
      return {
        valid: false,
        stats: [
          ...baseStats,
          {
            label: t("状态", "Status"),
            value: input ? t("文本 / 无效 JSON", "Text / Invalid JSON") : t("空输入", "Empty"),
          },
        ],
      };
    }
  }, [input, language]);

  function run(action, outputKind = "text") {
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
      setOutput(typeof value === "string" ? value : JSON.stringify(value, null, 2));
      setLastOutputKind(nextOutputKind);
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleCopy() {
    copyText(output)
      .then(() => toast(t("已复制结果", "Copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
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
      "json-sort": "json",
      "json-xml": "xml",
      "json-csv": "csv",
      "json-yaml": "yaml",
      "json-java": "java",
      "json-ts": "ts",
      "json-python": "py",
      "json-go": "go",
      jwt: "json",
    };
    const extension =
      tool.id === "json" ? (lastOutputKind === "json" ? "json" : "txt") : extensionMap[tool.id] || "txt";
    downloadTextFile(`${tool.id}.${extension}`, output, "text/plain;charset=utf-8");
    toast(t("文件已下载", "File downloaded"), "success");
  }

  if (tool.id === "json-diff") {
    return <JsonDiffWorkspace language={language} />;
  }

  if (tool.id === "json-editor") {
    return <JsonEditorWorkspace language={language} />;
  }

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
      [t("Unicode 转中文", "Unicode to Text"), () => unicodeToText(input), "text-or-json"],
    ],
    "json-sort": [
      [
        t("按键排序", "Sort Keys"),
        () => JSON.stringify(sortJsonValue(safeJsonParse(input)), null, 2),
        "json",
      ],
    ],
    "json-xml": [[t("转换为 XML", "Convert to XML"), () => jsonToXml(safeJsonParse(input)), "text"]],
    "json-csv": [[t("转换为 CSV", "Convert to CSV"), () => jsonToCsv(safeJsonParse(input)), "text"]],
    "json-yaml": [[t("转换为 YAML", "Convert to YAML"), () => jsonToYaml(safeJsonParse(input)), "text"]],
    "json-java": [[t("生成 Java", "Generate Java"), () => jsonToJava(typeName, safeJsonParse(input)), "text"]],
    "json-ts": [
      [t("生成 TypeScript", "Generate TypeScript"), () => jsonToTypeScript(typeName, safeJsonParse(input)), "text"],
    ],
    "json-python": [[t("生成 Python", "Generate Python"), () => jsonToPython(typeName, safeJsonParse(input)), "text"]],
    "json-go": [[t("生成 Go", "Generate Go"), () => jsonToGo(typeName, safeJsonParse(input)), "text"]],
    jwt: [[t("解析 JWT", "Decode JWT"), () => decodeJwt(input, language), "json"]],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {tool.id === "json"
            ? t(
                "在一个工作台中完成 JSON 格式化、视图、压缩、转义、反转义和 Unicode 互转。",
                "Format, inspect, minify, escape, unescape, and convert Unicode in one workspace.",
              )
            : tool.id === "jwt"
              ? t(
                  "本地解析 JWT 的 header、payload 与过期时间，适合认证联调和 token 排查。",
                  "Decode JWT header, payload, and expiration locally for auth debugging and token inspection.",
                )
            : t(
                "针对 JSON 数据提供格式化、校验、结构化转换与代码生成能力。",
                "Format, validate and transform JSON into readable structures or starter code.",
              )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {CODEGEN_TOOL_IDS.includes(tool.id) && (
          <Field
            label={t("类型名称", "Type name")}
            hint={t("用于生成类名或接口名。", "Used as the generated type or class name.")}
          >
            <Input value={typeName} onChange={(event) => setTypeName(event.target.value)} />
          </Field>
        )}

        <Field
          label={
            tool.id === "json"
              ? t("输入内容", "Input")
              : tool.id === "jwt"
                ? t("输入 JWT", "Input JWT")
                : t("输入 JSON", "Input JSON")
          }
          hint={
            tool.id === "json"
              ? t(
                  "支持 JSON 对象、数组，或需要转义、Unicode 互转的普通文本。",
                  "Supports JSON objects, arrays, or plain text for escaping and Unicode conversion.",
                )
              : tool.id === "jwt"
                ? t(
                    "粘贴完整 JWT 字符串，通常为 `header.payload.signature` 格式。当前工具只做解码展示，不校验签名。",
                    "Paste the full JWT string, usually in `header.payload.signature` format. This tool decodes for inspection only and does not verify signatures.",
                  )
              : t("可粘贴对象或对象数组。", "Paste an object or an array of objects.")
          }
        >
          <Textarea mono size="lg" value={input} onChange={(event) => setInput(event.target.value)} />
        </Field>

        <div className="button-row">
          {(actions[tool.id] || []).map(([label, action, outputKind]) => (
            <Button key={label} onClick={() => run(action, outputKind)}>
              {label}
            </Button>
          ))}
          <Button variant="outline" onClick={handleClear}>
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

        <StatGrid items={jsonStats.stats} compact />

        <Field
          label={t("输出结果", "Output")}
          hint={t("处理结果会显示在这里。", "The transformed result will appear here.")}
        >
          <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
        </Field>
      </CardContent>
    </Card>
  );
}

function parseJwtToken(token, t) {
  const normalizedToken = token.trim();
  const invalidError = () => new Error(t("请输入有效的 JWT", "Enter a valid JWT"));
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
      expiredAt: payload.exp ? new Date(payload.exp * 1000).toLocaleString() : t("未提供", "Not provided"),
    },
    null,
    2,
  );
}
