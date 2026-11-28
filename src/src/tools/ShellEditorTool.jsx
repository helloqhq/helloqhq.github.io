import { useEffect, useRef, useState } from "react";
import { Copy, Download, FileCode, FilePlus2, Upload } from "lucide-react";
import { indentWithTab, isolateHistory } from "@codemirror/commands";
import { indentUnit, StreamLanguage } from "@codemirror/language";
import { shell } from "@codemirror/legacy-modes/mode/shell";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { Button, Card, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { readStorageItem, writeStorageItem } from "../lib/consent";
import { STORAGE_KEYS } from "../lib/site";
import { copyText, downloadTextFile, readFileAsText } from "../lib/tool-utils";
import { CHINESE_PHRASES, EDITOR_THEME } from "./code-editor-config";
import "./php-editor.css";

const SHELL_SAMPLE = `#!/usr/bin/env bash
set -euo pipefail

# 在这里编辑 Shell 脚本 / Edit your Shell script here.
greet() {
    local name="$1"
    printf 'Hello, %s!\\n' "$name"
}

people=("Shell" "世界")

for person in "\${people[@]}"; do
    greet "$person"
done
`;

const SHELL_LANGUAGE = StreamLanguage.define(shell);

function readDraft() {
  try {
    const draft = JSON.parse(readStorageItem(STORAGE_KEYS.shellEditorDraft));
    if (typeof draft?.code === "string" && typeof draft?.filename === "string") return draft;
  } catch {
    // Ignore an unavailable or invalid draft.
  }
  return { code: SHELL_SAMPLE, filename: "script.sh" };
}

export function ShellEditorTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [initialDraft] = useState(readDraft);
  const [languageConfig] = useState(() => new Compartment());
  const [code, setCode] = useState(initialDraft.code);
  const [filename, setFilename] = useState(initialDraft.filename);
  const [cursor, setCursor] = useState({ line: 1, column: 1, lines: 1 });
  const editorHostRef = useRef(null);
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const draftRef = useRef({ code, filename });
  draftRef.current = { code, filename };

  useEffect(() => {
    const view = new EditorView({
      parent: editorHostRef.current,
      state: EditorState.create({
        doc: initialDraft.code,
        extensions: [
          basicSetup,
          SHELL_LANGUAGE,
          indentUnit.of("    "),
          EditorState.tabSize.of(4),
          keymap.of([indentWithTab]),
          EDITOR_THEME,
          languageConfig.of([]),
          EditorView.contentAttributes.of({ spellcheck: "false", autocorrect: "off", autocapitalize: "off" }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              setCode(update.state.doc.toString());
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
        EditorView.contentAttributes.of({ "aria-label": t("Shell编辑器", "Shell editor") }),
      ]),
    });
  }, [language, languageConfig]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      writeStorageItem(STORAGE_KEYS.shellEditorDraft, JSON.stringify({ code, filename }));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [code, filename]);

  useEffect(() => {
    const saveDraft = () => {
      writeStorageItem(STORAGE_KEYS.shellEditorDraft, JSON.stringify(draftRef.current));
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
    view.focus();
  }

  async function handleImport(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!/\.(sh|bash|zsh)$/i.test(file.name)) {
      toast(t("请选择 .sh、.bash 或 .zsh 文件。", "Choose a .sh, .bash, or .zsh file."), "error");
      return;
    }
    const view = editorRef.current;
    const sourceDoc = view?.state.doc;
    try {
      const imported = await readFileAsText(file);
      if (!view || editorRef.current !== view) return;
      if (view.state.doc !== sourceDoc) {
        toast(t("代码已更新，请重新导入文件。", "Code changed. Import the file again."));
        return;
      }
      replaceCode(imported, file.name);
      toast(t("Shell 文件已导入。", "Shell file imported."), "success");
    } catch {
      toast(t("文件读取失败，请重试。", "Could not read the file. Try again."), "error");
    }
  }

  function handleDownload() {
    const name = filename.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g, "_") || "script.sh";
    const downloadName = /\.(sh|bash|zsh)$/i.test(name) ? name : `${name}.sh`;
    downloadTextFile(downloadName, code);
    setFilename(downloadName);
    toast(t("Shell 文件已下载。", "Shell file downloaded."), "success");
  }

  async function handleCopy() {
    try {
      await copyText(code);
      toast(t("代码已复制。", "Code copied."), "success");
    } catch {
      toast(t("复制失败，请在编辑器内选择代码后复制。", "Copy failed. Select and copy the code in the editor."), "error");
    }
  }

  return (
    <Card className="php-editor shell-editor">
      <div className="php-editor__toolbar">
        <div className="php-editor__file">
          <span className="php-editor__file-icon" aria-hidden="true"><FileCode size={19} /></span>
          <label className="php-editor__filename-label">
            <span className="php-editor__label">{t("文件名", "Filename")}</span>
            <Input value={filename} onChange={(event) => setFilename(event.target.value)} aria-label={t("Shell 文件名", "Shell filename")} />
          </label>
        </div>
        <div className="php-editor__actions">
          <Button variant="ghost" size="sm" onClick={() => replaceCode("#!/usr/bin/env bash\n\n", "untitled.sh")}><FilePlus2 size={15} />{t("新建", "New")}</Button>
          <Button variant="ghost" size="sm" onClick={() => fileInputRef.current.click()}><Upload size={15} />{t("导入", "Import")}</Button>
          <Button variant="ghost" size="sm" onClick={() => replaceCode(SHELL_SAMPLE, "script.sh")}>{t("示例", "Example")}</Button>
          <span className="php-editor__divider" aria-hidden="true" />
          <Button variant="outline" size="sm" onClick={handleCopy}><Copy size={15} />{t("复制", "Copy")}</Button>
          <Button variant="outline" size="sm" onClick={handleDownload}><Download size={15} />{t("下载 Shell", "Download Shell")}</Button>
        </div>
        <input ref={fileInputRef} type="file" accept=".sh,.bash,.zsh" aria-label={t("导入 Shell 文件", "Import Shell file")} hidden onChange={handleImport} />
      </div>
      <div className="php-editor__meta">
        <span>{t("本地编辑 · 代码不上传", "Local editing · No code uploads")}</span>
      </div>
      <div className="php-editor__host" ref={editorHostRef} />
      <div className="php-editor__status">
        <span>{t(`第 ${cursor.line} 行，第 ${cursor.column} 列`, `Ln ${cursor.line}, Col ${cursor.column}`)}<span className="php-editor__status-separator">·</span>{t(`共 ${cursor.lines} 行`, `${cursor.lines} lines`)}</span>
        <span>Shell<span className="php-editor__status-separator">·</span>UTF-8<span className="php-editor__status-separator">·</span>{t("4 空格", "4 spaces")}</span>
      </div>
      <div className="php-editor__notes">
        <span>{t("支持 Bash / sh / zsh 脚本编辑；脚本不会在浏览器中执行。", "Edit Bash / sh / zsh scripts; scripts are not executed in the browser.")}</span>
        <span>{t("允许偏好存储后，草稿仅保存在当前浏览器。", "Allow preference storage to keep drafts in this browser.")}</span>
        <span>{t("查找替换：Ctrl/Cmd + F · 撤销：Ctrl/Cmd + Z", "Find and replace: Ctrl/Cmd + F · Undo: Ctrl/Cmd + Z")}</span>
      </div>
    </Card>
  );
}
