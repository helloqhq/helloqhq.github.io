import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Copy,
  Download,
  Maximize2,
  Play,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button, EmptyState, Select } from "../components/ui";
import { useToast } from "../components/toast";
import {
  copyText,
  downloadDataUrl,
  downloadTextFile,
  textStats,
} from "../lib/tool-utils";
import { indentWithTab } from "@codemirror/commands";
import { codeFolding } from "@codemirror/language";
import { EditorSelection, EditorState, RangeSetBuilder } from "@codemirror/state";
import { EditorView, ViewPlugin, Decoration, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";


const MERMAID_TEMPLATES = {
  flowchart: {
    label: { zh: "流程图模板", en: "Flowchart Template" },
    source: `flowchart TD
    A[Start] --> B{Choose path}
    B --> C[Collect brief]
    B --> D[Review scope]
    C --> E{Ready?}
    E --> F[Revise]
    E --> G[Approve]
    F --> I[Launch]
    G --> I
    D --> H[Sync changes]
    H --> B`,
  },
  sequence: {
    label: { zh: "时序图模板", en: "Sequence Template" },
    source: `sequenceDiagram
    actor User
    participant Editor
    participant Renderer
    User->>Editor: Paste Mermaid code
    Editor->>Renderer: Render diagram
    Renderer-->>Editor: Return SVG
    Editor-->>User: Show preview`,
  },
  class: {
    label: { zh: "类图模板", en: "Class Diagram Template" },
    source: `classDiagram
    class MermaidWorkspace {
      +source: string
      +render()
      +download()
    }
    class PreviewPanel {
      +zoom: number
      +svg: string
    }
    MermaidWorkspace --> PreviewPanel`,
  },
  state: {
    label: { zh: "状态图模板", en: "State Diagram Template" },
    source: `stateDiagram-v2
    [*] --> Draft
    Draft --> Editing
    Editing --> Rendering: Render
    Rendering --> Ready: Success
    Rendering --> Error: Failure
    Error --> Editing: Fix source
    Ready --> [*]`,
  },
};

const MERMAID_REFERENCE_ITEMS = [
  { code: "flowchart TD", label: { zh: "自上而下流程图", en: "Top-down flowchart" } },
  { code: "A --> B", label: { zh: "箭头连线", en: "Arrow link" } },
  { code: "A -->|text| B", label: { zh: "带标签连线", en: "Labeled link" } },
  { code: "A[text]", label: { zh: "矩形节点", en: "Rectangle node" } },
  { code: "A{text}", label: { zh: "菱形节点", en: "Diamond node" } },
  { code: "A((text))", label: { zh: "圆形节点", en: "Circle node" } },
  { code: "sequenceDiagram", label: { zh: "时序图声明", en: "Sequence diagram" } },
  { code: "A->>B: msg", label: { zh: "实线消息", en: "Solid arrow" } },
  { code: "classDiagram", label: { zh: "类图声明", en: "Class diagram" } },
];

const MERMAID_ZOOM_LEVELS = [50, 75, 100, 125, 150, 200];
const MERMAID_DEFAULT_TEMPLATE_ID = "flowchart";
const MERMAID_DEFAULT_EXPORT_FORMAT = "svg";
const MERMAID_EXPORT_NAME = "mermaid-diagram";
const MERMAID_RENDER_DEBOUNCE_MS = 240;

const MERMAID_THEME = {
  startOnLoad: false,
  securityLevel: "strict",
  theme: "base",
  fontFamily: '"SF Pro Text", "PingFang SC", "Microsoft YaHei UI", sans-serif',
  themeVariables: {
    fontSize: "14px",
    primaryColor: "#eeebff",
    primaryBorderColor: "#c4b5fd",
    primaryTextColor: "#111827",
    secondaryColor: "#f5f3ff",
    tertiaryColor: "#ffffff",
    mainBkg: "#eeebff",
    nodeBorder: "#c4b5fd",
    lineColor: "#111827",
    edgeLabelBackground: "#ffffff",
    clusterBkg: "#ffffff",
    clusterBorder: "#e5e7eb",
    actorBkg: "#eeebff",
    actorBorder: "#c4b5fd",
    noteBkgColor: "#ffffff",
    noteBorderColor: "#d1d5db",
    signalColor: "#111827",
    signalTextColor: "#111827",
    activationBkgColor: "#eeebff",
    activationBorderColor: "#c4b5fd",
    sequenceNumberColor: "#111827",
    classText: "#111827",
    textColor: "#111827",
  },
};

let mermaidModulePromise = null;
let mermaidRenderCounter = 0;

function getTemplates(language) {
  return Object.entries(MERMAID_TEMPLATES).map(([id, entry]) => ({
    id,
    label: entry.label[language] ?? entry.label.zh,
    source: entry.source,
  }));
}

async function getMermaidInstance() {
  if (!mermaidModulePromise) {
    mermaidModulePromise = import("mermaid").then((module) => {
      const instance = module.default ?? module;
      instance.initialize(MERMAID_THEME);
      return instance;
    });
  }

  return mermaidModulePromise;
}

function getNextZoomValue(currentZoom, direction) {
  const currentIndex = MERMAID_ZOOM_LEVELS.indexOf(currentZoom);
  const safeIndex = currentIndex === -1 ? MERMAID_ZOOM_LEVELS.indexOf(100) : currentIndex;
  const nextIndex = Math.min(
    MERMAID_ZOOM_LEVELS.length - 1,
    Math.max(0, safeIndex + direction),
  );
  return MERMAID_ZOOM_LEVELS[nextIndex];
}

function normalizeMermaidSvg(svg) {
  const source = String(svg ?? "");
  if (!source) {
    return "";
  }

  const withNamespace = source.includes("xmlns=")
    ? source
    : source.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');

  try {
    const document = new DOMParser().parseFromString(withNamespace, "image/svg+xml");
    const svgElement = document.documentElement;

    if (svgElement?.tagName?.toLowerCase() !== "svg") {
      return withNamespace.replace(/max-width:\s*[^;"']+;?/g, "");
    }

    const width = svgElement.getAttribute("width");
    const height = svgElement.getAttribute("height");
    const viewBox = svgElement.getAttribute("viewBox");
    const needsExplicitSize =
      viewBox &&
      (!width || width.endsWith("%") || !height || height.endsWith("%"));

    if (needsExplicitSize) {
      const [, , viewBoxWidth, viewBoxHeight] = viewBox
        .trim()
        .split(/[\s,]+/)
        .map((value) => Number(value));

      if (Number.isFinite(viewBoxWidth) && viewBoxWidth > 0) {
        svgElement.setAttribute("width", String(viewBoxWidth));
      }

      if (Number.isFinite(viewBoxHeight) && viewBoxHeight > 0) {
        svgElement.setAttribute("height", String(viewBoxHeight));
      }
    }

    return new XMLSerializer()
      .serializeToString(svgElement)
      .replace(/max-width:\s*[^;"']+;?/g, "");
  } catch {
    return withNamespace.replace(/max-width:\s*[^;"']+;?/g, "");
  }
}

function parseSvgLength(value) {
  const match = String(value ?? "").match(/^([0-9.]+)/);
  if (!match) {
    return null;
  }

  const number = Number(match[1]);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function getMermaidSvgSize(svgMarkup) {
  if (!svgMarkup || typeof DOMParser === "undefined") {
    return null;
  }

  try {
    const document = new DOMParser().parseFromString(svgMarkup, "image/svg+xml");
    const svgElement = document.documentElement;

    if (svgElement?.tagName?.toLowerCase() !== "svg") {
      return null;
    }

    const width = parseSvgLength(svgElement.getAttribute("width"));
    const height = parseSvgLength(svgElement.getAttribute("height"));

    if (width && height) {
      return { width, height };
    }

    const viewBox = svgElement.getAttribute("viewBox");
    if (!viewBox) {
      return null;
    }

    const [, , viewBoxWidth, viewBoxHeight] = viewBox
      .trim()
      .split(/[\s,]+/)
      .map((value) => Number(value));

    if (
      Number.isFinite(viewBoxWidth) &&
      viewBoxWidth > 0 &&
      Number.isFinite(viewBoxHeight) &&
      viewBoxHeight > 0
    ) {
      return { width: viewBoxWidth, height: viewBoxHeight };
    }
  } catch {
    return null;
  }

  return null;
}

function extractMermaidErrorMessage(error, language) {
  const fallback =
    language === "en"
      ? "Mermaid rendering failed. Please check the syntax and try again."
      : "Mermaid 渲染失败，请检查语法后重试。";

  if (!error) {
    return fallback;
  }

  if (error instanceof Error) {
    const message = error.message.replace(/\s+/g, " ").trim();
    return message || fallback;
  }

  return String(error).trim() || fallback;
}

function svgMarkupToPng(svgMarkup, scale = 2) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
    const blobUrl = URL.createObjectURL(blob);
    const image = new Image();

    image.onload = () => {
      const width = Math.max(1, image.naturalWidth || 1200);
      const height = Math.max(1, image.naturalHeight || 800);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);

      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(blobUrl);
        reject(new Error("Canvas is not available"));
        return;
      }

      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(blobUrl);
      resolve(canvas.toDataURL("image/png"));
    };

    image.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      reject(new Error("PNG export failed"));
    };

    image.src = blobUrl;
  });
}

const MERMAID_TOKEN_DECORATIONS = {
  comment: Decoration.mark({ class: "cm-mermaid-comment" }),
  string: Decoration.mark({ class: "cm-mermaid-string" }),
  keyword: Decoration.mark({ class: "cm-mermaid-keyword" }),
  meta: Decoration.mark({ class: "cm-mermaid-meta" }),
  arrow: Decoration.mark({ class: "cm-mermaid-arrow" }),
  type: Decoration.mark({ class: "cm-mermaid-type" }),
};

const MERMAID_HIGHLIGHT_RULES = [
  // 1. 注释: %% ...
  { type: "comment", regex: /%%.*$/gm },
  // 2. 双引号字符串: "[^"]*"
  { type: "string", regex: /"[^"\\]*(?:\\.[^"\\]*)*"/g },
  // 3. 头部定义（图表类型）
  { type: "meta", regex: /\b(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram-v2|stateDiagram|erDiagram|gantt|pie|gitGraph|journey|mindmap|timeline)\b/g },
  // 4. 方向关键字: TD, BU, LR, RL, TB, BT
  { type: "type", regex: /\b(TD|BU|LR|RL|TB|BT)\b/g },
  // 5. 常用结构关键字
  { type: "keyword", regex: /\b(actor|participant|as|box|end|loop|alt|else|opt|par|rect|critical|note|over|left|right|of|class|subgraph|direction|style|linkStyle|classDef|click)\b/g },
  // 6. 连线和箭头
  { type: "arrow", regex: /(?:--+>|---+|--+x|--+\)|-\.->|==+>|->>|-->>|->|-[.#\\]+>|<[.#\\]+-|-[.#\\]+-)/g },
];

function buildMermaidDecorations(state) {
  const builder = new RangeSetBuilder();
  const text = state.doc.toString();
  const matches = [];

  for (const rule of MERMAID_HIGHLIGHT_RULES) {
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
      builder.add(match.from, match.to, MERMAID_TOKEN_DECORATIONS[match.type]);
      lastTo = match.to;
    }
  }

  return builder.finish();
}

const mermaidHighlightPlugin = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.decorations = buildMermaidDecorations(view.state);
    }
    update(update) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildMermaidDecorations(update.state);
      }
    }
  },
  {
    decorations: (v) => v.decorations,
  }
);

