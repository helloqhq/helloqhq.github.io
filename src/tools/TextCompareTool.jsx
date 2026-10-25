import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AlignJustify,
  ArrowDown,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Asterisk,
  ChevronDown,
  Copy,
  Download,
  Equal,
  FileText,
  FolderOpen,
  GitCompare,
  ListFilter,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  Settings2,
  Unlock,
  X,
} from "lucide-react";
import { useToast } from "../components/toast";
import { readStorageItem, writeStorageItem } from "../lib/consent";
import {
  DEFAULT_RULES,
  compareTexts,
  comparisonForDisplay,
  getVisibleRows,
  copyRange,
} from "../lib/text-compare";
import {
  ENCODINGS,
  createTextDocument,
  updateTextDocument,
  readCompareFile,
  encodeTextDocument,
  downloadBytes,
  buildCompareReport,
  serializeCompareSession,
  parseCompareSession,
} from "../lib/text-compare-files";
import { TextCompareEditor } from "./TextCompareEditor";
import { Check, CompareDialog, RulesDialog } from "./TextCompareDialogs";
import {
  comparisonStatus,
  comparisonError,
  comparisonWarning,
} from "../lib/text-compare-messages";
import "./text-compare.css";

const PREFS_KEY = "online-toolbox.text-compare-preferences";
const SESSIONS_KEY = "online-toolbox.text-compare-sessions";
const EMPTY = compareTexts("", "");
const DEFAULT_SETTINGS = {
  layout: "auto",
  lineNumbers: true,
  whitespace: false,
  syntax: true,
  wrap: false,
  fontSize: 13,
  tabSize: 4,
  spaces: false,
  fullEdit: true,
  ruler: false,
  thumbnail: true,
  details: "text",
  webpages: false,
  fileInfo: true,
  toolbar: true,
  sync: true,
  context: 3,
  showContext: false,
  ignoreMinor: false,
  filter: "all",
};
const FORMATS = [
  {
    name: "Plain text",
    mask: "*.txt;*.log;*.csv;*.ini",
    syntax: "text",
    tabSize: 4,
  },
  {
    name: "JavaScript",
    mask: "*.js;*.jsx;*.mjs;*.cjs",
    syntax: "javascript",
    tabSize: 2,
  },
  { name: "TypeScript", mask: "*.ts;*.tsx", syntax: "typescript", tabSize: 2 },
  { name: "JSON", mask: "*.json;*.jsonc", syntax: "json", tabSize: 2 },
  { name: "Python", mask: "*.py", syntax: "python", tabSize: 4 },
  { name: "HTML", mask: "*.html;*.htm;*.vue", syntax: "html", tabSize: 2 },
  { name: "CSS", mask: "*.css;*.scss", syntax: "css", tabSize: 2 },
  { name: "XML", mask: "*.xml;*.svg", syntax: "xml", tabSize: 2 },
  { name: "SQL", mask: "*.sql", syntax: "sql", tabSize: 2 },
  { name: "PHP", mask: "*.php", syntax: "php", tabSize: 4 },
  { name: "Markdown", mask: "*.md;*.markdown", syntax: "markdown", tabSize: 2 },
  {
    name: "C/C++",
    mask: "*.c;*.cpp;*.cc;*.h;*.hpp",
    syntax: "cpp",
    tabSize: 4,
  },
  { name: "Java", mask: "*.java", syntax: "java", tabSize: 4 },
  { name: "Go", mask: "*.go", syntax: "go", tabSize: 4 },
  { name: "Rust", mask: "*.rs", syntax: "rust", tabSize: 4 },
  { name: "Shell", mask: "*.sh;*.bash;*.zsh", syntax: "shell", tabSize: 4 },
  { name: "YAML", mask: "*.yaml;*.yml", syntax: "yaml", tabSize: 2 },
];
const SAMPLE_LEFT = `// Application settings\nconst app = {\n  name: "UTool",\n  version: "1.0",\n  theme: "light",\n  language: "zh",\n};\n\nfunction greet(name) {\n  return "Hello, " + name;\n}\n`;
const SAMPLE_RIGHT = `// Application settings\nconst app = {\n  name: "UTool",\n  version: "2.0",\n  theme: "light",\n  language: "en",\n  autosave: false,\n};\n\nfunction greet(name) {\n  return "Welcome, " + name;\n}\n`;
function readPreferences() {
  try {
    const p = JSON.parse(readStorageItem(PREFS_KEY, { fallback: "{}" }));
    return {
      rules: { ...DEFAULT_RULES, commentStyle: "auto", ...p.rules },
      settings: { ...DEFAULT_SETTINGS, ...p.settings },
      formats: Array.isArray(p.formats) ? p.formats : FORMATS,
    };
  } catch {
    return {
      rules: { ...DEFAULT_RULES, commentStyle: "auto" },
      settings: DEFAULT_SETTINGS,
      formats: FORMATS,
    };
  }
}
function readSessions() {
  try {
    const data = JSON.parse(
      readStorageItem(SESSIONS_KEY, { category: "necessary", fallback: "[]" }),
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
const isDirty = (doc) =>
  doc.text !== doc.originalText ||
  doc.encoding !== doc.originalEncoding ||
  doc.bom !== doc.originalBom ||
  (doc.originalEndings &&
    doc.endings.join("") !== doc.originalEndings.join(""));
function linesOf(text) {
  return text === "" ? [] : text.split("\n");
}
function detectFormat(name, formats) {
  return (
    formats.find((format) =>
      format.mask.split(/[;,\s]+/).some((mask) => {
        try {
          return new RegExp(
            "^" +
              mask
                .replace(/[.+^${}()|[\]\\]/g, "\\$&")
                .replaceAll("*", ".*")
                .replaceAll("?", ".") +
              "$",
            "i",
          ).test(name);
        } catch {
          return false;
        }
      }),
    ) || FORMATS[0]
  );
}
function ToolbarButton({
  icon: Icon,
  children,
  onClick,
  active,
  disabled,
  title,
  className = "",
}) {
  return (
    <button
      type="button"
      className={`tc-tool ${active ? "is-active" : ""} ${className}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-pressed={active === undefined ? undefined : active}
    >
      {Icon && <Icon size={18} strokeWidth={1.7} />}
      <span>{children}</span>
    </button>
  );
}
function Menu({ label, items }) {
  const ref = useRef(null);
  useEffect(() => {
    function close(event) {
      if (!ref.current?.contains(event.target))
        ref.current?.removeAttribute("open");
    }
    function escape(event) {
      if (event.key === "Escape" && ref.current?.open) {
        ref.current.removeAttribute("open");
        ref.current.querySelector("summary")?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <details className="tc-menu" name="text-compare-menu" ref={ref}>
      <summary
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            ref.current.open = true;
            requestAnimationFrame(() =>
              ref.current.querySelector("button:not(:disabled)")?.focus(),
            );
          }
        }}
      >
        {label}
        <ChevronDown size={11} />
      </summary>
      <div
        className="tc-menu__list"
        role="menu"
        onKeyDown={(event) => {
          const buttons = [
            ...event.currentTarget.querySelectorAll("button:not(:disabled)"),
          ];
          const index = buttons.indexOf(document.activeElement);
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            buttons[
              event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : (index +
                      (event.key === "ArrowDown" ? 1 : -1) +
                      buttons.length) %
                    buttons.length
            ]?.focus();
          }
        }}
      >
        {items.map((item, i) =>
          item === null ? (
            <hr key={i} />
          ) : (
            <button
              key={i}
              role="menuitem"
              disabled={item.disabled}
              title={item.title}
              onClick={() => {
                ref.current.removeAttribute("open");
                item.action();
              }}
            >
              <span>
                {item.checked ? "✓ " : ""}
                {item.label}
              </span>
              {item.shortcut && <kbd>{item.shortcut}</kbd>}
            </button>
          ),
        )}
      </div>
    </details>
  );
}

export function TextCompareTool({ language = "zh" }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const [preferences] = useState(readPreferences);
  const [rules, setRules] = useState(preferences.rules);
  const [settings, setSettings] = useState(preferences.settings);
  const [formats, setFormats] = useState(preferences.formats);
  const [docs, setDocs] = useState(() => ({
    left: createTextDocument("", { name: "left.txt" }),
    right: createTextDocument("", { name: "right.txt" }),
  }));
  const [rawResult, setResult] = useState(EMPTY);
  const result = useMemo(
    () =>
      comparisonForDisplay(rawResult, {
        ignoreMinor: settings.ignoreMinor,
        independentLines: rules.independentLines,
        leftText: docs.left.text,
        rightText: docs.right.text,
      }),
    [
      rawResult,
      settings.ignoreMinor,
      rules.independentLines,
      docs.left.text,
      docs.right.text,
    ],
  );
  const [compared, setCompared] = useState({
    left: "",
    right: "",
    rules: preferences.rules,
    revision: 0,
  });
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState("left");
  const [editorSizes, setEditorSizes] = useState({
    left: { content: 0, chrome: 94 },
    right: { content: 0, chrome: 94 },
  });
  const [selectedRow, setSelectedRow] = useState(0);
  const [cursor, setCursor] = useState({
    left: { line: 0, column: 0 },
    right: { line: 0, column: 0 },
  });
  const [anchors, setAnchors] = useState([]);
  const [isolated, setIsolated] = useState([]);
  const [ignored, setIgnored] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [edits, setEdits] = useState({ left: [], right: [] });
  const [locked, setLocked] = useState(false);
  const [readOnly, setReadOnly] = useState({ left: false, right: false });
  const [dialog, setDialog] = useState(null);
  const [sessions, setSessions] = useState(readSessions);
  const [sessionName, setSessionName] = useState("");
  const [pendingAlign, setPendingAlign] = useState(null);
  const [contextMenu, setContextMenu] = useState(null);
  const [largeApproved, setLargeApproved] = useState(false);
  const [ioBusy, setIoBusy] = useState(null);
  const [viewTop, setViewTop] = useState(0);
  const [split, setSplit] = useState(50);
  const [expandedRows, setExpandedRows] = useState([]);
  const [reviewRange, setReviewRange] = useState(null);
  const copying = useRef(false);
  const root = useRef(null);
  const [workspaceTop, setWorkspaceTop] = useState(132);
  useLayoutEffect(() => {
    let frame = 0;
    const measure = () => {
      if (!root.current) return;
      // Use the document position so scrolling to the introduction never resizes the editor.
      const top = Math.max(
        0,
        Math.ceil(root.current.getBoundingClientRect().top + window.scrollY),
      );
      setWorkspaceTop((previous) => (previous === top ? previous : top));
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    for (const target of [
      root.current,
      root.current.closest(".main-column"),
      root.current.closest(".content-frame"),
    ]) {
      if (target) observer.observe(target);
    }
    window.addEventListener("resize", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);
  const editors = { left: useRef(null), right: useRef(null) };
  const fileInputs = { left: useRef(null), right: useRef(null) };
  const sessionInput = useRef(null);
  const job = useRef(null);
  const pendingTimer = useRef(null);
  const sortJob = useRef(null);
  const syncFrame = useRef(null);
  const latest = useRef(null);
  const state = {
    docs,
    rules,
    settings,
    active,
    result,
    locked,
    readOnly,
    selectedRow,
    anchors,
    isolated,
    ignored,
    bookmarks,
    dialog,
  };
  latest.current = state;
  const valid =
    compared.left === docs.left.text &&
    compared.right === docs.right.text &&
    compared.rules === rules &&
    compared.revision === revision &&
    !busy &&
    !cancelled;
  const large = useMemo(
    () =>
      [docs.left.text, docs.right.text].some(
        (text) =>
          new Blob([text]).size > 10 * 1024 * 1024 ||
          (text.match(/\n/g)?.length || 0) +
            (text && !text.endsWith("\n") ? 1 : 0) >
            100000,
      ),
    [docs.left.text, docs.right.text],
  );
  const visibleRows = useMemo(() => {
    if (!valid) return [];
    const rows = getVisibleRows(result, {
      filter:
        settings.showContext && settings.filter === "all"
          ? "differences"
          : settings.filter,
      context: settings.showContext ? settings.context : 0,
      ignoreMinor: settings.ignoreMinor,
    }).map((row) => row.index);
    return [
      ...new Set([
        ...rows,
        ...expandedRows.filter(
          (i) => i < result.rows.length && !result.rows[i].hiddenTerminal,
        ),
        ...result.rows.flatMap((row, i) =>
          reviewRange &&
          row[reviewRange.side] !== null &&
          row[reviewRange.side] >= reviewRange.from &&
          row[reviewRange.side] <= reviewRange.to &&
          !row.hiddenTerminal
            ? [i]
            : [],
        ),
      ]),
    ].sort((a, b) => a - b);
  }, [
    result,
    valid,
    settings.filter,
    settings.showContext,
    settings.context,
    settings.ignoreMinor,
    expandedRows,
    reviewRange,
  ]);
  useEffect(
    () => setExpandedRows([]),
    [
      docs.left.text,
      docs.right.text,
      settings.filter,
      settings.showContext,
      settings.ignoreMinor,
    ],
  );
  const leftLines = useMemo(() => linesOf(docs.left.text), [docs.left.text]);
  const rightLines = useMemo(() => linesOf(docs.right.text), [docs.right.text]);
  const activeDoc = docs[active];
  const activeEditor = () => editors[latest.current.active].current;
  const setSetting = (key, value) => {
    if (["filter", "showContext", "ignoreMinor"].includes(key))
      setReviewRange(null);
    setSettings((old) => ({ ...old, [key]: value }));
  };
  const showError = (e, context) => {
    const message = comparisonError(e, language, context);
    const openDialog = latest.current.dialog;
    if (
      context !== "workspace" &&
      openDialog &&
      !["confirm", "prompt"].includes(openDialog.type)
    ) {
      setError("");
      setDialog((current) =>
        current ? { ...current, error: message } : current,
      );
    } else setError(message);
  };
  const ask = (message, options = {}) =>
    new Promise((resolve) =>
      setDialog({ type: "confirm", message, ...options, resolve }),
    );
  const chooseText = (title, value = "", options = {}) =>
    new Promise((resolve) =>
      setDialog({ type: "prompt", title, value, ...options, resolve }),
    );
  function closeDialog() {
    sortJob.current?.terminate();
    sortJob.current = null;
    if (dialog?.resolve)
      dialog.resolve(dialog.type === "confirm" ? false : null);
    setDialog(null);
  }
  function stopJob() {
    clearTimeout(pendingTimer.current);
    job.current?.terminate();
    job.current = null;
    setBusy(false);
  }
  function recompare() {
    setReviewRange(null);
    setCancelled(false);
    setError("");
    setRevision((old) => old + 1);
  }

  useEffect(() => {
    writeStorageItem(
      PREFS_KEY,
      JSON.stringify({ version: 1, rules, settings, formats }),
    );
  }, [rules, settings, formats]);
  useEffect(() => {
    const dirty = isDirty(docs.left) || isDirty(docs.right);
    function beforeUnload(event) {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [docs]);
  useEffect(() => {
    job.current?.terminate();
    job.current = null;
    setCancelled(false);
    setError("");
    if (large && !largeApproved) {
      setBusy(false);
      return;
    }
    setBusy(true);
    const timer = setTimeout(() => {
      pendingTimer.current = null;
      try {
        const worker = new Worker(
          new URL("./text-compare.worker.js", import.meta.url),
          { type: "module" },
        );
        job.current = worker;
        worker.onmessage = ({ data }) => {
          if (job.current !== worker) return;
          worker.terminate();
          job.current = null;
          setBusy(false);
          if (data.error) {
            setCompared({ left: null, right: null, rules: null, revision: -1 });
            setError(comparisonError(data.error, language, "worker"));
            return;
          }
          setResult(data.result);
          setCompared({
            left: docs.left.text,
            right: docs.right.text,
            rules,
            revision,
          });
          setSelectedRow((old) =>
            Math.min(old, Math.max(0, data.result.rows.length - 1)),
          );
        };
        worker.onerror = (event) => {
          if (job.current !== worker) return;
          worker.terminate();
          job.current = null;
          setBusy(false);
          setCompared({ left: null, right: null, rules: null, revision: -1 });
          setError(comparisonError(event, language, "worker"));
        };
        worker.postMessage({
          id: revision,
          left: docs.left.text,
          right: docs.right.text,
          rules,
          options: {
            anchors,
            isolated,
            ignored,
            leftEndings: docs.left.endings,
            rightEndings: docs.right.endings,
            leftFormat: docs.left.format || docs.left.name,
            rightFormat: docs.right.format || docs.right.name,
          },
        });
      } catch (error) {
        job.current?.terminate();
        job.current = null;
        setBusy(false);
        setCompared({ left: null, right: null, rules: null, revision: -1 });
        setError(comparisonError(error, language, "worker"));
      }
    }, 160);
    pendingTimer.current = timer;
    return () => {
      clearTimeout(timer);
      job.current?.terminate();
      job.current = null;
    };
  }, [
    docs.left.text,
    docs.right.text,
    docs.left.endings,
    docs.right.endings,
    rules,
    anchors,
    isolated,
    ignored,
    revision,
    largeApproved,
    docs.left.format,
    docs.right.format,
    docs.left.name,
    docs.right.name,
  ]);
  useEffect(
    () => () => {
      clearTimeout(pendingTimer.current);
      job.current?.terminate();
      sortJob.current?.terminate();
      cancelAnimationFrame(syncFrame.current);
    },
    [],
  );
  useEffect(() => {
    function close() {
      setContextMenu(null);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);

  function changeText(side, text, changes) {
    if (!copying.current) setReviewRange(null);
    if (locked || readOnly[side]) return;
    setDocs((old) => ({
      ...old,
      [side]: updateTextDocument(old[side], text, changes),
    }));
    const line = editors[side].current?.getCursor()?.line ?? 0;
    setEdits((old) => ({
      ...old,
      [side]: [...new Set([...old[side], line])].sort((a, b) => a - b),
    }));
    // Manual alignment refers to specific lines: discard affected directives rather than attach them to unrelated text.
    if (
      changes?.some(
        (c) =>
          c.insert.includes("\n") ||
          docs[side].text.slice(c.from, c.to).includes("\n"),
      )
    ) {
      setAnchors([]);
      setIsolated([]);
      setIgnored([]);
      setBookmarks((old) => old.filter((b) => b.side !== side));
    }
  }
  function replaceText(side, text) {
    if (locked || readOnly[side]) {
      showError(Error(t("此侧为只读。", "This side is read-only.")));
      return;
    }
    editors[side].current?.replaceDocument(text);
  }
  async function replaceDocument(side, doc, confirm = true) {
    setReviewRange(null);
    if (locked) return false;
    if (
      confirm &&
      isDirty(latest.current.docs[side]) &&
      !(await ask(
        t(
          "当前侧有未保存的修改，替换后这些修改将丢失。",
          "Unsaved changes on this side will be lost when its text is replaced.",
        ),
        {
          title: t(
            side === "left" ? "替换左侧文本？" : "替换右侧文本？",
            `Replace ${side} text?`,
          ),
          confirmLabel: t("替换文本", "Replace text"),
        },
      ))
    )
      return false;
    setDocs((old) => ({ ...old, [side]: { ...doc, id: crypto.randomUUID() } }));
    setAnchors([]);
    setIsolated([]);
    setIgnored([]);
    setBookmarks((old) => old.filter((b) => b.side !== side));
    setEdits((old) => ({ ...old, [side]: [] }));
    setLargeApproved(false);
    setError("");
    return true;
  }
  async function loadFile(side, file, encoding = "auto", entry, handle) {
    if (!file || locked) return;
    setIoBusy(side);
    try {
      if (
        file.size > 10 * 1024 * 1024 &&
        !(await ask(
          t(
            "文件较大，读取和对比可能需要更长时间。",
            "This large file may take longer to read and compare.",
          ),
          {
            title: t("打开大文件？", "Open a large file?"),
            confirmLabel: t("继续读取", "Read file"),
          },
        ))
      )
        return;
      const loaded = await readCompareFile(file, encoding, entry);
      if (loaded.entries) {
        setDialog({ type: "archive", side, archive: loaded });
        return;
      }
      await replaceDocument(side, {
        ...loaded,
        file,
        handle: loaded.extracted || loaded.archiveEntry ? undefined : handle,
      });
    } catch (e) {
      if (/Invalid .* input/.test(e.message)) {
        setError("");
        setDialog({
          type: "decode",
          error: comparisonError(e, language),
          side,
          file,
          handle,
          entry,
          encoding: encoding === "auto" ? "gb18030" : encoding,
        });
      } else showError(e, "workspace");
    } finally {
      setIoBusy(null);
    }
  }
  async function openFile(side = active) {
    if (locked) return;
    if (window.showOpenFilePicker) {
      try {
        const [handle] = await window.showOpenFilePicker();
        await loadFile(side, await handle.getFile(), "auto", undefined, handle);
      } catch (e) {
        if (e.name !== "AbortError") showError(e);
      }
    } else fileInputs[side].current?.click();
  }
  async function saveFile(side = active, saveAs = false) {
    const doc = docs[side];
    if (readOnly[side] || locked) return;
    try {
      const bytes = await encodeTextDocument(doc);
      let handle = !saveAs && !doc.extracted ? doc.handle : null;
      if (!handle && window.showSaveFilePicker)
        handle = await window.showSaveFilePicker({
          suggestedName: doc.extracted
            ? doc.name.replace(/\.[^.]+$/, "") + ".txt"
            : doc.name,
        });
      if (handle) {
        const writable = await handle.createWritable();
        await writable.write(bytes);
        await writable.close();
      } else
        downloadBytes(
          doc.extracted ? doc.name.replace(/\.[^.]+$/, "") + ".txt" : doc.name,
          bytes,
        );
      setDocs((old) =>
        old[side].id !== doc.id
          ? old
          : {
              ...old,
              [side]: {
                ...old[side],
                name: handle?.name || doc.name,
                handle,
                originalText: doc.text,
                originalEncoding: doc.encoding,
                originalBom: doc.bom,
                originalEndings: [...doc.endings],
                originalBytes: bytes,
                extracted: false,
              },
            },
      );
      toast(
        handle
          ? t(
              `${side === "left" ? "左侧" : "右侧"}文件已保存。`,
              `${side === "left" ? "Left" : "Right"} file saved.`,
            )
          : t(
              `已发起${side === "left" ? "左侧" : "右侧"}文件下载。`,
              `${side === "left" ? "Left" : "Right"} file download started.`,
            ),
        "success",
      );
    } catch (e) {
      if (e.name !== "AbortError") showError(e);
    }
  }
  async function openClipboard(side = active) {
    try {
      const text = await navigator.clipboard.readText();
      await replaceDocument(
        side,
        createTextDocument(text, { name: t("剪贴板.txt", "clipboard.txt") }),
      );
    } catch (e) {
      showError(e, "clipboard");
    }
  }
  async function reloadFiles() {
    if (locked) return;
    if (
      (isDirty(docs.left) || isDirty(docs.right)) &&
      !(await ask(
        t(
          "两侧未保存的修改将丢失。",
          "Unsaved changes on both sides will be lost.",
        ),
        {
          title: t("重新载入两侧？", "Reload both sides?"),
          confirmLabel: t("重新载入", "Reload both sides"),
        },
      ))
    )
      return;
    for (const side of ["left", "right"]) {
      const doc = docs[side];
      try {
        if (doc.handle) {
          await replaceDocument(
            side,
            {
              ...(await readCompareFile(
                await doc.handle.getFile(),
                doc.encoding,
              )),
              handle: doc.handle,
            },
            false,
          );
        } else if (doc.file)
          await replaceDocument(
            side,
            {
              ...(await readCompareFile(
                doc.file,
                doc.encoding,
                doc.archiveEntry,
              )),
              file: doc.file,
            },
            false,
          );
        else
          await replaceDocument(
            side,
            createTextDocument(doc.originalText || "", {
              name: doc.name,
              encoding: doc.originalEncoding,
              bom: doc.originalBom,
              endings: doc.originalEndings || doc.endings,
            }),
            false,
          );
      } catch (e) {
        showError(e);
      }
    }
  }
  async function clearSession() {
    if (locked) return;
    if (
      (isDirty(docs.left) || isDirty(docs.right)) &&
      !(await ask(
        t(
          "两侧文本和当前设置的手动对齐等标记将被清除，未保存的修改将丢失。",
          "Both texts and manual alignment markers will be cleared. Unsaved changes will be lost.",
        ),
        {
          title: t("清空两侧文本？", "Clear both texts?"),
          confirmLabel: t("清空文本", "Clear texts"),
        },
      ))
    )
      return;
    setDocs({
      left: createTextDocument("", {
        name: "left.txt",
        id: crypto.randomUUID(),
      }),
      right: createTextDocument("", {
        name: "right.txt",
        id: crypto.randomUUID(),
      }),
    });
    setAnchors([]);
    setIsolated([]);
    setIgnored([]);
    setBookmarks([]);
    setSessionName("");
    setSelectedRow(0);
    setLargeApproved(false);
    setEdits({ left: [], right: [] });
  }
  function swap() {
    if (locked) return;
    setReviewRange(null);
    setDocs({ left: docs.right, right: docs.left });
    setReadOnly({ left: readOnly.right, right: readOnly.left });
    setAnchors(anchors.map((a) => ({ left: a.right, right: a.left })));
    setIsolated(
      isolated.map((a) => ({
        ...a,
        side: a.side === "left" ? "right" : "left",
      })),
    );
    setIgnored(
      ignored.map((a) => ({
        ...a,
        side: a.side === "left" ? "right" : "left",
      })),
    );
    setBookmarks(
      bookmarks.map((a) => ({
        ...a,
        side: a.side === "left" ? "right" : "left",
      })),
    );
    setActive(active === "left" ? "right" : "left");
  }
  function navigate(direction, kind = "section") {
    if (!valid) return;
    let positions;
    if (kind === "edit")
      positions = edits[active]
        .map((line) => result.rows.findIndex((r) => r[active] === line))
        .filter((r) => r >= 0);
    else if (kind === "replacement")
      positions = result.rows.flatMap((row, i) =>
        row.status === "minor" ? [i] : [],
      );
    else if (kind === "difference") {
      const points = result.rows.flatMap((row, i) =>
        row.status !== "same" &&
        !(settings.ignoreMinor && row.status === "minor") &&
        row[active] !== null
          ? (row[`${active}Marks`].length
              ? row[`${active}Marks`]
              : [{ from: 0 }]
            ).map((mark) => ({ row: i, line: row[active], column: mark.from }))
          : [],
      );
      const now = cursor[active];
      const next =
        direction > 0
          ? points.find(
              (p) =>
                p.line > now.line ||
                (p.line === now.line && p.column > now.column),
            ) || points[0]
          : points
              .toReversed()
              .find(
                (p) =>
                  p.line < now.line ||
                  (p.line === now.line && p.column < now.column),
              ) || points.at(-1);
      if (next) {
        setSelectedRow(next.row);
        editors[active].current?.goToLine(next.line, next.column);
        return;
      }
      positions = result.rows.flatMap((row, i) =>
        row.status !== "same" ? [i] : [],
      );
    } else
      positions = result.sections
        .filter((s) => !settings.ignoreMinor || s.status !== "minor")
        .map((s) => s.from);
    if (!positions.length) {
      toast(t("没有可导航的项目。", "No matching locations."));
      return;
    }
    const next =
      direction > 0
        ? (positions.find((p) => p > selectedRow) ?? positions[0])
        : (positions.toReversed().find((p) => p < selectedRow) ??
          positions.at(-1));
    goToRow(next);
  }
  function goToRow(row) {
    if (!result.rows.length) return;
    setSelectedRow(row);
    editors[active].current?.goToRow(row, { focus: false });
    editors[active === "left" ? "right" : "left"].current?.goToRow(row, {
      focus: false,
      preserveCursor: true,
    });
    editors[active].current?.focus();
  }
  function selectedRange() {
    const selection = activeEditor()?.getSelection();
    if (
      selection &&
      cursor[active].row === selectedRow &&
      selection.from !== selection.to
    ) {
      const selected = result.rows.flatMap((r, i) =>
        r[active] !== null &&
        r[active] >= selection.fromLine &&
        r[active] <= selection.toLine
          ? [i]
          : [],
      );
      if (selected.length) return { from: selected[0], to: selected.at(-1) };
    }
    const section = result.sections.find(
      (s) => selectedRow >= s.from && selectedRow <= s.to,
    );
    return section || { from: selectedRow, to: selectedRow };
  }
  async function copyTo(source, lineOnly = false, all = false) {
    if (!valid || !result.rows.length) return;
    const target = source === "left" ? "right" : "left";
    if (locked || readOnly[target]) return;
    if (
      all &&
      !(await ask(
        t(
          `目标侧的全部文本将被${source === "left" ? "左侧" : "右侧"}文本替换，可在目标侧撤销。`,
          `All text on the ${target} will be replaced with the ${source} text. Undo on the target side to restore it.`,
        ),
        {
          title: t(
            `用${source === "left" ? "左侧" : "右侧"}整份文本替换${target === "left" ? "左侧" : "右侧"}？`,
            `Replace all ${target} text with the ${source} text?`,
          ),
          confirmLabel: t(
            `替换${target === "left" ? "左侧" : "右侧"}文本`,
            `Replace ${target} text`,
          ),
        },
      ))
    )
      return;
    try {
      const range = all
        ? { from: 0, to: result.rows.length - 1 }
        : lineOnly
          ? { from: selectedRow, to: selectedRow }
          : selectedRange();
      const next = copyRange(
        docs.left.text,
        docs.right.text,
        result,
        range.from,
        range.to,
        source,
      );
      const copiedLines = result.rows
        .slice(range.from, range.to + 1)
        .map((row) => row[source])
        .filter((line) => line !== null);
      setReviewRange(
        copiedLines.length
          ? { side: source, from: copiedLines[0], to: copiedLines.at(-1) }
          : null,
      );
      copying.current = true;
      try {
        replaceText(target, next);
      } finally {
        copying.current = false;
      }
      toast(
        t(
          `已复制到${target === "left" ? "左侧" : "右侧"}，可在该侧撤销。`,
          `Copied to the ${target}. Undo on that side to restore it.`,
        ),
        "success",
      );
    } catch (e) {
      showError(e);
    }
  }
  function onCursor(side, position) {
    setCursor((old) => ({ ...old, [side]: position }));
    if (
      position.row >= 0 &&
      (side === active || editors[side].current?.view?.hasFocus)
    )
      setSelectedRow(position.row);
    if (pendingAlign && side !== pendingAlign.side) {
      const point = {
        [pendingAlign.side]: pendingAlign.line,
        [side]: position.line,
      };
      const next = [
        ...anchors.filter(
          (a) => a.left !== point.left && a.right !== point.right,
        ),
        point,
      ].sort((a, b) => a.left - b.left);
      if (next.some((a, i) => i && a.right <= next[i - 1].right))
        showError(
          Error(
            t(
              "对齐点不能交叉，请先清除冲突对齐点。",
              "Alignment anchors cannot cross. Clear conflicting anchors first.",
            ),
          ),
        );
      else setAnchors(next);
      setPendingAlign(null);
    }
  }
  function onScroll(side, position) {
    setViewTop(position.row || 0);
    if (!settings.sync || syncFrame.current) return;
    const other = side === "left" ? "right" : "left";
    if (position.row !== undefined)
      editors[other].current?.scrollToRow(position.row);
    else editors[other].current?.scrollToRatio(position.ratio);
    syncFrame.current = requestAnimationFrame(() => {
      syncFrame.current = null;
    });
  }
  function isolateSelection() {
    const selection = activeEditor()?.getSelection();
    if (!selection || locked) return;
    setIsolated([
      ...isolated,
      { side: active, from: selection.fromLine, to: selection.toLine },
    ]);
  }
  function ignoreSelection() {
    const range = selectedRange();
    const lines = result.rows
      .slice(range.from, range.to + 1)
      .map((r) => r[active])
      .filter((v) => v !== null);
    if (lines.length)
      setIgnored([
        ...ignored,
        { side: active, from: lines[0], to: lines.at(-1) },
      ]);
  }
  function toggleBookmark(number) {
    const line = cursor[active].line;
    const exists = bookmarks.find((b) => b.side === active && b.line === line);
    if (exists) setBookmarks(bookmarks.filter((b) => b !== exists));
    else {
      const id =
        number ??
        Array.from({ length: 10 }, (_, i) => i).find(
          (i) => !bookmarks.some((b) => b.number === i),
        );
      if (id === undefined) {
        showError(Error(t("最多 10 个书签。", "Up to 10 bookmarks.")));
        return;
      }
      setBookmarks([
        ...bookmarks.filter((b) => b.number !== id),
        { side: active, line, number: id },
      ]);
    }
  }
  async function addReplacement() {
    const row = result.rows[selectedRow];
    if (!row || row.left === null || row.right === null) return;
    setRules((old) => ({
      ...old,
      replacements: [
        ...(old.replacements || []),
        {
          left: leftLines[row.left],
          right: rightLines[row.right],
          regex: false,
          flags: "g",
        },
      ],
    }));
    setDialog({ type: "rules" });
  }
  function convert(action) {
    let text = activeDoc.text;
    if (action === "trim") text = text.replace(/[\t ]+$/gm, "");
    if (action === "tabs")
      text = text.replace(
        /^ +/gm,
        (v) =>
          "\t".repeat(Math.floor(v.length / settings.tabSize)) +
          " ".repeat(v.length % settings.tabSize),
      );
    if (action === "spaces")
      text = text
        .split("\n")
        .map((line) => {
          let column = 0;
          return [...line]
            .map((c) => {
              if (c === "\t") {
                const n = settings.tabSize - (column % settings.tabSize);
                column += n;
                return " ".repeat(n);
              }
              column++;
              return c;
            })
            .join("");
        })
        .join("\n");
    replaceText(active, text);
  }
  function setLineEnding(side, value) {
    if (locked || readOnly[side]) return;
    const ending = { lf: "\n", crlf: "\r\n", cr: "\r" }[value];
    setDocs((old) => ({
      ...old,
      [side]: {
        ...old[side],
        endings: old[side].endings.map(() => ending),
        defaultEnding: ending,
        originalEndings: old[side].originalEndings || [...old[side].endings],
      },
    }));
  }
  async function saveSession(asNew = false) {
    const name = await chooseText(
      t("比较记录名称", "Comparison record name"),
      asNew ? "" : sessionName || `${docs.left.name} ↔ ${docs.right.name}`,
      {
        hint: t(
          "保存两侧文本和比较设置，仅存于此浏览器。原文件需另行保存。",
          "Save both texts and comparison settings in this browser. Save the source files separately.",
        ),
        confirmLabel: t("保存记录", "Save record"),
      },
    );
    if (name === null || !name.trim()) return;
    try {
      const data = serializeCompareSession({
        name: name.trim(),
        left: docs.left,
        right: docs.right,
        rules,
        settings,
        formats,
        bookmarks,
        anchors,
        isolated,
        ignored,
        readOnly,
      });
      const next = [
        { name: name.trim(), savedAt: new Date().toISOString(), data },
        ...sessions.filter((s) => s.name !== name.trim()),
      ];
      if (
        !writeStorageItem(SESSIONS_KEY, JSON.stringify(next), {
          category: "necessary",
        })
      )
        throw Error(
          t(
            "本机存储不可用或空间不足，请导出比较记录文件。",
            "Local storage is unavailable or full. Export a comparison record file instead.",
          ),
        );
      setSessions(next);
      setSessionName(name.trim());
      toast(
        t(
          "比较记录已保存在此浏览器。",
          "Comparison record saved in this browser.",
        ),
        "success",
      );
    } catch (e) {
      showError(e);
    }
  }
  async function restoreSession(data) {
    try {
      const parsed = parseCompareSession(data);
      setReviewRange(null);
      if (
        (isDirty(docs.left) || isDirty(docs.right)) &&
        !(await ask(
          t(
            "载入此比较记录将替换两侧文本和比较设置，当前未保存的修改将丢失。",
            "Loading this record replaces both texts and comparison settings. Current unsaved changes will be lost.",
          ),
          {
            title: t("载入比较记录？", "Load comparison record?"),
            confirmLabel: t("载入记录", "Load record"),
          },
        ))
      )
        return;
      setDocs({
        left: { ...parsed.left, id: crypto.randomUUID() },
        right: { ...parsed.right, id: crypto.randomUUID() },
      });
      setRules({ ...DEFAULT_RULES, ...parsed.rules });
      setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      if (Array.isArray(parsed.formats)) setFormats(parsed.formats);
      setBookmarks(parsed.bookmarks || []);
      setAnchors(parsed.anchors || []);
      setIsolated(parsed.isolated || []);
      setIgnored(parsed.ignored || []);
      setReadOnly(parsed.readOnly || { left: false, right: false });
      setLocked(false);
      setSessionName(parsed.name || "");
      setLargeApproved(false);
      setDialog(null);
      setEdits({ left: [], right: [] });
    } catch (e) {
      showError(e);
    }
  }
  function exportSession() {
    try {
      downloadBytes(
        (sessionName || "text-compare") + ".json",
        new TextEncoder().encode(
          serializeCompareSession({
            name: sessionName,
            left: docs.left,
            right: docs.right,
            rules,
            settings,
            formats,
            bookmarks,
            anchors,
            isolated,
            ignored,
            readOnly,
          }),
        ),
        "application/json",
      );
    } catch (e) {
      showError(e);
    }
  }
  function copyOutput(kind) {
    if (!valid) return;
    const rows =
      kind === "intersection"
        ? result.rows.filter((r) => r.status === "same")
        : visibleRows.map((i) => result.rows[i]);
    const text =
      kind === "intersection"
        ? rows
            .map((r) => leftLines[r.left] ?? rightLines[r.right] ?? "")
            .join("\n")
        : [
            t(
              "状态\t左行\t右行\t左侧文本\t右侧文本",
              "Status\tLeft line\tRight line\tLeft text\tRight text",
            ),
            ...rows.map((r) =>
              [
                r.status,
                r.left === null ? "" : r.left + 1,
                r.right === null ? "" : r.right + 1,
                leftLines[r.left] ?? "",
                rightLines[r.right] ?? "",
              ].join("\t"),
            ),
          ].join("\n");
    navigator.clipboard
      .writeText(text)
      .then(() => toast(t("已复制", "Copied"), "success"))
      .catch(showError);
  }
  function exportReport(format, print = false) {
    if (!valid) return;
    try {
      const body = buildCompareReport(
        { left: docs.left, right: docs.right, result, rules },
        format,
      );
      if (print) {
        const frame = document.createElement("iframe");
        frame.className = "tc-print-frame";
        frame.setAttribute(
          "title",
          t("打印比较报告", "Print comparison report"),
        );
        frame.sandbox = "allow-same-origin allow-modals";
        frame.srcdoc = body;
        document.body.append(frame);
        frame.onload = () => {
          frame.contentWindow.focus();
          frame.contentWindow.print();
          setTimeout(() => frame.remove(), 60000);
        };
      } else
        downloadBytes(
          "text-compare." +
            (format === "html" ? "html" : format === "patch" ? "patch" : "txt"),
          new TextEncoder().encode(body),
          format === "html" ? "text/html" : "text/plain",
        );
    } catch (e) {
      showError(e);
    }
  }
  async function sortedCompare() {
    setDialog({ type: "sorted", busy: true });
    try {
      const sorted = await new Promise((resolve, reject) => {
        const worker = new Worker(
          new URL("./text-compare.worker.js", import.meta.url),
          { type: "module" },
        );
        sortJob.current?.terminate();
        sortJob.current = worker;
        worker.onmessage = ({ data }) => {
          worker.terminate();
          data.error ? reject(Error(data.error)) : resolve(data.result);
        };
        worker.onerror = (e) => {
          worker.terminate();
          reject(Error(e.message));
        };
        worker.postMessage({
          id: "sort",
          left: docs.left.text,
          right: docs.right.text,
          rules,
          options: { sortLines: true },
        });
      });
      setDialog((old) =>
        old?.type === "sorted"
          ? { type: "sorted", busy: false, result: sorted }
          : old,
      );
    } catch (e) {
      setDialog(null);
      showError(e, "workspace");
    }
  }
  function example() {
    void (async () => {
      if (locked) return;
      if (
        (isDirty(docs.left) || isDirty(docs.right)) &&
        !(await ask(
          t(
            "加载示例将替换两侧文本，当前未保存的修改将丢失。",
            "Loading the example replaces both texts. Current unsaved changes will be lost.",
          ),
          {
            title: t(
              "用示例替换当前内容？",
              "Replace current content with an example?",
            ),
            confirmLabel: t("加载示例", "Load example"),
          },
        ))
      )
        return;
      setDocs({
        left: createTextDocument(SAMPLE_LEFT, {
          name: "settings-old.js",
          id: crypto.randomUUID(),
        }),
        right: createTextDocument(SAMPLE_RIGHT, {
          name: "settings-new.js",
          id: crypto.randomUUID(),
        }),
      });
      setAnchors([]);
      setIsolated([]);
      setIgnored([]);
      setBookmarks([]);
      setSelectedRow(3);
    })();
  }
  const commandsRef = useRef(null);
  commandsRef.current = {
    saveFile,
    openFile,
    navigate,
    copyTo,
    toggleBookmark,
    recompare,
  };
  useEffect(() => {
    function keydown(e) {
      if (dialog || !root.current?.contains(document.activeElement)) return;
      const mod = e.metaKey || e.ctrlKey;
      const c = commandsRef.current;
      if (e.key === "F7") {
        e.preventDefault();
        c.navigate(e.shiftKey ? -1 : 1, e.altKey ? "difference" : "section");
      } else if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        c.saveFile(undefined, e.shiftKey);
      } else if (mod && e.key.toLowerCase() === "o") {
        e.preventDefault();
        c.openFile();
      } else if (
        mod &&
        e.altKey &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        e.preventDefault();
        c.copyTo(e.key === "ArrowRight" ? "left" : "right", e.shiftKey);
      } else if (mod && e.key === "F2") {
        e.preventDefault();
        c.toggleBookmark();
      } else if (e.key === "Escape") {
        setPendingAlign(null);
        setContextMenu(null);
      }
    }
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [dialog]);
  const editable = !locked && !readOnly[active];
  const item = (zh, en, action, extra = {}) => ({
    label: t(zh, en),
    action,
    ...extra,
  });
  const sessionMenu = [
    item("保存记录", "Save record", () => saveSession(), {
      title: t(
        "在此浏览器保存两侧文本和设置",
        "Save both texts and settings in this browser",
      ),
      shortcut: "",
    }),
    item("另存为新记录", "Save as new record", () => saveSession(true)),
    item("已保存记录", "Saved records", () => {
      setSessions(readSessions());
      setDialog({ type: "sessions" });
    }),
    item("导出记录", "Export record", exportSession, {
      title: t(
        "下载记录文件，供以后导入",
        "Download a record file to import later",
      ),
    }),
    item("导入记录", "Import record", () => sessionInput.current?.click()),
    null,
    item("比较规则", "Comparison rules", () => setDialog({ type: "rules" })),
    item(
      locked ? "解锁内容" : "锁定内容",
      locked ? "Unlock contents" : "Lock contents",
      () => setLocked(!locked),
      { checked: locked },
    ),
    item("清空两侧文本", "Clear both texts", clearSession, {
      disabled: locked,
    }),
    null,
    item("交换两侧", "Swap sides", swap, { disabled: locked }),
    item("重新载入两侧", "Reload files", reloadFiles, { disabled: locked }),
    item("重新对比", "Recompare", recompare),
    null,
    item("比较统计", "Comparison info", () => setDialog({ type: "stats" })),
    item(
      "导出对比报告",
      "Export comparison report",
      () => setDialog({ type: "report" }),
      {
        disabled: !valid,
      },
    ),
  ];
  const fileMenu = [
    item(
      active === "left" ? "打开左侧文件" : "打开右侧文件",
      `Open ${active} file`,
      () => openFile(),
      {
        shortcut: "⌘/Ctrl O",
        disabled: locked,
      },
    ),
    item("从剪贴板载入", "Load from clipboard", () => openClipboard(), {
      title: t(
        "用剪贴板内容替换当前侧全部文本",
        "Replace all text on the active side with clipboard contents",
      ),
      disabled: locked,
    }),
    null,
    item(
      active === "left" ? "保存左侧文件" : "保存右侧文件",
      `Save ${active} file`,
      () => saveFile(),
      {
        shortcut: "⌘/Ctrl S",
        disabled: !editable,
      },
    ),
    item(
      active === "left" ? "左侧文件另存为" : "右侧文件另存为",
      `Save ${active} file as`,
      () => saveFile(active, true),
      {
        shortcut: "⇧ ⌘/Ctrl S",
        disabled: !editable,
      },
    ),
    item(
      readOnly[active] ? "允许编辑" : "禁用编辑",
      readOnly[active] ? "Enable editing" : "Disable editing",
      () => setReadOnly((old) => ({ ...old, [active]: !old[active] })),
      { checked: readOnly[active] },
    ),
    item(
      active === "left" ? "左侧文件设置" : "右侧文件设置",
      `${active === "left" ? "Left" : "Right"} file settings`,
      () => setDialog({ type: "file", side: active }),
    ),
  ];
  const editMenu = [
    item("撤销", "Undo", () => activeEditor()?.undo(), {
      shortcut: "⌘/Ctrl Z",
      disabled: !editable,
    }),
    item("重做", "Redo", () => activeEditor()?.redo(), {
      shortcut: "⇧ ⌘/Ctrl Z",
      disabled: !editable,
    }),
    null,
    item("复制到右侧", "Copy to right", () => copyTo("left"), {
      shortcut: "⌥ ⌘/Ctrl →",
      disabled: !valid || locked || readOnly.right,
    }),
    item("复制到左侧", "Copy to left", () => copyTo("right"), {
      shortcut: "⌥ ⌘/Ctrl ←",
      disabled: !valid || locked || readOnly.left,
    }),
    item(
      "复制当前行到另一侧",
      "Copy line to other side",
      () => copyTo(active, true),
      { disabled: !valid || locked },
    ),
    item(
      "复制整份文件到另一侧",
      "Copy whole file to other side",
      () => copyTo(active, false, true),
      { disabled: !valid || locked },
    ),
    null,
    item(
      "与另一行对齐",
      "Align with",
      () => {
        setPendingAlign({ side: active, line: cursor[active].line });
      },
      { disabled: !valid || locked },
    ),
    item("隔离选中行", "Isolate selected lines", isolateSelection, {
      disabled: !valid || locked,
    }),
    item("添加替换规则", "Add replacement", addReplacement, {
      disabled: !valid,
    }),
    item("清除手动对齐与忽略", "Clear manual alignment & ignores", () => {
      setAnchors([]);
      setIsolated([]);
      setIgnored([]);
    }),
    null,
    item(
      "剪切",
      "Cut",
      () => {
        const selection = activeEditor()?.getSelection();
        if (selection?.text)
          navigator.clipboard
            .writeText(selection.text)
            .then(() => activeEditor()?.replaceSelection(""))
            .catch(showError);
      },
      { disabled: !editable },
    ),
    item("复制", "Copy", () =>
      navigator.clipboard
        .writeText(activeEditor()?.getSelection()?.text || "")
        .catch(showError),
    ),
    item(
      "粘贴",
      "Paste",
      async () => {
        try {
          activeEditor()?.replaceSelection(
            await navigator.clipboard.readText(),
          );
        } catch (e) {
          showError(e, "clipboard");
        }
      },
      { disabled: !editable },
    ),
    item("删除", "Delete", () => activeEditor()?.replaceSelection(""), {
      disabled: !editable,
    }),
    item(
      "将选区与剪贴板比较",
      "Compare selection to clipboard",
      async () => {
        try {
          const selected = activeEditor()?.getSelection()?.text;
          if (!selected) return;
          const clip = await navigator.clipboard.readText();
          if (
            (isDirty(docs.left) || isDirty(docs.right)) &&
            !(await ask(
              t(
                "左侧将载入选中文本，右侧将载入剪贴板内容。当前两侧未保存的修改将丢失。",
                "The selection will replace the left text and clipboard contents will replace the right text. Current unsaved changes will be lost.",
              ),
              {
                title: t(
                  "替换两侧文本并对比？",
                  "Replace both texts and compare?",
                ),
                confirmLabel: t("替换并对比", "Replace and compare"),
              },
            ))
          )
            return;
          setDocs({
            left: createTextDocument(selected, {
              name: "selection.txt",
              id: crypto.randomUUID(),
            }),
            right: createTextDocument(clip, {
              name: "clipboard.txt",
              id: crypto.randomUUID(),
            }),
          });
          setAnchors([]);
          setIsolated([]);
          setIgnored([]);
          setBookmarks([]);
          setSessionName("");
        } catch (e) {
          showError(e, "clipboard");
        }
      },
      { disabled: locked },
    ),
    item("全选可见行", "Select all visible lines", () =>
      activeEditor()?.runCommand("selectAll"),
    ),
    item("选择差异块", "Select difference block", () => {
      const range = selectedRange();
      const nums = result.rows
        .slice(range.from, range.to + 1)
        .map((r) => r[active])
        .filter((v) => v !== null);
      if (nums.length) activeEditor()?.selectLines(nums[0], nums.at(-1));
    }),
    null,
    item(
      "增加缩进",
      "Increase indent",
      () => activeEditor()?.runCommand("indentMore"),
      { disabled: !editable },
    ),
    item(
      "减少缩进",
      "Decrease indent",
      () => activeEditor()?.runCommand("indentLess"),
      { disabled: !editable },
    ),
    item(
      "删除当前行",
      "Delete line",
      () => activeEditor()?.runCommand("deleteLine"),
      { disabled: !editable },
    ),
    item(
      "删除到行首",
      "Delete to start of line",
      () => activeEditor()?.runCommand("deleteLineStart"),
      { disabled: !editable },
    ),
    item(
      "删除到行尾",
      "Delete to end of line",
      () => activeEditor()?.runCommand("deleteLineEnd"),
      { disabled: !editable },
    ),
    item(
      "删除到词首",
      "Delete to start of word",
      () => activeEditor()?.runCommand("deleteWordStart"),
      { disabled: !editable },
    ),
    item(
      "删除到词尾",
      "Delete to end of word",
      () => activeEditor()?.runCommand("deleteWordEnd"),
      { disabled: !editable },
    ),
    item(
      "在前面插入行",
      "Insert line before",
      () => activeEditor()?.runCommand("insertLineBefore"),
      { disabled: !editable },
    ),
    item(
      "在后面插入行",
      "Insert line after",
      () => activeEditor()?.runCommand("insertLineAfter"),
      { disabled: !editable },
    ),
    null,
    item("去除行尾空白", "Trim trailing whitespace", () => convert("trim"), {
      disabled: !editable,
    }),
    item("行首空格转 Tab", "Leading spaces to tabs", () => convert("tabs"), {
      disabled: !editable,
    }),
    item("Tab 转空格", "Tabs to spaces", () => convert("spaces"), {
      disabled: !editable,
    }),
    item(
      "直接编辑",
      "Direct editing",
      () => setSetting("fullEdit", !settings.fullEdit),
      { checked: settings.fullEdit },
    ),
  ];
  const searchMenu = [
    item("下一差异块", "Next difference block", () => navigate(1), {
      shortcut: "F7",
    }),
    item("上一差异块", "Previous difference block", () => navigate(-1), {
      shortcut: "⇧ F7",
    }),
    item("下一处差异", "Next difference", () => navigate(1, "difference"), {
      shortcut: "⌥ F7",
    }),
    item("上一处差异", "Previous difference", () => navigate(-1, "difference")),
    item("下一个替换项", "Next replacement", () => navigate(1, "replacement")),
    item("上一个替换项", "Previous replacement", () =>
      navigate(-1, "replacement"),
    ),
    item("下一处编辑", "Next edit", () => navigate(1, "edit")),
    item("上一处编辑", "Previous edit", () => navigate(-1, "edit")),
    null,
    item("查找", "Find", () => activeEditor()?.find(), {
      shortcut: "⌘/Ctrl F",
    }),
    item("替换", "Replace", () => activeEditor()?.replace()),
    item("查找下一个", "Find next", () => activeEditor()?.findNext()),
    item("查找上一个", "Find previous", () => activeEditor()?.findPrevious()),
    item("转到行与列", "Go to line & column", () =>
      setDialog({
        type: "goto",
        value: `${cursor[active].line + 1}:${cursor[active].column + 1}`,
      }),
    ),
    null,
    item("切换书签", "Toggle bookmark", () => toggleBookmark(), {
      shortcut: "⌘/Ctrl F2",
    }),
    ...bookmarks.map((b) =>
      item(
        `书签 ${b.number} · ${b.side === "left" ? "左" : "右"} ${b.line + 1}`,
        `Bookmark ${b.number} · ${b.side} ${b.line + 1}`,
        () => {
          setActive(b.side);
          editors[b.side].current?.goToLine(b.line);
        },
      ),
    ),
    item("清除书签", "Clear bookmarks", () => setBookmarks([])),
  ];
  const viewMenu = [
    item("全部行", "All lines", () => setSetting("filter", "all"), {
      checked: settings.filter === "all",
    }),
    item(
      "仅差异",
      "Differences only",
      () => setSetting("filter", "differences"),
      { checked: settings.filter === "differences" },
    ),
    item("仅相同", "Matching lines only", () => setSetting("filter", "same"), {
      checked: settings.filter === "same",
    }),
    item("不显示行", "Show none", () => setSetting("filter", "none")),
    item(
      "显示相邻行",
      "Show surrounding lines",
      () => setSetting("showContext", !settings.showContext),
      { checked: settings.showContext },
    ),
    item(
      "忽略次要差异",
      "Ignore unimportant differences",
      () => setSetting("ignoreMinor", !settings.ignoreMinor),
      { checked: settings.ignoreMinor },
    ),
    item("忽略当前差异块", "Ignore current difference block", ignoreSelection, {
      disabled: !valid,
    }),
    null,
    ...[
      ["lineNumbers", "行号", "Line numbers"],
      ["whitespace", "可见空白", "Visible whitespace"],
      ["syntax", "语法高亮", "Syntax highlighting"],
      ["wrap", "自动换行", "Word wrap"],
      ["thumbnail", "差异缩略图", "Thumbnail"],
      ["fileInfo", "文件信息", "File info"],
      ["toolbar", "工具栏", "Toolbar"],
      ["ruler", "标尺", "Ruler"],
      ["sync", "同步滚动", "Synchronized scrolling"],
      ["webpages", "网页预览", "Webpage preview"],
    ].map(([key, zh, en]) =>
      item(zh, en, () => setSetting(key, !settings[key]), {
        checked: settings[key],
      }),
    ),
    null,
    item(
      "左右排列",
      "Side-by-side layout",
      () => setSetting("layout", "horizontal"),
      { checked: settings.layout === "horizontal" },
    ),
    item(
      "上下排列",
      "Over-under layout",
      () => setSetting("layout", "vertical"),
      { checked: settings.layout === "vertical" },
    ),
    item(
      "自适应排列",
      "Responsive layout",
      () => setSetting("layout", "auto"),
      { checked: settings.layout === "auto" },
    ),
    null,
    ...[
      ["text", "文本明细", "Text details"],
      ["hex", "十六进制明细", "Hex details"],
      ["alignment", "字符对齐明细", "Alignment details"],
      ["none", "隐藏明细", "Hide details"],
    ].map(([key, zh, en]) =>
      item(zh, en, () => setSetting("details", key), {
        checked: settings.details === key,
      }),
    ),
    item("显示选项", "Display options", () => setDialog({ type: "display" })),
  ];
  const extraMenu = [
    item("加载示例", "Load example", example, { disabled: locked }),
    item("排序后比较", "Sort & compare", sortedCompare),
    item("复制交集", "Copy intersection", () => copyOutput("intersection"), {
      disabled: !valid,
    }),
    item(
      "复制可见差异表格",
      "Copy visible diff table",
      () => copyOutput("table"),
      { disabled: !valid },
    ),
    item("使用帮助", "Help", () => setDialog({ type: "help" })),
  ];
  const currentRow = result.rows[selectedRow];
  const activeSection = result.sections.find(
    (s) => selectedRow >= s.from && selectedRow <= s.to,
  );
  const comparableCount =
    result.counts.important + (settings.ignoreMinor ? 0 : result.counts.minor);
  const paneSettings = (side) => ({
    ...settings,
    tabSize: docs[side].format
      ? settings.tabSize
      : detectFormat(docs[side].name, formats).tabSize,
  });
  const panes = ["left", "right"].map((side) => {
    const doc = docs[side];
    const isActive = side === active;
    const format = doc.format || detectFormat(doc.name, formats).syntax;
    const endings = new Set(doc.endings);
    const endingLabel =
      endings.size > 1
        ? "Mixed"
        : endings.has("\r\n")
          ? "CRLF"
          : endings.has("\r")
            ? "CR"
            : "LF";
    return (
      <section
        key={side}
        className={`tc-pane ${isActive ? "tc-pane--active" : ""}`}
        aria-label={t(
          side === "left" ? "左侧文本" : "右侧文本",
          `${side} text`,
        )}
        onPointerDown={() => setActive(side)}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            e.currentTarget.classList.add("tc-pane--drop");
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget))
            e.currentTarget.classList.remove("tc-pane--drop");
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.currentTarget.classList.remove("tc-pane--drop");
          const file = e.dataTransfer.files[0];
          if (file) loadFile(side, file);
        }}
      >
        <div className="tc-filebar">
          <span className="tc-side-label">{side === "left" ? "A" : "B"}</span>
          <input
            aria-label={t(
              side === "left" ? "左侧文件名" : "右侧文件名",
              `${side} filename`,
            )}
            value={doc.name}
            disabled={locked}
            onChange={(e) =>
              setDocs((old) => ({
                ...old,
                [side]: { ...old[side], name: e.target.value },
              }))
            }
          />
          <span className="tc-dirty" title={t("未保存", "Unsaved")}>
            {isDirty(doc) ? "●" : ""}
          </span>
          <button
            title={t("打开文件", "Open file")}
            aria-label={t(
              side === "left" ? "打开左侧文件" : "打开右侧文件",
              `Open ${side} file`,
            )}
            disabled={locked || ioBusy === side}
            onClick={() => openFile(side)}
          >
            {ioBusy === side ? (
              <Loader2 className="tc-spin" size={17} />
            ) : (
              <FolderOpen size={17} />
            )}
          </button>
          <button
            title={t("保存文件", "Save file")}
            aria-label={t(
              side === "left" ? "保存左侧文件" : "保存右侧文件",
              `Save ${side} file`,
            )}
            disabled={locked || readOnly[side]}
            onClick={() => saveFile(side)}
          >
            <Save size={16} />
          </button>
        </div>
        {settings.fileInfo && (
          <div className="tc-filemeta">
            <select
              aria-label={t(
                side === "left" ? "左侧文件格式" : "右侧文件格式",
                `${side} file format`,
              )}
              value={doc.format || "auto"}
              onChange={(e) =>
                setDocs((old) => ({
                  ...old,
                  [side]: {
                    ...old[side],
                    format:
                      e.target.value === "auto" ? undefined : e.target.value,
                  },
                }))
              }
            >
              <option value="auto">
                {t("自动格式", "Auto format")} · {format}
              </option>
              {[...new Set(formats.map((f) => f.syntax))].map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <button onClick={() => setDialog({ type: "file", side })}>
              {doc.encoding.toUpperCase()}
              <ChevronDown size={10} />
            </button>
            <span>
              {endingLabel}
              {doc.bom ? " · BOM" : ""}
            </span>
            {readOnly[side] && <Lock size={11} />}
            {doc.extracted && <span>{t("提取文本", "Extracted")}</span>}
          </div>
        )}
        <TextCompareEditor
          ref={editors[side]}
          documentId={doc.id}
          side={side}
          text={doc.text}
          result={valid ? result : EMPTY}
          visibleRows={valid ? visibleRows : undefined}
          selectedRow={selectedRow}
          readOnly={locked || readOnly[side]}
          language={language}
          settings={paneSettings(side)}
          format={format}
          onExpandRows={(from, to) =>
            setExpandedRows((old) => [
              ...old,
              ...Array.from({ length: to - from + 1 }, (_, i) => from + i),
            ])
          }
          bookmarks={bookmarks.filter((bookmark) => bookmark.side === side)}
          onContentHeight={(content, chrome) =>
            setEditorSizes((previous) =>
              previous[side].content === content &&
              previous[side].chrome === chrome
                ? previous
                : { ...previous, [side]: { content, chrome } },
            )
          }
          onChange={(text, changes) => changeText(side, text, changes)}
          onCursor={(position) => onCursor(side, position)}
          onFocus={() => setActive(side)}
          onScroll={(position) => onScroll(side, position)}
          onContextMenu={(position) => {
            setActive(side);
            setContextMenu({ ...position, side });
          }}
        />
        {settings.webpages && (
          <iframe
            className="tc-web-preview"
            title={t(
              side === "left" ? "左侧网页预览" : "右侧网页预览",
              `${side} webpage preview`,
            )}
            sandbox=""
            srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">${doc.text}`}
          />
        )}
        <div className="tc-panestatus">
          <span>
            {t("行", "Ln")} {cursor[side].line + 1} : {cursor[side].column + 1}
          </span>
          <span>
            {Math.max(
              0,
              (side === "left" ? leftLines : rightLines).length -
                (doc.text.endsWith("\n") ? 1 : 0),
            ).toLocaleString()}{" "}
            {t("行", "lines")}
          </span>
          <span>
            {doc.text.length.toLocaleString()} {t("字符", "chars")}
          </span>
          <span>{isActive ? t("当前侧", "Active") : ""}</span>
        </div>
        <input
          hidden
          ref={fileInputs[side]}
          type="file"
          aria-label={`${side} file input`}
          onChange={(e) => {
            loadFile(side, e.target.files[0]);
            e.target.value = "";
          }}
        />
      </section>
    );
  });
  return (
    <section
      ref={root}
      className={`tc-workspace tc-layout-${settings.layout}`}
      style={{
        "--tc-workspace-top": `${workspaceTop}px`,
        "--tc-content-height": `${Math.max(editorSizes.left.content, editorSizes.right.content)}px`,
        "--tc-pane-chrome": `${Math.max(editorSizes.left.chrome, editorSizes.right.chrome)}px`,
      }}
      aria-label={t("文本比较工作区", "Text comparison workspace")}
    >
      <div className="tc-menubar">
        <div className="tc-menus">
          <Menu label={t("比较", "Compare")} items={sessionMenu} />
          <Menu label={t("文件", "File")} items={fileMenu} />
          <Menu label={t("编辑", "Edit")} items={editMenu} />
          <Menu label={t("搜索", "Search")} items={searchMenu} />
          <Menu label={t("视图", "View")} items={viewMenu} />
          <Menu label={t("扩展", "More")} items={extraMenu} />
        </div>
        {(sessionName || locked) && (
          <div className="tc-session-tag">
            {locked ? <Lock size={12} /> : <GitCompare size={13} />}
            <span>{sessionName || t("已锁定", "Locked")}</span>
            <span
              className="tc-local-dot"
              title={t("文件仅在本机处理", "Files are processed locally")}
            />
          </div>
        )}
      </div>
      {settings.toolbar && (
        <div
          className="tc-toolbar"
          role="toolbar"
          aria-label={t("比较工具栏", "Comparison toolbar")}
        >
          <div className="tc-toolgroup">
            <ToolbarButton
              icon={Asterisk}
              active={settings.filter === "all"}
              onClick={() => setSetting("filter", "all")}
            >
              {t("全部行", "All lines")}
            </ToolbarButton>
            <ToolbarButton
              icon={GitCompare}
              active={settings.filter === "differences"}
              onClick={() => setSetting("filter", "differences")}
            >
              {t("仅差异", "Differences")}
            </ToolbarButton>
            <ToolbarButton
              icon={Equal}
              active={settings.filter === "same"}
              onClick={() => setSetting("filter", "same")}
            >
              {t("仅相同", "Matching lines")}
            </ToolbarButton>
            <ToolbarButton
              icon={AlignJustify}
              active={settings.showContext}
              title={t(
                "在差异前后显示相邻内容",
                "Show surrounding lines before and after differences",
              )}
              onClick={() => setSetting("showContext", !settings.showContext)}
            >
              {t("相邻行", "Surrounding lines")}
            </ToolbarButton>
            <ToolbarButton
              icon={ListFilter}
              active={settings.ignoreMinor}
              onClick={() => setSetting("ignoreMinor", !settings.ignoreMinor)}
              title={t("忽略次要差异", "Ignore unimportant differences")}
            >
              {t("忽略次要", "Ignore minor")}
            </ToolbarButton>
          </div>
          <div className="tc-toolgroup">
            <ToolbarButton
              icon={Settings2}
              onClick={() => setDialog({ type: "rules" })}
            >
              {t("比较规则", "Rules")}
            </ToolbarButton>
            <ToolbarButton
              icon={FileText}
              onClick={() => setDialog({ type: "file", side: active })}
              title={t(
                "设置编码、换行符和文件类型",
                "Set encoding, line endings and file type",
              )}
            >
              {t("文件设置", "File settings")}
            </ToolbarButton>
            <ToolbarButton
              icon={Copy}
              title={t(
                `替换${active === "left" ? "右侧" : "左侧"}对应内容，可在该侧撤销。`,
                `Replace matching content on the ${active === "left" ? "right" : "left"}. Undo on that side to restore it.`,
              )}
              onClick={() => copyTo(active)}
              disabled={
                !valid ||
                locked ||
                readOnly[active === "left" ? "right" : "left"]
              }
            >
              {t(
                active === "left" ? "复制到右侧" : "复制到左侧",
                active === "left" ? "Copy to right" : "Copy to left",
              )}
            </ToolbarButton>
            <ToolbarButton
              icon={settings.fullEdit ? Unlock : Lock}
              active={settings.fullEdit}
              title={t(
                "关闭后禁止键入，仍可复制差异块",
                "Turn off to disable typing; difference blocks can still be copied",
              )}
              onClick={() => setSetting("fullEdit", !settings.fullEdit)}
            >
              {t("直接编辑", "Direct edit")}
            </ToolbarButton>
          </div>
          <div className="tc-toolgroup">
            <ToolbarButton
              icon={ArrowDown}
              onClick={() => navigate(1)}
              disabled={!valid || !comparableCount}
              title={t("下一差异块 · F7", "Next difference block · F7")}
            >
              {t("下一差异块", "Next block")}
            </ToolbarButton>
            <ToolbarButton
              icon={ArrowUp}
              onClick={() => navigate(-1)}
              disabled={!valid || !comparableCount}
              title={t(
                "上一差异块 · Shift + F7",
                "Previous difference block · Shift + F7",
              )}
            >
              {t("上一差异块", "Previous block")}
            </ToolbarButton>
            <ToolbarButton
              icon={ArrowLeftRight}
              onClick={swap}
              disabled={locked}
            >
              {t("交换两侧", "Swap sides")}
            </ToolbarButton>
            <ToolbarButton
              icon={RotateCcw}
              onClick={reloadFiles}
              title={t(
                "重新载入两侧内容，将放弃未保存的修改",
                "Reload both sides and discard unsaved changes",
              )}
              disabled={locked}
            >
              {t("重新载入", "Reload")}
            </ToolbarButton>
          </div>
        </div>
      )}
      {(pendingAlign || cancelled || error || (large && !largeApproved)) && (
        <div
          className={`tc-notice ${error ? "tc-notice--error" : ""}`}
          role={error ? "alert" : "status"}
        >
          <span>
            {error ||
              (pendingAlign
                ? t(
                    "正在手动对齐：请点击另一侧的目标行。",
                    "Manual alignment: click the target line on the other side.",
                  )
                : cancelled
                  ? t("对比已取消", "Comparison cancelled")
                  : t(
                      "内容较大（超过 10 MiB 或 10 万行），对比可能需要更长时间。",
                      "This input exceeds 10 MiB or 100,000 lines and may take longer to compare.",
                    ))}
          </span>
          {large && !largeApproved && (
            <button onClick={() => setLargeApproved(true)}>
              {t("继续对比", "Continue comparing")}
            </button>
          )}
          {cancelled && (
            <button onClick={recompare}>{t("重新对比", "Recompare")}</button>
          )}
          {error && !valid && !cancelled && (
            <button onClick={recompare}>{t("重新对比", "Recompare")}</button>
          )}
          {pendingAlign && (
            <button onClick={() => setPendingAlign(null)}>
              {t("取消", "Cancel")}
            </button>
          )}
          {error && (
            <button
              onClick={() => setError("")}
              aria-label={t("关闭错误", "Dismiss error")}
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}
      <div className="tc-body">
        {settings.thumbnail && (
          <DiffThumbnail
            result={valid ? result : EMPTY}
            selectedRow={selectedRow}
            viewTop={viewTop}
            onGo={goToRow}
            language={language}
          />
        )}
        <div className="tc-panes" style={{ "--tc-split": `${split}%` }}>
          {panes[0]}
          <div
            className="tc-divider"
            role="separator"
            aria-label={t("调整面板大小", "Resize comparison panes")}
            aria-orientation={
              settings.layout === "vertical" ? "horizontal" : "vertical"
            }
            aria-valuenow={split}
            tabIndex={0}
            onKeyDown={(e) => {
              if (
                ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(
                  e.key,
                )
              ) {
                e.preventDefault();
                setSplit((old) =>
                  Math.max(
                    20,
                    Math.min(
                      80,
                      old + (["ArrowLeft", "ArrowUp"].includes(e.key) ? -2 : 2),
                    ),
                  ),
                );
              }
            }}
            onPointerDown={(e) => {
              if (e.target.closest("button")) return;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = e.currentTarget.parentElement.getBoundingClientRect();
              const vertical =
                getComputedStyle(e.currentTarget.parentElement)
                  .flexDirection === "column";
              setSplit(
                Math.max(
                  20,
                  Math.min(
                    80,
                    100 *
                      (vertical
                        ? (e.clientY - box.top) / box.height
                        : (e.clientX - box.left) / box.width),
                  ),
                ),
              );
            }}
          >
            <div>
              <button
                aria-label={t("复制到右侧", "Copy to right")}
                title={t(
                  "替换右侧对应内容，可在该侧撤销。",
                  "Replace matching content on the right. Undo on that side to restore it.",
                )}
                disabled={!valid || locked || readOnly.right}
                onClick={() => copyTo("left")}
              >
                <ArrowRight size={12} />
              </button>
              <button
                aria-label={t("复制到左侧", "Copy to left")}
                title={t(
                  "替换左侧对应内容，可在该侧撤销。",
                  "Replace matching content on the left. Undo on that side to restore it.",
                )}
                disabled={!valid || locked || readOnly.left}
                onClick={() => copyTo("right")}
              >
                <ArrowLeft size={12} />
              </button>
            </div>
          </div>
          {panes[1]}
        </div>
      </div>
      {settings.details !== "none" && (
        <LineDetails
          key={`${settings.details}-${selectedRow}`}
          mode={settings.details}
          row={currentRow}
          left={
            currentRow?.left === null ? "" : leftLines[currentRow?.left] || ""
          }
          right={
            currentRow?.right === null
              ? ""
              : rightLines[currentRow?.right] || ""
          }
          language={language}
          onApply={(side, text) => {
            const line = currentRow?.[side];
            if (line !== null && line !== undefined && !text.includes("\n")) {
              const lines = [...(side === "left" ? leftLines : rightLines)];
              lines[line] = text;
              replaceText(side, lines.join("\n"));
            }
          }}
          readOnly={locked || !valid}
          sideReadOnly={readOnly}
          encodings={{ left: docs.left.encoding, right: docs.right.encoding }}
        />
      )}
      <div className="tc-statusbar" role="status" aria-live="polite">
        <span className="tc-comparison-state">
          {busy ? (
            <Loader2 size={13} className="tc-spin" />
          ) : (
            <span
              className={`tc-state-dot ${!valid || (!docs.left.text && !docs.right.text) ? "tc-state-dot--idle" : comparableCount ? "tc-state-dot--different" : ""}`}
            />
          )}
          {comparisonStatus({
            left: docs.left,
            right: docs.right,
            result,
            valid,
            busy,
            cancelled,
            ignoreMinor: settings.ignoreMinor,
            language,
          })}
        </span>
        {busy && (
          <button
            onClick={() => {
              stopJob();
              setCancelled(true);
            }}
          >
            {t("取消", "Cancel")}
          </button>
        )}
        <span className="tc-stat-important">
          {t("重要差异", "Important")} {valid ? result.counts.important : "—"}{" "}
          {t("行", "rows")}
        </span>
        <span
          className="tc-stat-minor"
          title={t(
            "按规则判定的次要差异行数，忽略后仍保留此统计",
            "Rule-classified minor difference rows; counted even when ignored",
          )}
        >
          {t("次要差异", "Minor")} {valid ? result.counts.minor : "—"}{" "}
          {t("行", "rows")}
        </span>
        <span>
          {t("相同", "Matching")} {valid ? result.counts.same : "—"}{" "}
          {t("行", "rows")}
        </span>
        <span className="tc-status-right">
          {valid ? `${Math.round(result.duration)} ms` : ""}
          {activeSection
            ? ` · ${t("差异块", "Block")} ${activeSection.id + 1}`
            : ""}{" "}
          ·{" "}
          {locked
            ? t("已锁定", "Locked")
            : settings.fullEdit
              ? t("可直接编辑", "Direct editing")
              : t("仅行操作", "Line actions only")}
        </span>
      </div>
      {!leftLines.length && !rightLines.length && (
        <div className="tc-empty-footer">
          <span>
            {t(
              "在两侧粘贴文本或打开文件，自动对比差异。",
              "Paste text or open files on both sides to compare automatically.",
            )}
          </span>
          <button onClick={example}>
            {t("加载示例", "Load example")}
            <ArrowRight size={13} />
          </button>
        </div>
      )}
      {bookmarks.length > 0 && (
        <div className="tc-bookmarks">
          {bookmarks.map((b) => (
            <button
              key={b.number}
              onClick={() => {
                setActive(b.side);
                editors[b.side].current?.goToLine(b.line);
              }}
            >
              {t("书签", "Bookmark")} {b.number} ·{" "}
              {b.side === "left" ? "A" : "B"}:{b.line + 1}
            </button>
          ))}
        </div>
      )}
      {result.warnings?.length > 0 && valid && (
        <details className="tc-compute-notes">
          <summary>{t("本次对比说明", "About this comparison")}</summary>
          {result.warnings.map((warning) => (
            <p key={warning}>{comparisonWarning(warning, language)}</p>
          ))}
        </details>
      )}
      {contextMenu && (
        <div
          className="tc-context-menu"
          style={{
            left: Math.max(8, Math.min(contextMenu.x, window.innerWidth - 250)),
            top: Math.max(8, Math.min(contextMenu.y, window.innerHeight - 250)),
          }}
          role="menu"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {[
            editMenu[3],
            editMenu[4],
            editMenu[5],
            null,
            editMenu[8],
            editMenu[9],
            item(
              "忽略当前差异块",
              "Ignore current difference block",
              ignoreSelection,
            ),
            item("切换书签", "Toggle bookmark", () => toggleBookmark()),
          ].map((entry, i) =>
            entry ? (
              <button
                key={i}
                disabled={entry.disabled}
                onClick={() => {
                  entry.action();
                  setContextMenu(null);
                }}
              >
                {entry.label}
              </button>
            ) : (
              <hr key={i} />
            ),
          )}
        </div>
      )}
      <input
        hidden
        ref={sessionInput}
        type="file"
        accept=".json,application/json"
        onChange={async (e) => {
          const file = e.target.files[0];
          e.target.value = "";
          if (file) {
            try {
              await restoreSession(await file.text());
            } catch (err) {
              showError(err);
            }
          }
        }}
      />
      {dialog?.type === "rules" && (
        <RulesDialog
          rules={rules}
          onApply={setRules}
          onClose={closeDialog}
          language={language}
          formats={formats}
          onFormats={setFormats}
        />
      )}
      {dialog && dialog.type !== "rules" && (
        <CompareDialog
          wide={["help", "sorted"].includes(dialog.type)}
          title={
            {
              confirm: dialog.title || t("确认操作", "Confirm action"),
              decode: t("选择文件的字符编码", "Choose the file encoding"),
              prompt: dialog.title,
              archive: t("选择 ZIP 内的文本文件", "Choose a text file in ZIP"),
              file: t(
                dialog.side === "left" ? "左侧文件设置" : "右侧文件设置",
                `${dialog.side === "left" ? "Left" : "Right"} file settings`,
              ),
              display: t("显示选项", "Display options"),
              sessions: t("已保存记录", "Saved records"),
              stats: t("文本比较统计", "Comparison info"),
              report: t("文本比较报告", "Text comparison report"),
              goto: t("转到行与列", "Go to line & column"),
              help: t("文本对比帮助", "Text Diff help"),
              sorted: t("排序后比较", "Sort & compare"),
            }[dialog.type]
          }
          onClose={closeDialog}
        >
          {dialog.error && (
            <p className="tc-error" role="alert">
              {dialog.error}
            </p>
          )}
          {dialog.type === "confirm" && (
            <>
              <p>{dialog.message}</p>
              <footer>
                <button onClick={closeDialog}>{t("取消", "Cancel")}</button>
                <button
                  className="tc-primary"
                  onClick={() => {
                    dialog.resolve(true);
                    setDialog(null);
                  }}
                >
                  {dialog.confirmLabel || t("确认", "Confirm")}
                </button>
              </footer>
            </>
          )}
          {dialog.type === "prompt" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                dialog.resolve(dialog.value);
                setDialog(null);
              }}
            >
              {dialog.hint && <p className="tc-hint">{dialog.hint}</p>}
              <input
                autoFocus
                aria-label={dialog.title}
                value={dialog.value}
                onChange={(e) =>
                  setDialog({ ...dialog, value: e.target.value })
                }
              />
              <footer>
                <button type="button" onClick={closeDialog}>
                  {t("取消", "Cancel")}
                </button>
                <button className="tc-primary" type="submit">
                  {dialog.confirmLabel || t("保存", "Save")}
                </button>
              </footer>
            </form>
          )}
          {dialog.type === "goto" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const [line, column = 1] = dialog.value
                  .split(/[:,]/)
                  .map(Number);
                if (
                  !Number.isInteger(line) ||
                  line < 1 ||
                  line > Math.max(1, linesOf(activeDoc.text).length) ||
                  !Number.isInteger(column) ||
                  column < 1
                ) {
                  setDialog((current) => ({
                    ...current,
                    error: t(
                      "请输入有效的行:列。",
                      "Enter a valid line:column.",
                    ),
                  }));
                  return;
                }
                setDialog(null);
                activeEditor()?.goToLine(line - 1, column - 1);
              }}
            >
              <label>
                {t("行:列（从 1 开始）", "Line:column (starts at 1)")}
                <input
                  autoFocus
                  value={dialog.value}
                  onChange={(e) =>
                    setDialog({ ...dialog, value: e.target.value })
                  }
                />
              </label>
              <footer>
                <button className="tc-primary">{t("转到", "Go")}</button>
              </footer>
            </form>
          )}
          {dialog.type === "decode" && (
            <div className="tc-form-stack">
              <select
                aria-label={t("打开文件的字符编码", "File loading encoding")}
                value={dialog.encoding}
                onChange={(e) =>
                  setDialog({ ...dialog, encoding: e.target.value })
                }
              >
                {ENCODINGS.map((e) => (
                  <option key={e.value} value={e.value}>
                    {e.label}
                  </option>
                ))}
              </select>
              <footer>
                <button
                  className="tc-primary"
                  onClick={() => {
                    const d = dialog;
                    setDialog(null);
                    loadFile(d.side, d.file, d.encoding, d.entry, d.handle);
                  }}
                >
                  {t("重新读取", "Read again")}
                </button>
              </footer>
            </div>
          )}
          {dialog.type === "archive" && (
            <div className="tc-archive-list">
              {dialog.archive.entries.map((entry) => (
                <button
                  key={entry.name}
                  onClick={() => {
                    const d = dialog;
                    setDialog(null);
                    loadFile(d.side, d.archive.file, "auto", entry.name);
                  }}
                >
                  <FileText size={15} />
                  <span>{entry.name}</span>
                  <small>{Math.ceil(entry.size / 1024)} KB</small>
                </button>
              ))}
            </div>
          )}
          {dialog.type === "file" && (
            <FileProperties
              doc={docs[dialog.side]}
              language={language}
              formats={formats}
              readOnly={locked || readOnly[dialog.side]}
              onApply={async (values) => {
                const side = dialog.side;
                const old = docs[side];
                if (values.redecode) {
                  if (old.file)
                    await loadFile(
                      side,
                      old.file,
                      values.encoding,
                      old.archiveEntry,
                    );
                  else
                    showError(
                      Error(
                        t(
                          "没有原始文件可重新解码。请重新打开文件。",
                          "No original file to decode. Open the file again.",
                        ),
                      ),
                    );
                  return;
                }
                setDocs((current) => ({
                  ...current,
                  [side]: {
                    ...current[side],
                    encoding: values.encoding,
                    bom: values.bom,
                    format: values.format || undefined,
                  },
                }));
                if (values.ending !== "preserve")
                  setLineEnding(side, values.ending);
                setDialog(null);
              }}
            />
          )}
          {dialog.type === "display" && (
            <div className="tc-form-stack">
              <label>
                {t("字体大小", "Font size")}
                <input
                  type="number"
                  min="10"
                  max="32"
                  value={settings.fontSize}
                  onChange={(e) =>
                    setSetting(
                      "fontSize",
                      Math.max(10, Math.min(32, Number(e.target.value))),
                    )
                  }
                />
              </label>
              <label>
                {t("Tab 宽度（手动格式时）", "Tab size (manual format)")}
                <input
                  type="number"
                  min="1"
                  max="16"
                  value={settings.tabSize}
                  onChange={(e) =>
                    setSetting(
                      "tabSize",
                      Math.max(1, Math.min(16, Number(e.target.value))),
                    )
                  }
                />
              </label>
              <label>
                {t("相邻行数", "Surrounding lines")}
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={settings.context}
                  onChange={(e) =>
                    setSetting(
                      "context",
                      Math.max(0, Math.min(100, Number(e.target.value))),
                    )
                  }
                />
              </label>
              <Check
                checked={settings.spaces}
                onChange={(v) => setSetting("spaces", v)}
              >
                {t("Tab 插入空格", "Insert spaces for Tab")}
              </Check>
              <Check
                checked={settings.wrap}
                onChange={(v) => setSetting("wrap", v)}
              >
                {t("自动换行", "Word wrap")}
              </Check>
              <footer>
                <button
                  onClick={() => {
                    setSettings(DEFAULT_SETTINGS);
                    setDialog(null);
                  }}
                >
                  {t("恢复显示默认值", "Reset display defaults")}
                </button>
                <button className="tc-primary" onClick={closeDialog}>
                  {t("完成", "Done")}
                </button>
              </footer>
            </div>
          )}
          {dialog.type === "sessions" && (
            <div className="tc-session-list">
              <p className="tc-hint">
                {t(
                  "记录仅存于此浏览器，可导出备份。",
                  "Records are stored in this browser. Export a copy for backup.",
                )}
              </p>
              {!sessions.length && (
                <p>{t("暂无记录。", "No saved records.")}</p>
              )}
              {sessions.map((session) => (
                <div key={session.name}>
                  <button onClick={() => restoreSession(session.data)}>
                    <strong>{session.name}</strong>
                    <small>
                      {new Date(session.savedAt).toLocaleString(
                        language === "en" ? "en" : "zh-CN",
                      )}
                    </small>
                  </button>
                  <button
                    onClick={async () => {
                      if (
                        !(await ask(
                          t("删除后无法恢复。", "This cannot be undone."),
                          {
                            title: t(
                              `删除记录“${session.name}”？`,
                              `Delete record “${session.name}”?`,
                            ),
                            confirmLabel: t("删除记录", "Delete record"),
                          },
                        ))
                      )
                        return;
                      const next = sessions.filter((s) => s !== session);
                      if (
                        !writeStorageItem(SESSIONS_KEY, JSON.stringify(next), {
                          category: "necessary",
                        })
                      ) {
                        showError(
                          Error(
                            t(
                              "无法更新本机存储。",
                              "Could not update local storage.",
                            ),
                          ),
                        );
                        return;
                      }
                      setSessions(next);
                      setDialog({ type: "sessions" });
                    }}
                  >
                    {t("删除", "Delete")}
                  </button>
                </div>
              ))}
              <footer>
                <button
                  onClick={() => {
                    setDialog(null);
                    sessionInput.current.click();
                  }}
                >
                  {t("导入记录", "Import record")}
                </button>
                <button
                  className="tc-primary"
                  onClick={() => {
                    setDialog(null);
                    saveSession();
                  }}
                >
                  {t("保存当前记录", "Save current record")}
                </button>
              </footer>
            </div>
          )}
          {dialog.type === "stats" && (
            <div className="tc-stats-grid">
              {[
                [
                  t("左侧行数", "Left lines"),
                  Math.max(
                    0,
                    leftLines.length - (docs.left.text.endsWith("\n") ? 1 : 0),
                  ),
                ],
                [
                  t("右侧行数", "Right lines"),
                  Math.max(
                    0,
                    rightLines.length -
                      (docs.right.text.endsWith("\n") ? 1 : 0),
                  ),
                ],
                [t("相同行", "Same lines"), result.counts.same],
                [t("重要差异行", "Important rows"), result.counts.important],
                [t("次要差异行", "Unimportant rows"), result.counts.minor],
                [t("仅左侧行", "Left-only lines"), result.counts.leftOnly],
                [t("仅右侧行", "Right-only lines"), result.counts.rightOnly],
                [t("差异块", "Difference blocks"), result.sections.length],
                [
                  t("比较耗时", "Comparison time"),
                  `${Math.round(result.duration)} ms`,
                ],
                [t("算法", "Algorithm"), rules.algorithm],
              ].map(([label, value]) => (
                <div key={label}>
                  <span>{label}</span>
                  <strong>{valid ? value : "—"}</strong>
                </div>
              ))}
            </div>
          )}
          {dialog.type === "report" && (
            <div className="tc-form-stack">
              <p className="tc-hint">
                {t(
                  "报告包含两侧文件名、比较结果和行号；HTML 报告带差异颜色。",
                  "Reports include both filenames, comparison results and line numbers. HTML preserves difference colors.",
                )}
              </p>
              <button
                className="tc-report-option"
                onClick={() => exportReport("html")}
              >
                <Download size={18} />
                HTML {t("报告", "report")}
              </button>
              <button
                className="tc-report-option"
                onClick={() => exportReport("text")}
              >
                <Download size={18} />
                {t("纯文本报告", "Plain text report")}
              </button>
              <button
                className="tc-report-option"
                onClick={() => exportReport("patch")}
              >
                <Download size={18} />
                Unified diff / patch
              </button>
              <button
                className="tc-report-option"
                onClick={() => exportReport("html", true)}
              >
                {t("打印 / 另存 PDF", "Print / Save as PDF")}
              </button>
              <button
                onClick={() => {
                  try {
                    navigator.clipboard
                      .writeText(
                        buildCompareReport(
                          { left: docs.left, right: docs.right, result, rules },
                          "text",
                        ),
                      )
                      .then(() =>
                        toast(t("报告已复制", "Report copied"), "success"),
                      )
                      .catch(showError);
                  } catch (e) {
                    showError(e);
                  }
                }}
              >
                {t("复制文本报告", "Copy text report")}
              </button>
            </div>
          )}
          {dialog.type === "sorted" &&
            (dialog.busy ? (
              <p>
                <Loader2 className="tc-spin" size={18} />{" "}
                {t("后台排序比较中…", "Sorting and comparing in background…")}
              </p>
            ) : (
              <div>
                <p className="tc-hint">
                  {t(
                    "此扩展按行排序后比较，保留原行号，不改写主工作区原文。",
                    "This extension compares sorted lines and keeps original line numbers. The main documents are unchanged.",
                  )}
                </p>
                <div className="tc-sorted-table">
                  <table>
                    <thead>
                      <tr>
                        <th>A</th>
                        <th>B</th>
                        <th>{t("左侧文本", "Left text")}</th>
                        <th>{t("右侧文本", "Right text")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dialog.result.rows.slice(0, 1500).map((row, i) => (
                        <tr className={`tc-result--${row.status}`} key={i}>
                          <td>{row.left === null ? "" : row.left + 1}</td>
                          <td>{row.right === null ? "" : row.right + 1}</td>
                          <td>
                            <code>{leftLines[row.left] ?? ""}</code>
                          </td>
                          <td>
                            <code>{rightLines[row.right] ?? ""}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {dialog.result.rows.length > 1500 && (
                  <p>
                    {t(
                      "预览前 1,500 行，复制包含全部结果。",
                      "Preview shows 1,500 rows; copying includes all results.",
                    )}
                  </p>
                )}
                <footer>
                  <button
                    onClick={() =>
                      navigator.clipboard
                        .writeText(
                          dialog.result.rows
                            .filter((r) => r.status === "same")
                            .map((r) => leftLines[r.left])
                            .join("\n"),
                        )
                        .then(() =>
                          toast(
                            t("已复制交集", "Intersection copied"),
                            "success",
                          ),
                        )
                        .catch(showError)
                    }
                  >
                    {t("复制交集", "Copy intersection")}
                  </button>
                  <button
                    onClick={() =>
                      navigator.clipboard
                        .writeText(
                          dialog.result.rows
                            .map((r) =>
                              [
                                r.status,
                                r.left === null ? "" : r.left + 1,
                                r.right === null ? "" : r.right + 1,
                                leftLines[r.left] ?? "",
                                rightLines[r.right] ?? "",
                              ].join("\t"),
                            )
                            .join("\n"),
                        )
                        .then(() =>
                          toast(t("已复制表格", "Table copied"), "success"),
                        )
                        .catch(showError)
                    }
                  >
                    {t("复制全部表格", "Copy full table")}
                  </button>
                </footer>
              </div>
            ))}
          {dialog.type === "help" && (
            <div className="tc-help">
              <h3>{t("开始对比", "Start comparing")}</h3>
              <p>
                {t(
                  "在两侧粘贴文本或打开文件，差异会自动更新。",
                  "Paste text or open files on both sides. Differences update automatically.",
                )}
              </p>
              <h3>{t("处理差异", "Review changes")}</h3>
              <p>
                {t(
                  "使用“上一差异块／下一差异块”检查修改。中间箭头可将内容复制到另一侧，替换对应文本。",
                  "Use Previous block / Next block to review changes. The middle arrows copy content to the other side, replacing matching text.",
                )}
              </p>
              <h3>{t("保存结果", "Save results")}</h3>
              <p>
                {t(
                  "保存文件以保留单侧文本；保存记录以便恢复两侧文本和比较设置。未保存文本刷新后不会恢复。",
                  "Save a file to keep one text, or save a record to restore both texts and comparison settings. Unsaved text is not restored after refresh.",
                )}
              </p>
              <details>
                <summary>
                  {t("差异颜色与比较规则", "Colors & comparison rules")}
                </summary>
                <p>
                  {t(
                    "红色表示重要差异，蓝色表示次要差异，斜纹区域表示该侧没有对应行。规则只影响差异判定，不修改原文。",
                    "Red marks important differences, blue marks minor differences, and striped areas have no matching line on that side. Rules classify differences without editing text.",
                  )}
                </p>
                <p>
                  {t(
                    "“忽略次要”将次要差异按相同内容显示；此时“按当前规则无差异”不代表原文完全一致。",
                    "Ignore minor displays minor differences as matching. No differences under current rules does not mean the original texts are identical.",
                  )}
                </p>
              </details>
              <details>
                <summary>
                  {t("编码与文件支持", "Encoding & supported files")}
                </summary>
                <p>
                  {t(
                    "出现乱码时，在“文件设置”中选择原始编码并重新解码。保存可保留 BOM 和原始换行符；无法编码的字符会提示处理。",
                    "If text is garbled, choose its original encoding in File settings and re-decode it. Saving can preserve BOM and line endings; characters that cannot be encoded are reported.",
                  )}
                </p>
                <p>
                  {t(
                    "支持文本、源码、ZIP 内文本及 PDF／DOCX 文字提取。提取内容另存为 .txt；扫描 PDF 需先识别为文字。",
                    "Supports text, source files, ZIP text entries, and text extraction from PDF/DOCX. Extracted content is saved as .txt; scanned PDFs must first be converted to text.",
                  )}
                </p>
              </details>
              <details>
                <summary>
                  {t("高级操作与快捷键", "Advanced actions & shortcuts")}
                </summary>
                <ul>
                  <li>
                    {t(
                      "优先复制选中文本；未选中时，复制当前差异块或当前行。可在目标侧撤销。",
                      "Copy uses the selection first, or the current difference block or line when nothing is selected. Undo on the target side to restore it.",
                    )}
                  </li>
                  <li>
                    {t(
                      "F7／Shift + F7：下一／上一差异块；Alt + F7：下一差异行。",
                      "F7 / Shift + F7: next / previous difference block. Alt + F7: next changed line.",
                    )}
                  </li>
                  <li>
                    {t(
                      "Ctrl／⌘ + Alt + 左右箭头：复制到对应侧；加 Shift 仅复制当前行。",
                      "Ctrl/⌘ + Alt + arrow: copy to that side. Add Shift to copy only the current line.",
                    )}
                  </li>
                  <li>
                    {t(
                      "选择“与另一行对齐”后，点击另一侧目标行。增删换行会清除手动对齐、隔离、忽略及该侧书签。",
                      "Choose Align with, then click the matching line on the other side. Adding or removing line breaks clears alignment, isolation, ignores and that side’s bookmarks.",
                    )}
                  </li>
                  <li>
                    {t(
                      "关闭“直接编辑”后仍可复制差异块；锁定内容会禁止所有内容修改。",
                      "Difference blocks can still be copied when Direct edit is off. Locking prevents all content changes.",
                    )}
                  </li>
                </ul>
              </details>
            </div>
          )}
        </CompareDialog>
      )}
    </section>
  );
}

