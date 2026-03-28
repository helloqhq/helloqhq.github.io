import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Copy, Trash2 } from "lucide-react";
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
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(STORAGE_KEYS.xmlEditorDraft);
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

function XmlEditorWorkspace({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const fileInputRef = useRef(null);
  const gutterRef = useRef(null);
  const textareaRef = useRef(null);
  const pendingEditorStateRef = useRef(null);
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
      window.localStorage.setItem(STORAGE_KEYS.xmlEditorDraft, input);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.xmlEditorDraft);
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
  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, lineCount) }, (_, index) => index + 1),
    [lineCount],
  );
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
      { label: t("行数", "Lines"), value: input ? input.split(/\r?\n/).length : 0 },
      {
        label: t("根节点", "Root"),
        value: canTransform ? analysis.parsed.documentElement?.tagName || "--" : "--",
      },
      { label: t("元素", "Elements"), value: elementCount },
      { label: t("属性", "Attributes"), value: attributeCount },
      { label: t("状态", "Status"), value: validationLabel },
    ],
    [analysis.parsed, attributeCount, canTransform, elementCount, input, t, validationLabel],
  );

  function syncCursorPosition(source, start = 0, end = start) {
    setCursorMeta({
      start,
      end,
      ...getLineColumnFromOffset(source, start),
    });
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
      setAnalysis(analyzeXmlInput(nextValue));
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

  function handleSelectionChange(event) {
    syncCursorPosition(
      event.target.value,
      event.target.selectionStart ?? 0,
      event.target.selectionEnd ?? event.target.selectionStart ?? 0,
    );
  }

  function handleEditorScroll(event) {
    syncEditorViewport(event.target.scrollTop);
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

  function handleIndent(isOutdent) {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    const start = textarea.selectionStart ?? cursorMeta.start ?? 0;
    const end = textarea.selectionEnd ?? start;

    if (start === end && !isOutdent) {
      const nextValue = `${input.slice(0, start)}${XML_INDENT_UNIT}${input.slice(end)}`;
      const nextCursor = start + XML_INDENT_UNIT.length;
      updateEditorText(nextValue, {
        restoreSelection: buildRestoreSelection(nextCursor, nextCursor),
      });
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
          if (line.startsWith(XML_INDENT_UNIT)) {
            return line.slice(XML_INDENT_UNIT.length);
          }
          if (line.startsWith(" ") || line.startsWith("\t")) {
            return line.slice(1);
          }
          return line;
        })
      : lines.map((line) => `${XML_INDENT_UNIT}${line}`);

    const removedByLine = lines.map((line, index) => line.length - nextLines[index].length);
    const nextBlock = nextLines.join("\n");
    const nextValue = `${input.slice(0, lineStart)}${nextBlock}${input.slice(blockEnd)}`;
    const startDelta = isOutdent ? removedByLine[0] || 0 : -XML_INDENT_UNIT.length;
    const totalRemoved = removedByLine.reduce((sum, value) => sum + value, 0);
    const nextStart = isOutdent
      ? Math.max(lineStart, start - startDelta)
      : start + XML_INDENT_UNIT.length;
    const nextEnd = isOutdent
      ? Math.max(nextStart, end - totalRemoved)
      : end + XML_INDENT_UNIT.length * lines.length;

    updateEditorText(nextValue, {
      restoreSelection: buildRestoreSelection(nextStart, nextEnd),
    });
  }

  function handleEditorKeyDown(event) {
    if (event.key === "Tab") {
      event.preventDefault();
      handleIndent(event.shiftKey);
    }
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
    const result = analyzeXmlInput(input);
    setAnalysis(result);
    setIsAnalyzing(false);

    if (!input.trim()) {
      toast(t("请输入 XML 后再校验", "Enter XML before validating"), "error");
      return;
    }

    if (result.valid) {
      toast(t("XML 校验通过", "XML is valid"), "success");
      return;
    }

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
    updateEditorText(XML_EDITOR_SAMPLE, { immediate: true });
    setPathQuery("");
    setSelectedPath("/toolbox");
    syncCursorPosition(XML_EDITOR_SAMPLE, 0, 0);
    toast(t("已加载示例 XML", "Example XML loaded"), "success");
  }

  function handleCopyInput() {
    copyText(input)
      .then(() => toast(t("已复制当前内容", "Current content copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  function handleDownloadInput() {
    downloadTextFile("xml-editor.xml", input, "application/xml;charset=utf-8");
    toast(t("当前内容已下载", "Current content downloaded"), "success");
  }

  function handleClear() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEYS.xmlEditorDraft);
    }

    setDraftEnabled(false);
    setPathQuery("");
    setSelectedPath(null);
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
      setSelectedPath(null);
      syncCursorPosition(fileText, 0, 0);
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
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {t(
            "在浏览器里完成 XML 编辑、格式化、压缩、校验和节点路径查看，适合接口样例与配置文件修订。",
            "Edit, format, minify, validate, and inspect XML node paths directly in the browser.",
          )}
        </CardDescription>
      </CardHeader>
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
              onClick={() => handleTransform(() => formatXml(input, XML_INDENT_UNIT), t("XML 已格式化", "XML formatted"))}
            >
              {t("格式化", "Format")}
            </Button>
            <Button
              variant="outline"
              disabled={!canTransform}
              onClick={() => handleTransform(() => minifyXml(input), t("XML 已压缩", "XML minified"))}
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
                          "支持点击左侧行号跳转，输入有效 XML 后右侧会自动显示节点结构。",
                          "Click line numbers to jump. Once the XML is valid, the node structure appears on the right.",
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
                    onChange={(event) => {
                      const nextValue = event.target.value;
                      setInput(nextValue);
                      setDraftEnabled(true);
                      setIsAnalyzing(true);
                      syncCursorPosition(
                        nextValue,
                        event.target.selectionStart ?? 0,
                        event.target.selectionEnd ?? event.target.selectionStart ?? 0,
                      );
                    }}
                    onSelect={handleSelectionChange}
                    onClick={handleSelectionChange}
                    onKeyDown={handleEditorKeyDown}
                    onKeyUp={handleSelectionChange}
                    onScroll={handleEditorScroll}
                    placeholder={t("在这里粘贴或编辑 XML...", "Paste or edit XML here...")}
                  />
                </div>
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