const MERMAID_EDITOR_CODEMIRROR_THEME = EditorView.theme({
  "&": {
    height: "100%",
    fontSize: "0.875rem",
    backgroundColor: "#101828",
    color: "#d5f5e1",
  },
  ".cm-scroller": {
    minHeight: "480px",
    overflow: "auto",
    fontFamily: "var(--font-mono)",
    lineHeight: "1.625",
  },
  ".cm-content": {
    minHeight: "480px",
    padding: "16px",
    caretColor: "#d5f5e1",
  },
  ".cm-focused": {
    outline: "none",
  },
  "&.cm-focused": {
    boxShadow: "inset 0 0 0 1px rgba(37, 99, 235, 0.28)",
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
    color: "#d5f5e1",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "#d5f5e1",
  },
  ".cm-selectionBackground": {
    backgroundColor: "rgba(37, 99, 235, 0.3)",
  },
  ".cm-mermaid-comment": {
    color: "#6b7280",
    fontStyle: "italic",
  },
  ".cm-mermaid-string": {
    color: "#34d399",
  },
  ".cm-mermaid-keyword": {
    color: "#a78bfa",
    fontWeight: "bold",
  },
  ".cm-mermaid-meta": {
    color: "#f87171",
    fontWeight: "bold",
  },
  ".cm-mermaid-arrow": {
    color: "#60a5fa",
    fontWeight: "bold",
  },
  ".cm-mermaid-type": {
    color: "#2dd4bf",
    fontWeight: "600",
  },
});

