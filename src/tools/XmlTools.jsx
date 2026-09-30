import { trackToolEvent } from "../lib/analytics.js";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import { indentWithTab } from "@codemirror/commands";
import {
  codeFolding,
  foldEffect,
  foldedRanges,
  unfoldEffect,
} from "@codemirror/language";
import { EditorSelection, EditorState, RangeSetBuilder } from "@codemirror/state";
import { EditorView, GutterMarker, ViewPlugin, gutter, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { xml } from "@codemirror/lang-xml";
import {
  Button,
  Card,
  CardContent,
  Field,
  Input,
  StatGrid,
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
  analyzeXmlInput,
  copyText,
  downloadTextFile,
  flattenXmlPaths,
  formatXml,
  minifyXml,
  readFileAsText,
} from "../lib/tool-utils";

const XML_EDITOR_SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<toolbox version="1.2" locale="zh-CN">
  <project name="U途工具">
    <module id="xml-editor" status="beta">active</module>
    <module id="json-editor" status="stable">active</module>
  </project>
  <meta updatedAt="2026-03-28T08:30:00Z">
    <owner team="platform">frontend</owner>
  </meta>
</toolbox>`;

const MAX_PATH_RESULTS = 200;
const XML_INDENT_UNIT = "  ";

function getStoredXmlEditorDraft() {
  return readStorageItem(STORAGE_KEYS.xmlEditorDraft);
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

const XML_TAG_REGEX = /<(\/)?([A-Za-z0-9_\-.:]+)(?:\s+[^>]*?)?(\/)?>|<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?xml[\s\S]*?\?>/g;

function getXmlEditorFoldRange(state, lineStart) {
  const line = state.doc.lineAt(lineStart);
  const text = line.text;

  const lineStack = [];
  let match;
  XML_TAG_REGEX.lastIndex = 0;

  while ((match = XML_TAG_REGEX.exec(text)) !== null) {
    const isCommentOrCdataOrDecl = match[0].startsWith("<!--") || match[0].startsWith("<![CDATA[") || match[0].startsWith("<?xml");
    if (isCommentOrCdataOrDecl) {
      continue;
    }

    const isEnd = !!match[1];
    const tagName = match[2];
    const isSelfClosing = !!match[3];

    if (isSelfClosing) {
      continue;
    }

    if (!isEnd) {
      lineStack.push({
        name: tagName,
        start: match.index,
        end: match.index + match[0].length,
      });
    } else {
      if (lineStack.length > 0 && lineStack[lineStack.length - 1].name === tagName) {
        lineStack.pop();
      }
    }
  }

  if (lineStack.length === 0) {
    return null;
  }

  const targetTag = lineStack[0];
  const openOffset = line.from + targetTag.end;
  const targetTagName = targetTag.name;

  const docText = state.doc.toString();
  const stack = [targetTagName];
  XML_TAG_REGEX.lastIndex = openOffset;

  while ((match = XML_TAG_REGEX.exec(docText)) !== null) {
    const isCommentOrCdataOrDecl = match[0].startsWith("<!--") || match[0].startsWith("<![CDATA[") || match[0].startsWith("<?xml");
    if (isCommentOrCdataOrDecl) {
      continue;
    }

    const isEnd = !!match[1];
    const tagName = match[2];
    const isSelfClosing = !!match[3];

    if (isSelfClosing) {
      continue;
    }

    if (!isEnd) {
      stack.push(tagName);
    } else {
      if (stack.length > 0 && stack[stack.length - 1] === tagName) {
        stack.pop();
        if (stack.length === 0) {
          const closeOffset = match.index;
          return openOffset < closeOffset
            ? { from: openOffset, to: closeOffset }
            : null;
        }
      }
    }
  }

  return null;
}

function getXmlEditorFoldedRange(state, lineStart) {
  const line = state.doc.lineAt(lineStart);
  let match = null;
  foldedRanges(state).between(line.from, line.to, (from, to) => {
    if (!match) {
      match = { from, to };
    }
  });
  return match;
}

class XmlEditorFoldMarker extends GutterMarker {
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

const XML_EDITOR_OPEN_FOLD_MARKER = new XmlEditorFoldMarker(true);
const XML_EDITOR_CLOSED_FOLD_MARKER = new XmlEditorFoldMarker(false);

const XML_EDITOR_FOLD_GUTTER_PLUGIN = ViewPlugin.fromClass(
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
        const folded = getXmlEditorFoldedRange(view.state, line.from);
        const foldable = getXmlEditorFoldRange(view.state, line.from);
        const marker = folded
          ? XML_EDITOR_CLOSED_FOLD_MARKER
          : foldable
            ? XML_EDITOR_OPEN_FOLD_MARKER
            : null;

        if (marker) {
          builder.add(line.from, line.from, marker);
        }
      }

      return builder.finish();
    }
  },
);

const XML_EDITOR_FOLD_GUTTER = [
  XML_EDITOR_FOLD_GUTTER_PLUGIN,
  gutter({
    class: "cm-foldGutter",
    markers(view) {
      return view.plugin(XML_EDITOR_FOLD_GUTTER_PLUGIN)?.markers;
    },
    initialSpacer() {
      return XML_EDITOR_CLOSED_FOLD_MARKER;
    },
    domEventHandlers: {
      click: (view, line) => {
        const folded = getXmlEditorFoldedRange(view.state, line.from);
        if (folded) {
          view.dispatch({ effects: unfoldEffect.of(folded) });
          return true;
        }

        const range = getXmlEditorFoldRange(view.state, line.from);
        if (range) {
          view.dispatch({ effects: foldEffect.of(range) });
          return true;
        }

        return false;
      },
    },
  }),
];

const XML_EDITOR_CODEMIRROR_SETUP = [...basicSetup.slice(0, 4), ...basicSetup.slice(5)];

const XML_EDITOR_CODEMIRROR_THEME = EditorView.theme({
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
  ".tok-tag, .cm-tag": {
    color: "#2563eb",
  },
  ".tok-tagName, .cm-tagName": {
    color: "#1e40af",
    fontWeight: "600",
  },
  ".tok-attributeName, .cm-attributeName": {
    color: "#9333ea",
  },
  ".tok-attributeValue, .cm-attributeValue, .tok-string, .cm-string": {
    color: "#16a34a",
  },
  ".tok-comment, .cm-comment": {
    color: "#64748b",
    fontStyle: "italic",
  },
  ".tok-meta, .cm-meta": {
    color: "#0f766e",
    fontWeight: "500",
  },
  ".tok-cdata, .cm-cdata": {
    color: "#d97706",
  },
});

function XmlEditorWorkspace({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const fileInputRef = useRef(null);
  const editorHostRef = useRef(null);
  const editorViewRef = useRef(null);
  const editorSelectionRef = useRef({ start: 0, end: 0 });
  const initialDraftRef = useRef(getStoredXmlEditorDraft());
  const [input, setInput] = useState(() => initialDraftRef.current ?? XML_EDITOR_SAMPLE);
  const [analysis, setAnalysis] = useState(() =>
    analyzeXmlInput(initialDraftRef.current ?? XML_EDITOR_SAMPLE),
  );
  const [draftEnabled, setDraftEnabled] = useState(() => initialDraftRef.current !== null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pathQuery, setPathQuery] = useState("");
  const [selectedPath, setSelectedPath] = useState("/toolbox");
  const [cursorMeta, setCursorMeta] = useState({ start: 0, end: 0, line: 1, column: 1 });

  useEffect(() => {
    if (!editorHostRef.current || editorViewRef.current) {
      return undefined;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: input,
        extensions: [
          xml(),
          XML_EDITOR_CODEMIRROR_SETUP,
          keymap.of([indentWithTab]),
          codeFolding(),
          XML_EDITOR_FOLD_GUTTER,
          XML_EDITOR_CODEMIRROR_THEME,
          EditorView.contentAttributes.of({
            "aria-label": language === "en" ? "XML editor" : "XML 编辑器",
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
      setAnalysis(analyzeXmlInput(input));
      setIsAnalyzing(false);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [input, isAnalyzing]);

  useEffect(() => {
    if (typeof window === "undefined" || !draftEnabled) {
      return;
    }

    if (input) {
      const persisted = writeStorageItem(STORAGE_KEYS.xmlEditorDraft, input);
      if (!persisted) {
        setDraftEnabled(false);
      }
    } else {
      removeStorageItem(STORAGE_KEYS.xmlEditorDraft);
    }
  }, [draftEnabled, input]);

  const pathNodes = useMemo(
    () => (!isAnalyzing && analysis.valid ? flattenXmlPaths(analysis.parsed) : []),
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
  const canTransform = !isAnalyzing && analysis.valid;
  const elementCount = pathNodes.filter((node) => node.type === "element").length;
  const attributeCount = pathNodes.filter((node) => node.type === "attribute").length;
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
          ? t("XML 有效", "XML valid")
          : t("XML 无效", "Invalid XML");
  const validationMeta =
    validationState === "valid"
      ? t("解析成功，可继续格式化、压缩和查看节点结构。", "Parsed successfully. Format, minify, and inspect the node tree.")
      : validationState === "pending"
        ? t("输入已变更，250ms 后自动重新校验。", "Input changed. Validation refreshes after 250ms.")
        : validationState === "invalid"
          ? t("当前文本不是有效 XML，可继续编辑或手动校验。", "The current text is not valid XML yet. Keep editing or run validation.")
          : t("粘贴 XML 后会自动显示结构统计和路径列表。", "Paste XML to unlock structure stats and node paths.");
  const statsItems = useMemo(
    () => [
      { label: t("字符", "Chars"), value: input.length },
      { label: t("行数", "Lines"), value: lineCount },
      {
        label: t("根节点", "Root"),
        value: canTransform ? analysis.parsed.documentElement?.tagName || "--" : "--",
      },
      { label: t("元素", "Elements"), value: elementCount },
      { label: t("属性", "Attributes"), value: attributeCount },
      { label: t("状态", "Status"), value: validationLabel },
    ],
    [analysis.parsed, attributeCount, canTransform, elementCount, input, t, validationLabel, lineCount],
  );

  function syncCursorPosition(source, start = 0, end = start) {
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
      setAnalysis(analyzeXmlInput(nextValue));
      setIsAnalyzing(false);
    }
  }

  function jumpToOffset(offset) {
    const view = editorViewRef.current;
    if (!view) {
      return;
    }

    const safeOffset = Math.max(0, Math.min(Number(offset) || 0, view.state.doc.length));
    
    view.dispatch({
      selection: EditorSelection.single(safeOffset),
      effects: EditorView.scrollIntoView(safeOffset, { y: "center" }),
    });
    
    restoreEditorFocus(view);

    const docStr = view.state.doc.toString();
    setCursorMeta({
      start: safeOffset,
      end: safeOffset,
      ...getLineColumnFromOffset(docStr, safeOffset),
    });
  }

  function handleTransform(action, successMessage, operation = "format") {
    trackToolEvent("tool_start", "xml-editor", language, operation, "xml");
    try {
      const nextValue = action();
      const { start, end } = getEditorSelection();
      const nextSelectionStart = Math.min(start, nextValue.length);
      const nextSelectionEnd = Math.min(end, nextValue.length);
      
      replaceDocument(nextValue, {
        selectionStart: nextSelectionStart,
        selectionEnd: nextSelectionEnd,
        immediate: true,
      });
      trackToolEvent("tool_success", "xml-editor", language, operation, "xml");
      toast(successMessage, "success");
    } catch (error) {
      trackToolEvent("tool_error", "xml-editor", language, operation, "xml", "invalid_input");
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  function handleValidate() {
    trackToolEvent("tool_start", "xml-editor", language, "validate", "xml");
    const docStr = getEditorDocument();
    const result = analyzeXmlInput(docStr);
    setAnalysis(result);
    setIsAnalyzing(false);

    if (!docStr.trim()) {
      trackToolEvent("tool_error", "xml-editor", language, "validate", "xml", "invalid_input");
      toast(t("请输入 XML 后再校验", "Enter XML before validating"), "error");
      return;
    }

    if (result.valid) {
      trackToolEvent("tool_success", "xml-editor", language, "validate", "xml");
      toast(t("XML 校验通过", "XML is valid"), "success");
      return;
    }

    trackToolEvent("tool_error", "xml-editor", language, "validate", "xml", "invalid_input");
    const detail =
      result.line && result.column
        ? t(`第 ${result.line} 行，第 ${result.column} 列`, `Line ${result.line}, column ${result.column}`)
        : result.message;
    if (result.position !== null) {
      jumpToOffset(result.position);
    }
    toast(`${t("XML 校验失败", "XML validation failed")}: ${detail}`, "error");
  }

  function handleLoadExample() {
    replaceDocument(XML_EDITOR_SAMPLE, { immediate: true });
    setPathQuery("");
    setSelectedPath("/toolbox");
    toast(t("已加载示例 XML", "Example XML loaded"), "success");
  }

  function handleCopyInput() {
    const docStr = getEditorDocument();
    copyText(docStr)
      .then(() => { trackToolEvent("result_copy", "xml-editor", language, "copy", "xml"); toast(t("已复制当前内容", "Current content copied"), "success"); })
      .catch(() => { trackToolEvent("tool_error", "xml-editor", language, "copy", "xml", "copy_failed"); toast(t("复制失败", "Copy failed"), "error"); });
  }

  function handleDownloadInput() {
    const docStr = getEditorDocument();
    downloadTextFile("xml-editor.xml", docStr, "application/xml;charset=utf-8");
    trackToolEvent("result_download", "xml-editor", language, "download", "xml");
    toast(t("当前内容已下载", "Current content downloaded"), "success");
  }

  function handleClear() {
    if (typeof window !== "undefined") {
      removeStorageItem(STORAGE_KEYS.xmlEditorDraft);
    }

    setDraftEnabled(false);
    setPathQuery("");
    setSelectedPath(null);
    replaceDocument("", { immediate: true });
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
      replaceDocument(fileText, { immediate: true });
      setPathQuery("");
      setSelectedPath(null);
      toast(t("XML 文件已导入", "XML file imported"), "success");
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

  const cursorLabel = t(
    `第 ${cursorMeta.line} 行，第 ${cursorMeta.column} 列`,
    `Line ${cursorMeta.line}, column ${cursorMeta.column}`,
  );
  const errorLocationLabel =
    analysis.line && analysis.column
      ? t(`第 ${analysis.line} 行，第 ${analysis.column} 列`, `Line ${analysis.line}, column ${analysis.column}`)
      : null;

  return (
    <Card className="workspace-card--compact">
      <CardContent className="tool-seo json-editor">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xml,text/xml,application/xml,text/plain"
          className="json-editor__file-input"
          onChange={handleFileChange}
        />

        <div className="json-editor__toolbar">
          <div className="json-editor__toolbar-group">
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              {t("导入 XML", "Import XML")}
            </Button>
            <Button variant="outline" onClick={handleLoadExample}>
              {t("加载示例", "Load Example")}
            </Button>
          </div>
          <div className="json-editor__toolbar-group">
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() => handleTransform(() => formatXml(getEditorDocument(), XML_INDENT_UNIT), t("XML 已格式化", "XML formatted"))}
            >
              {t("格式化", "Format")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() => handleTransform(() => minifyXml(getEditorDocument()), t("XML 已压缩", "XML minified"), "minify")}
            >
              {t("压缩", "Minify")}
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
                          "支持在编辑器中折叠展开 XML 节点，输入有效 XML 后右侧会自动显示节点结构。",
                          "Support folding/unfolding XML nodes in the editor. Once the XML is valid, the node structure appears on the right.",
                        )}
                  </span>
                  <span className="json-editor__message-detail">
                    {t("光标", "Cursor")}: {cursorLabel}
                    {errorLocationLabel ? ` · ${t("错误", "Error")}: ${errorLocationLabel}` : ""}
                  </span>
                </div>
                <div className="json-editor__message-actions">
                  {analysis.position !== null ? (
                    <Button variant="outline" size="sm" onClick={() => jumpToOffset(analysis.position)}>
                      {t("定位到错误", "Jump to Error")}
                    </Button>
                  ) : null}
                </div>
              </div>

              <div className="json-editor__editor-board">
                <div className="json-editor__editor-stage cm-editor-container" ref={editorHostRef} />
              </div>
            </div>
          </section>

          <aside className="json-editor__sidebar">
            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("结构概览", "Structure Overview")}</h3>
                <span>{canTransform ? t("已解析", "Parsed") : t("等待有效 XML", "Waiting for valid XML")}</span>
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
                label={t("筛选路径 / 节点 / 属性", "Filter path / node / attribute")}
                hint={t(
                  "支持模糊匹配。点击结果会复制路径并更新右侧预览。",
                  "Fuzzy match is supported. Clicking a result copies the path and updates the preview.",
                )}
              >
                <Input
                  value={pathQuery}
                  onChange={(event) => setPathQuery(event.target.value)}
                  placeholder={t("例如 /toolbox/project/module[1]/@id", "For example /toolbox/project/module[1]/@id")}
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
                  {t("输入有效 XML 后即可浏览节点结构。", "Enter valid XML to browse the node structure.")}
                </div>
              )}
            </section>

            <section className="json-editor__panel">
              <div className="json-editor__panel-head">
                <h3>{t("节点预览", "Node Preview")}</h3>
                <span>{selectedNode?.path || "--"}</span>
              </div>
              <Textarea
                mono
                readOnly
                size="lg"
                className="json-editor__preview"
                value={selectedNode ? selectedNode.value : ""}
                placeholder={t("选择路径后查看节点内容。", "Select a path to preview the node value.")}
              />
            </section>
          </aside>
        </div>
      </CardContent>
    </Card>
  );
}

export function XmlTools({ tool, language }) {
  return <XmlEditorWorkspace tool={tool} language={language} />;
}