function FileProperties({ doc, language, formats, onApply, readOnly }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const [encoding, setEncoding] = useState(doc.encoding);
  const [bom, setBom] = useState(doc.bom);
  const [format, setFormat] = useState(doc.format || "");
  const [ending, setEnding] = useState("preserve");
  return (
    <div className="tc-form-stack">
      <p className="tc-hint">
        {doc.name}
        {doc.extracted
          ? ` · ${t("提取文本，保存为 .txt", "extracted text; save as .txt")}`
          : ""}
      </p>
      <label>
        {t("字符编码", "Character encoding")}
        <select
          value={encoding}
          disabled={readOnly}
          onChange={(e) => setEncoding(e.target.value)}
        >
          {ENCODINGS.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
      </label>
      <Check checked={bom} onChange={setBom}>
        {t("包含 Unicode BOM", "Include Unicode BOM")}
      </Check>
      <label>
        {t("文件格式", "File format")}
        <select value={format} onChange={(e) => setFormat(e.target.value)}>
          <option value="">
            {t("按文件名自动识别", "Detect from filename")}
          </option>
          {[...new Set(formats.map((f) => f.syntax))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </label>
      <label>
        {t("保存时的换行符", "Line endings when saving")}
        <select
          value={ending}
          disabled={readOnly}
          onChange={(e) => setEnding(e.target.value)}
        >
          <option value="preserve">
            {t("保留每行原始换行符", "Preserve each original line ending")}
          </option>
          <option value="lf">Unix · LF</option>
          <option value="crlf">Windows · CRLF</option>
          <option value="cr">Classic Mac · CR</option>
        </select>
      </label>
      <p className="tc-hint">
        {t(
          "“重新解码原文件”会按所选编码重新读取文件；“应用设置”仅更新保存编码等设置，不会立即保存文件。",
          "Re-decode original file reads the source file using the selected encoding. Apply settings updates the save encoding and other settings without saving the file.",
        )}
      </p>
      <footer>
        <button
          disabled={!doc.file || readOnly}
          onClick={() => onApply({ encoding, redecode: true })}
        >
          {t("重新解码原文件", "Re-decode original file")}
        </button>
        <button
          className="tc-primary"
          disabled={readOnly}
          onClick={() => onApply({ encoding, bom, format, ending })}
        >
          {t("应用设置", "Apply settings")}
        </button>
      </footer>
    </div>
  );
}

function LineDetails({
  mode,
  row,
  left,
  right,
  language,
  onApply,
  readOnly,
  sideReadOnly,
  encodings,
}) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const [draft, setDraft] = useState({ left, right });
  useEffect(() => setDraft({ left, right }), [left, right]);
  const [hexValues, setHexValues] = useState({ left: "", right: "" });
  useEffect(() => {
    let active = true;
    if (mode === "hex")
      Promise.all(
        ["left", "right"].map(async (side) => {
          try {
            const bytes = await encodeTextDocument(
              createTextDocument(side === "left" ? left : right, {
                encoding: encodings[side],
              }),
            );
            return [
              side,
              [...bytes]
                .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
                .join(" "),
            ];
          } catch (e) {
            return [side, e.message];
          }
        }),
      ).then((entries) => {
        if (active) setHexValues(Object.fromEntries(entries));
      });
    return () => {
      active = false;
    };
  }, [mode, left, right, encodings.left, encodings.right]);
  return (
    <div
      className={`tc-details tc-details--${mode}`}
      aria-label={t("当前行明细", "Current line details")}
    >
      {["left", "right"].map((side) => {
        const value = side === "left" ? left : right;
        return (
          <div className="tc-details__line" key={side}>
            <span className="tc-detail-side">
              {side === "left" ? "A →" : "B ←"}
            </span>
            <span className="tc-detail-number">
              {row?.[side] === null || row?.[side] === undefined
                ? "—"
                : row[side] + 1}
            </span>
            {mode === "hex" ? (
              <code>
                {hexValues[side]}
                <span className="tc-hint">
                  {value ? `  · ${encodings[side].toUpperCase()}` : ""}
                </span>
              </code>
            ) : mode === "alignment" ? (
              <div className="tc-alignment-detail">
                <div className="tc-alignment-chars">
                  {Array.from(value.matchAll(/./gsu), (match) => (
                    <span
                      key={match.index}
                      className={
                        (row?.[`${side}Marks`] || []).some(
                          (m) => match.index >= m.from && match.index < m.to,
                        )
                          ? `tc-mark--${row.status}`
                          : ""
                      }
                    >
                      {match[0] === " "
                        ? "·"
                        : match[0] === "\t"
                          ? "→"
                          : match[0]}
                    </span>
                  ))}
                </div>
                <input
                  aria-label={t(
                    side === "left" ? "左行对齐明细编辑" : "右行对齐明细编辑",
                    `${side} alignment details edit`,
                  )}
                  value={draft[side]}
                  readOnly={
                    readOnly ||
                    sideReadOnly[side] ||
                    row?.[side] === null ||
                    row?.[side] === undefined
                  }
                  onChange={(e) =>
                    setDraft((old) => ({ ...old, [side]: e.target.value }))
                  }
                  onBlur={() => {
                    if (draft[side] !== value) onApply(side, draft[side]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                />
              </div>
            ) : (
              <input
                aria-label={t(
                  side === "left" ? "左行明细" : "右行明细",
                  `${side} line details`,
                )}
                value={draft[side]}
                readOnly={
                  readOnly ||
                  sideReadOnly[side] ||
                  row?.[side] === null ||
                  row?.[side] === undefined
                }
                onChange={(e) =>
                  setDraft((old) => ({ ...old, [side]: e.target.value }))
                }
                onBlur={() => {
                  if (draft[side] !== value) onApply(side, draft[side]);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.currentTarget.blur();
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function DiffThumbnail({ result, selectedRow, viewTop, onGo, language }) {
  const canvas = useRef(null);
  const cached = useRef(null);
  const [height, setHeight] = useState(300);
  useEffect(() => {
    const element = canvas.current;
    const observer = new ResizeObserver(([entry]) =>
      setHeight(Math.max(1, Math.floor(entry.contentRect.height))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = canvas.current;
    const dpr = window.devicePixelRatio || 1;
    element.width = 28 * dpr;
    element.height = height * dpr;
    const ctx = element.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, 28, height);
    const n = Math.max(
      1,
      result.rows.length - (result.rows.at(-1)?.hiddenTerminal ? 1 : 0),
    );
    const scale = Math.min(1, height / n);
    if (
      cached.current?.result !== result ||
      cached.current?.height !== height ||
      cached.current?.dpr !== dpr
    ) {
      const base = document.createElement("canvas");
      base.width = element.width;
      base.height = element.height;
      const background = base.getContext("2d");
      background.scale(dpr, dpr);
      result.rows.forEach((row, i) => {
        if (row.hiddenTerminal) return;
        background.fillStyle =
          row.status === "important"
            ? "#e29a9a"
            : row.status === "minor"
              ? "#91b9ec"
              : "#d9dfe7";
        const y = Math.floor(i * scale);
        if (row.left !== null) background.fillRect(3, y, 9, 1);
        if (row.right !== null) background.fillRect(15, y, 9, 1);
      });
      cached.current = { result, height, dpr, base };
    }
    ctx.drawImage(cached.current.base, 0, 0, 28, height);
    if (result.rows.length) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 1;
      ctx.strokeRect(
        1,
        Math.max(0, viewTop * scale),
        25,
        Math.min(n * scale, Math.max(4, 25 * scale)),
      );
      ctx.fillStyle = "#2563eb";
      ctx.fillRect(0, Math.max(0, Math.min(n - 1, selectedRow) * scale), 28, 1);
    }
  }, [result, selectedRow, viewTop, height]);
  return (
    <canvas
      ref={canvas}
      className="tc-thumbnail"
      role="slider"
      tabIndex={0}
      aria-label={language === "en" ? "Difference overview" : "差异缩略图"}
      aria-valuemin={1}
      aria-valuemax={Math.max(1, result.rows.length)}
      aria-valuenow={Math.min(result.rows.length, selectedRow + 1) || 1}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onGo(
          Math.min(
            result.rows.length - 1,
            Math.max(
              0,
              Math.floor(
                (e.clientY - box.top) /
                  Math.min(1, box.height / Math.max(1, result.rows.length)),
              ),
            ),
          ),
        );
      }}
      onKeyDown={(e) => {
        if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
          e.preventDefault();
          onGo(
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? Math.max(0, result.rows.length - 1)
                : Math.max(
                    0,
                    Math.min(
                      result.rows.length - 1,
                      selectedRow + (e.key === "ArrowDown" ? 1 : -1),
                    ),
                  ),
          );
        }
      }}
    />
  );
}