export function MermaidWorkspace({ language, title }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const templates = useMemo(() => getTemplates(language), [language]);
  const templateMap = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates],
  );
  const [templateId, setTemplateId] = useState(MERMAID_DEFAULT_TEMPLATE_ID);
  const [source, setSource] = useState(
    () => templateMap.get(MERMAID_DEFAULT_TEMPLATE_ID)?.source ?? "",
  );
  const [renderedSource, setRenderedSource] = useState("");
  const [renderedSvg, setRenderedSvg] = useState("");
  const [previewState, setPreviewState] = useState("idle");
  const [previewError, setPreviewError] = useState("");
  const [zoom, setZoom] = useState(100);
  const [exportFormat, setExportFormat] = useState(MERMAID_DEFAULT_EXPORT_FORMAT);
  const [isFullscreenPreviewOpen, setIsFullscreenPreviewOpen] = useState(false);
  const activeTemplateSourceRef = useRef(
    templateMap.get(MERMAID_DEFAULT_TEMPLATE_ID)?.source ?? "",
  );
  const lastRenderRequestRef = useRef(0);

  const editorHostRef = useRef(null);
  const editorViewRef = useRef(null);
  const editorSelectionRef = useRef({ start: 0, end: 0 });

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

  useEffect(() => {
    const fallbackTemplateId = templateMap.has(templateId)
      ? templateId
      : MERMAID_DEFAULT_TEMPLATE_ID;

    if (fallbackTemplateId !== templateId) {
      setTemplateId(fallbackTemplateId);
    }

    const nextTemplateSource = templateMap.get(fallbackTemplateId)?.source ?? "";
    const currentDoc = editorViewRef.current ? editorViewRef.current.state.doc.toString() : source;
    if (currentDoc === activeTemplateSourceRef.current) {
      replaceDocument(nextTemplateSource);
    }
    activeTemplateSourceRef.current = nextTemplateSource;
  }, [templateId, templateMap]);

  const stats = useMemo(() => textStats(source), [source]);
  const renderedSvgSize = useMemo(() => getMermaidSvgSize(renderedSvg), [renderedSvg]);
  const previewDiagramClassName = `mermaid-tool__preview-diagram ${
    renderedSvgSize ? "mermaid-tool__preview-diagram--sized" : ""
  }`.trim();
  const diagramStyle = useMemo(() => {
    if (!renderedSvgSize) {
      return { transform: `scale(${zoom / 100})` };
    }

    return {
      width: `${Math.round(renderedSvgSize.width * (zoom / 100))}px`,
      height: `${Math.round(renderedSvgSize.height * (zoom / 100))}px`,
    };
  }, [renderedSvgSize, zoom]);
  const isPreviewDirty = Boolean(renderedSource) && renderedSource !== source;
  const hasRenderedPreview = Boolean(renderedSvg);
  const previewMeta =
    previewState === "rendering"
      ? t("渲染中", "Rendering")
      : previewState === "error"
        ? t("渲染失败", "Render failed")
        : isPreviewDirty
          ? t("待刷新", "Needs render")
          : previewState === "ready"
            ? t("已同步", "Synced")
            : t("未渲染", "Not rendered");

  async function renderDiagram(nextSource) {
    const currentDoc = editorViewRef.current ? editorViewRef.current.state.doc.toString() : source;
    const normalizedSource = String(nextSource ?? currentDoc).trim();

    if (!normalizedSource) {
      setPreviewState("idle");
      setPreviewError("");
      setRenderedSvg("");
      setRenderedSource("");
      return;
    }

    const requestId = lastRenderRequestRef.current + 1;
    lastRenderRequestRef.current = requestId;
    setPreviewState("rendering");
    setPreviewError("");

    try {
      const mermaid = await getMermaidInstance();
      mermaidRenderCounter += 1;
      const { svg } = await mermaid.render(`mermaid-editor-${mermaidRenderCounter}`, normalizedSource);

      if (lastRenderRequestRef.current !== requestId) {
        return;
      }

      setRenderedSvg(normalizeMermaidSvg(svg));
      setRenderedSource(nextSource ?? currentDoc);
      setPreviewState("ready");
    } catch (error) {
      if (lastRenderRequestRef.current !== requestId) {
        return;
      }

      setPreviewState("error");
      setPreviewError(extractMermaidErrorMessage(error, language));
    }
  }

  const renderDiagramRef = useRef(null);
  useEffect(() => {
    renderDiagramRef.current = renderDiagram;
  }, [renderDiagram]);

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
                if (renderDiagramRef.current) {
                  void renderDiagramRef.current();
                }
                return true;
              },
            },
          ]),
          codeFolding(),
          mermaidHighlightPlugin,
          MERMAID_EDITOR_CODEMIRROR_THEME,
          EditorView.contentAttributes.of({
            "aria-label": language === "en" ? "Mermaid editor" : "Mermaid 编辑器",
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
    if (!source.trim()) {
      setPreviewState("idle");
      setPreviewError("");
      setRenderedSvg("");
      setRenderedSource("");
      return undefined;
    }

    const timer = window.setTimeout(() => {
      void renderDiagram(source);
    }, MERMAID_RENDER_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [source]);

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
    if (!renderedSvg) {
      setIsFullscreenPreviewOpen(false);
    }
  }, [renderedSvg]);

  function handleTemplateChange(event) {
    const nextTemplateId = event.target.value;
    const nextTemplate = templateMap.get(nextTemplateId);
    if (!nextTemplate) {
      return;
    }

    setTemplateId(nextTemplateId);
    replaceDocument(nextTemplate.source);
    activeTemplateSourceRef.current = nextTemplate.source;
  }

  function handleCopySource() {
    if (!source) {
      return;
    }

    copyText(source)
      .then(() => toast(t("已复制 Mermaid 源码", "Mermaid source copied"), "success"))
      .catch(() => toast(t("复制失败", "Copy failed"), "error"));
  }

  async function handleDownload() {
    if (!renderedSvg) {
      toast(t("请先生成可导出的预览", "Render a preview before exporting"), "error");
      return;
    }

    try {
      if (exportFormat === "png") {
        const dataUrl = await svgMarkupToPng(renderedSvg);
        downloadDataUrl(`${MERMAID_EXPORT_NAME}.png`, dataUrl);
      } else {
        downloadTextFile(
          `${MERMAID_EXPORT_NAME}.svg`,
          renderedSvg,
          "image/svg+xml;charset=utf-8",
        );
      }

      toast(
        t(
          `已导出 ${exportFormat.toUpperCase()}`,
          `${exportFormat.toUpperCase()} exported`,
        ),
        "success",
      );
    } catch {
      toast(t("导出失败", "Export failed"), "error");
    }
  }

  function handleClear() {
    replaceDocument("");
    setRenderedSource("");
    setRenderedSvg("");
    setPreviewState("idle");
    setPreviewError("");
    setIsFullscreenPreviewOpen(false);
  }

  function handleZoom(direction) {
    setZoom((current) => getNextZoomValue(current, direction));
  }

  return (
    <div className="mermaid-tool tool-seo">
      <section className="mermaid-tool__toolbar" aria-label={t("Mermaid 工具栏", "Mermaid toolbar")}>
        <div className="mermaid-tool__toolbar-group">
          <div className="mermaid-tool__template-wrap">
            <Select
              className="mermaid-tool__template-select"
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
            <ChevronDown className="mermaid-tool__template-icon" size={16} />
          </div>

          <Button className="mermaid-tool__render-button" onClick={() => void renderDiagram()}>
            <Play size={15} />
            {t("Render", "Render")}
            <span className="mermaid-tool__shortcut">⌘↵</span>
          </Button>

          <div className="mermaid-tool__zoom">
            <button
              type="button"
              className="mermaid-tool__zoom-button"
              onClick={() => handleZoom(-1)}
              aria-label={t("缩小预览", "Zoom out")}
              disabled={zoom === MERMAID_ZOOM_LEVELS[0]}
            >
              <ZoomOut size={14} />
            </button>
            <span className="mermaid-tool__zoom-value">{`${zoom}%`}</span>
            <button
              type="button"
              className="mermaid-tool__zoom-button"
              onClick={() => handleZoom(1)}
              aria-label={t("放大预览", "Zoom in")}
              disabled={zoom === MERMAID_ZOOM_LEVELS[MERMAID_ZOOM_LEVELS.length - 1]}
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </div>

        <div className="mermaid-tool__toolbar-group mermaid-tool__toolbar-group--end">
          <Button
            variant="ghost"
            size="icon"
            className="mermaid-tool__icon-button"
            onClick={handleCopySource}
            disabled={!source}
            aria-label={t("复制源码", "Copy source")}
            title={t("复制源码", "Copy source")}
          >
            <Copy size={16} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="mermaid-tool__icon-button"
            onClick={() => void handleDownload()}
            disabled={!renderedSvg}
            aria-label={t("下载图像", "Download diagram")}
            title={t("下载图像", "Download diagram")}
          >
            <Download size={16} />
          </Button>
          <div className="mermaid-tool__format-switch" role="tablist" aria-label={t("导出格式", "Export format")}>
            {["png", "svg"].map((format) => (
              <button
                key={format}
                type="button"
                className={`mermaid-tool__format-button ${
                  exportFormat === format ? "mermaid-tool__format-button--active" : ""
                }`.trim()}
                aria-pressed={exportFormat === format}
                onClick={() => setExportFormat(format)}
              >
                {format.toUpperCase()}
              </button>
            ))}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="mermaid-tool__icon-button"
            onClick={handleClear}
            aria-label={t("清空编辑器", "Clear editor")}
            title={t("清空编辑器", "Clear editor")}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      </section>

      <section className="mermaid-tool__workspace">
        <article className="mermaid-tool__panel">
          <div className="mermaid-tool__panel-top">
            <span className="mermaid-tool__panel-label">{t("Mermaid Code", "Mermaid Code")}</span>
            <span className="mermaid-tool__panel-meta">{t(`${stats.lines} 行`, `${stats.lines} lines`)}</span>
          </div>
          <div ref={editorHostRef} className="mermaid-tool__editor-host" />
        </article>

        <article className="mermaid-tool__panel">
          <div className="mermaid-tool__panel-top">
            <span className="mermaid-tool__panel-label">{t("Preview", "Preview")}</span>
            <div className="mermaid-tool__panel-actions">
              <span
                className={`mermaid-tool__panel-meta ${
                  previewState === "error" ? "mermaid-tool__panel-meta--error" : ""
                }`.trim()}
              >
                {previewMeta}
              </span>
              <button
                type="button"
                className="mermaid-tool__preview-action"
                onClick={() => setIsFullscreenPreviewOpen(true)}
                disabled={!hasRenderedPreview}
                aria-label={t("全屏预览图形", "Open fullscreen preview")}
                title={t("全屏预览图形", "Open fullscreen preview")}
              >
                <Maximize2 size={14} />
              </button>
            </div>
          </div>
          <div className="mermaid-tool__preview-stage">
            {!source.trim() ? (
              <EmptyState
                title={t("这里会显示图形预览", "The diagram preview appears here")}
                description={t(
                  "输入 Mermaid 源码后点击 Render，右侧会生成 SVG 预览。",
                  "Enter Mermaid code and press Render to generate the SVG preview.",
                )}
              />
            ) : hasRenderedPreview ? (
              <div className="mermaid-tool__preview-shell">
                <div
                  className={`mermaid-tool__preview-surface ${
                    previewState === "rendering" ? "mermaid-tool__preview-surface--loading" : ""
                  }`.trim()}
                >
                  <div
                    className={previewDiagramClassName}
                    style={diagramStyle}
                    dangerouslySetInnerHTML={{ __html: renderedSvg }}
                  />
                </div>
              </div>
            ) : previewState === "error" ? (
              <EmptyState
                title={t("渲染失败", "Rendering failed")}
                description={previewError}
              />
            ) : previewState === "rendering" && !renderedSvg ? (
              <EmptyState
                title={t("正在生成预览", "Rendering preview")}
                description={t(
                  "Mermaid 正在本地解析当前源码，请稍候。",
                  "Mermaid is parsing the current source locally. Please wait a moment.",
                )}
              />
            ) : (
              <EmptyState
                title={t("等待渲染", "Waiting to render")}
                description={t(
                  "点击 Render 或使用 Cmd/Ctrl + Enter 刷新右侧图形。",
                  "Click Render or use Cmd/Ctrl + Enter to refresh the diagram preview.",
                )}
              />
            )}

            {previewState === "rendering" && hasRenderedPreview ? (
              <div className="mermaid-tool__loading-overlay">
                {t("正在刷新预览...", "Refreshing preview...")}
              </div>
            ) : null}

            {previewState === "error" && hasRenderedPreview ? (
              <div className="mermaid-tool__message-overlay mermaid-tool__message-overlay--error" role="status">
                <strong>{t("当前源码存在语法错误", "Current source has a syntax error")}</strong>
                <span>{t("下方保留最近一次成功预览。", "Showing the last successful preview below.")}</span>
              </div>
            ) : null}
          </div>
        </article>
      </section>

      {isFullscreenPreviewOpen && hasRenderedPreview ? (
        <div
          className="mermaid-tool__fullscreen"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mermaid-fullscreen-title"
          onClick={() => setIsFullscreenPreviewOpen(false)}
        >
          <div className="mermaid-tool__fullscreen-panel" onClick={(event) => event.stopPropagation()}>
            <div className="mermaid-tool__fullscreen-bar">
              <div className="mermaid-tool__fullscreen-title">
                <span id="mermaid-fullscreen-title">{t("全屏预览", "Fullscreen preview")}</span>
                <small>{previewMeta}</small>
              </div>
              <div className="mermaid-tool__fullscreen-controls">
                <div className="mermaid-tool__zoom mermaid-tool__zoom--fullscreen">
                  <button
                    type="button"
                    className="mermaid-tool__zoom-button"
                    onClick={() => handleZoom(-1)}
                    aria-label={t("缩小预览", "Zoom out")}
                    disabled={zoom === MERMAID_ZOOM_LEVELS[0]}
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="mermaid-tool__zoom-value">{`${zoom}%`}</span>
                  <button
                    type="button"
                    className="mermaid-tool__zoom-button"
                    onClick={() => handleZoom(1)}
                    aria-label={t("放大预览", "Zoom in")}
                    disabled={zoom === MERMAID_ZOOM_LEVELS[MERMAID_ZOOM_LEVELS.length - 1]}
                  >
                    <ZoomIn size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  className="mermaid-tool__fullscreen-close"
                  onClick={() => setIsFullscreenPreviewOpen(false)}
                  aria-label={t("关闭全屏预览", "Close fullscreen preview")}
                  title={t("关闭全屏预览", "Close fullscreen preview")}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="mermaid-tool__fullscreen-stage">
              <div className="mermaid-tool__fullscreen-surface">
                <div
                  className={`${previewDiagramClassName} mermaid-tool__preview-diagram--fullscreen`}
                  style={diagramStyle}
                  dangerouslySetInnerHTML={{ __html: renderedSvg }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <section className="mermaid-tool__reference">
        <h2 className="mermaid-tool__reference-title">{t("Quick Reference", "Quick Reference")}</h2>
        <div className="mermaid-tool__reference-grid">
          {MERMAID_REFERENCE_ITEMS.map((item) => (
            <div className="mermaid-tool__reference-item" key={item.code}>
              <code>{item.code}</code>
              <span>{item.label[language] ?? item.label.zh}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
