import { useEffect, useRef, useState } from "react";
import { Copy, Download, FileCode, FilePlus2, Upload, WandSparkles } from "lucide-react";
import { indentWithTab, isolateHistory } from "@codemirror/commands";
import { indentUnit } from "@codemirror/language";
import { php } from "@codemirror/lang-php";
import { Compartment, EditorState, Transaction } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { Button, Card, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { readStorageItem, writeStorageItem } from "../lib/consent";
import { formatPhpCode } from "../lib/php-format";
import { STORAGE_KEYS } from "../lib/site";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import { phpSyntaxHints } from "./php-syntax-hints";
import "./php-editor.css";

const PHP_SAMPLE = `<?php

// 在这里编辑 PHP / Edit your PHP here.
function greet(string $name): string
{
    return "Hello, " . $name . "!";
}

$people = ["PHP", "世界"];

foreach ($people as $person) {
    echo greet($person) . PHP_EOL;
}
`;

const CHINESE_PHRASES = {
  "Find": "查找",
  "Replace": "替换",
  "next": "下一个",
  "previous": "上一个",
  "all": "全部",
  "match case": "区分大小写",
  "regexp": "正则表达式",
  "by word": "全词匹配",
  "replace": "替换",
  "replace all": "全部替换",
  "close": "关闭",
  "Fold line": "折叠代码",
  "Unfold line": "展开代码",
  "Go to line": "跳转到行",
  "go": "跳转",
};

function readDraft() {
  try {
    const draft = JSON.parse(readStorageItem(STORAGE_KEYS.phpEditorDraft));
    if (typeof draft?.code === "string" && typeof draft?.filename === "string") return draft;
  } catch {
    // Ignore an unavailable or invalid draft.
  }
  return { code: PHP_SAMPLE, filename: "index.php" };
}

const EDITOR_THEME = EditorView.theme({
  "&": { height: "100%", fontSize: "14px", backgroundColor: "#fff" },
  ".cm-scroller": { overflow: "auto", fontFamily: "var(--font-mono)", lineHeight: "1.75" },
  ".cm-content": { padding: "18px 0", minHeight: "100%" },
  ".cm-line": { padding: "0 18px" },
  ".cm-gutters": { backgroundColor: "#f8fafc", color: "#94a3b8", borderRight: "1px solid #eef0f3" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 12px 0 16px" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "#f1f5f9" },
  "&.cm-focused": { outline: "none" },
});

export function PhpEditorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [initialDraft] = useState(readDraft);
  const [languageConfig] = useState(() => new Compartment());
  const [code, setCode] = useState(initialDraft.code);
  const [filename, setFilename] = useState(initialDraft.filename);
  const [cursor, setCursor] = useState({ line: 1, column: 1, lines: 1 });
  const [message, setMessage] = useState(null);
  const [isFormatting, setIsFormatting] = useState(false);
  const editorHostRef = useRef(null);
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const formatRef = useRef(null);
  const formattingRef = useRef(false);
  const draftRef = useRef({ code, filename });
  draftRef.current = { code, filename };
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const shortcut = isMac ? "⇧ ⌥ F" : "Shift + Alt + F";

  useEffect(() => {
    const view = new EditorView({
      parent: editorHostRef.current,
      state: EditorState.create({
        doc: initialDraft.code,
        extensions: [
          basicSetup,
          php(),
          phpSyntaxHints(),
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          keymap.of([
            { key: "Alt-Shift-f", run: () => { formatRef.current(); return true; } },
            indentWithTab,
          ]),
          EDITOR_THEME,
          languageConfig.of([]),
          EditorView.contentAttributes.of({ spellcheck: "false", autocorrect: "off", autocapitalize: "off" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              setCode(update.state.doc.toString());
              setMessage(null);
            }
            if (update.docChanged || update.selectionSet) {
              const position = update.state.selection.main.head;
              const line = update.state.doc.lineAt(position);
              setCursor({ line: line.number, column: position - line.from + 1, lines: update.state.doc.lines });
            }
          }),
        ],
      }),
    });
    editorRef.current = view;
    setCursor({ line: 1, column: 1, lines: view.state.doc.lines });
    return () => {
      editorRef.current = null;
      view.destroy();
    };
  }, [initialDraft, languageConfig]);

  useEffect(() => {
    editorRef.current?.dispatch({
      effects: languageConfig.reconfigure([
        EditorState.phrases.of(language === "en" ? {} : CHINESE_PHRASES),
        EditorView.contentAttributes.of({ "aria-label": t("PHP 代码编辑器", "PHP code editor") }),
      ]),
    });
  }, [language, languageConfig]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      writeStorageItem(STORAGE_KEYS.phpEditorDraft, JSON.stringify({ code, filename }));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [code, filename]);

  useEffect(() => {
    const saveDraft = () => {
      writeStorageItem(STORAGE_KEYS.phpEditorDraft, JSON.stringify(draftRef.current));
    };
    window.addEventListener("pagehide", saveDraft);
    return () => {
      window.removeEventListener("pagehide", saveDraft);
      saveDraft();
    };
  }, []);

  function replaceCode(nextCode, nextFilename) {
    const view = editorRef.current;
    if (!view) return;
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: nextCode },
      selection: { anchor: 0 },
      annotations: isolateHistory.of("full"),
    });
    setFilename(nextFilename);
    setMessage(null);
    view.focus();
  }

  async function handleFormat() {
    const view = editorRef.current;
    if (!view || formattingRef.current) return;
    const sourceDoc = view.state.doc;
    if (!sourceDoc.toString().trim()) {
      setMessage({ tone: "info", text: t("请先输入 PHP 代码。", "Enter PHP code first.") });
      return;
    }
    formattingRef.current = true;
    setIsFormatting(true);
    setMessage(null);
    try {
      const formatted = await formatPhpCode(sourceDoc.toString());
      if (editorRef.current !== view) return;
      if (view.state.doc !== sourceDoc) {
        setMessage({ tone: "info", text: t("代码已更新，请重新格式化。", "Code changed. Format it again.") });
        return;
      }
      if (formatted !== sourceDoc.toString()) {
        view.dispatch({
          changes: { from: 0, to: sourceDoc.length, insert: formatted },
          annotations: [Transaction.userEvent.of("input.format"), isolateHistory.of("full")],
        });
      }
      view.focus();
      setMessage({ tone: "success", text: t("格式化完成，可撤销恢复原文。", "Formatted. Undo to restore the original.") });
    } catch (error) {
      if (editorRef.current !== view || view.state.doc !== sourceDoc) return;
      const location = error.loc?.start;
      setMessage({
        tone: "error",
        text: error.code === "PHP_MIXED_CONTENT"
          ? t("仅支持带 PHP 标签的纯 PHP 文件格式化。混合 HTML 内容可继续编辑和下载。", "Formatting requires a pure PHP file with PHP tags. Mixed HTML can still be edited and downloaded.")
          : `${t("格式化失败，原文已保留：", "Formatting failed; original preserved: ")}${error.message}`,
        line: location?.line,
        column: location?.column,
      });
    } finally {
      formattingRef.current = false;
      if (editorRef.current === view) setIsFormatting(false);
    }
  }
  formatRef.current = handleFormat;

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.php$/i.test(file.name)) {
      toast(t("请选择 .php 文件。", "Choose a .php file."), "error");
      return;
    }
    const view = editorRef.current;
    const sourceDoc = view?.state.doc;
    try {
      const imported = await readFileAsText(file);
      if (editorRef.current !== view) return;
      if (view.state.doc !== sourceDoc) {
        toast(t("代码已更新，请重新导入文件。", "Code changed. Import the file again."));
        return;
      }
      replaceCode(imported, file.name);
      toast(t("PHP 文件已导入。", "PHP file imported."), "success");
    } catch {
      toast(t("文件读取失败，请重试。", "Could not read the file. Try again."), "error");
    }
  }

  function handleDownload() {
    const name = filename.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, "_") || "index.php";
    const downloadName = /\.php$/i.test(name) ? name : `${name}.php`;
    downloadTextFile(downloadName, code);
    setFilename(downloadName);
    toast(t("PHP 文件已下载。", "PHP file downloaded."), "success");
  }

  async function handleCopy() {
    try {
      await copyText(code);
      toast(t("代码已复制。", "Code copied."), "success");
    } catch {
      toast(t("复制失败，请在编辑器内选择代码后复制。", "Copy failed. Select and copy the code in the editor."), "error");
    }
  }

  function jumpToError() {
    const view = editorRef.current;
    const line = view.state.doc.line(Math.min(message.line, view.state.doc.lines));
    const position = Math.min(line.to, line.from + (message.column || 0));
    view.dispatch({ selection: { anchor: position }, effects: EditorView.scrollIntoView(position, { y: "center" }) });
    view.focus();
  }

  return (
    <Card className="php-editor">
      <div className="php-editor__toolbar">
        <div className="php-editor__file">
          <span className="php-editor__file-icon" aria-hidden="true"><FileCode size={19} /></span>
          <label className="php-editor__filename-label">
            <span className="php-editor__label">{t("文件名", "Filename")}</span>
            <Input value={filename} onChange={(event) => setFilename(event.target.value)} aria-label={t("PHP 文件名", "PHP filename")} />
          </label>
        </div>
        <div className="php-editor__actions">
          <Button variant="ghost" size="sm" onClick={() => replaceCode("<?php\n\n", "untitled.php")}><FilePlus2 size={15} />{t("新建", "New")}</Button>
          <Button variant="ghost" size="sm" onClick={() => fileInputRef.current.click()}><Upload size={15} />{t("导入", "Import")}</Button>
          <Button variant="ghost" size="sm" onClick={() => replaceCode(PHP_SAMPLE, "index.php")}>{t("示例", "Example")}</Button>
          <span className="php-editor__divider" aria-hidden="true" />
          <Button variant="outline" size="sm" onClick={handleCopy}><Copy size={15} />{t("复制", "Copy")}</Button>
          <Button variant="outline" size="sm" onClick={handleDownload}><Download size={15} />{t("下载 PHP", "Download PHP")}</Button>
          <Button size="sm" onClick={handleFormat} disabled={isFormatting} title={shortcut} aria-keyshortcuts="Alt+Shift+F">
            <WandSparkles size={15} />{isFormatting ? t("格式化中…", "Formatting…") : t("格式化代码", "Format code")}
            <kbd>{shortcut}</kbd>
          </Button>
        </div>
        <input ref={fileInputRef} type="file" accept=".php" aria-label={t("导入 PHP 文件", "Import PHP file")} hidden onChange={handleImport} />
      </div>
      <div className="php-editor__meta">
        <span>{t("本地编辑 · 代码不上传", "Local editing · No code uploads")}</span>
      </div>
      <div className="php-editor__host" ref={editorHostRef} />
      {message ? (
        <div className={`php-editor__message php-editor__message--${message.tone}`} role={message.tone === "error" ? "alert" : "status"}>
          <span>{message.text}</span>
          {message.line ? <Button variant="ghost" size="sm" onClick={jumpToError}>{t(`定位第 ${message.line} 行`, `Go to line ${message.line}`)}</Button> : null}
        </div>
      ) : null}
      <div className="php-editor__status">
        <span>{t(`第 ${cursor.line} 行，第 ${cursor.column} 列`, `Ln ${cursor.line}, Col ${cursor.column}`)}<span className="php-editor__status-separator">·</span>{t(`共 ${cursor.lines} 行`, `${cursor.lines} lines`)}</span>
        <span>PHP<span className="php-editor__status-separator">·</span>UTF-8<span className="php-editor__status-separator">·</span>{t("4 空格", "4 spaces")}</span>
      </div>
      <div className="php-editor__notes">
        <span>{t("格式化仅支持纯 PHP；PHP/HTML 混合文件可编辑和下载。", "Formatting supports pure PHP; mixed PHP/HTML can be edited and downloaded.")}</span>
        <span>{t("允许偏好存储后，草稿仅保存在当前浏览器。", "Allow preference storage to keep drafts in this browser.")}</span>
        <span>{t("查找替换：Ctrl/Cmd + F · 撤销：Ctrl/Cmd + Z", "Find and replace: Ctrl/Cmd + F · Undo: Ctrl/Cmd + Z")}</span>
      </div>
    </Card>
  );
}
