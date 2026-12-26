import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Download,
  Eraser,
  Eye,
  FileArchive,
  Hand,
  Highlighter,
  ImagePlus,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  Pen,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Sparkles,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge, Button, Card, CardContent, Input, Select } from "../components/ui";
import { useToast } from "../components/toast";
import {
  COLOR_PRESETS,
  HIGHLIGHTER_PRESETS,
  MAX_EXPORT_DIMENSION,
  MAX_IMAGE_FILE_BYTES,
  QUICK_SCORE_LABELS,
  STAMP_PRESETS,
  clamp,
  computeImageScale,
  countGradingStamps,
  createAnnotationId,
  createDemoWorksheetDataUrl,
  drawAnnotation,
  drawBaseImageRotated,
  findTopHitAnnotation,
  getAnnotationBounds,
  getRotatedDimensions,
  normalizeRotation,
  renderCompositeToCanvas,
  rotateAnnotations,
  shouldAppendStrokePoint,
  translateAnnotation,
} from "../lib/image-markup";
import "./local-tools.css";
import "./image-markup.css";

const MAX_HISTORY_STEPS = 120;

const TOOL_BUTTON_META = [
  { id: "pen", icon: Pen, shortcut: "P", zh: "红笔手写", en: "Pen" },
  { id: "highlighter", icon: Highlighter, shortcut: "M", zh: "荧光笔", en: "Highlight" },
  { id: "stamp", icon: Stamp, shortcut: "S", zh: "批改印章", en: "Stamp" },
  { id: "text", icon: Type, shortcut: "T", zh: "文字批注", en: "Text" },
  { id: "arrow", icon: ArrowUpRight, shortcut: "A", zh: "箭头", en: "Arrow" },
  { id: "line", icon: Minus, shortcut: "L", zh: "直线", en: "Line" },
  { id: "rect", icon: Square, shortcut: "R", zh: "方框", en: "Rect" },
  { id: "ellipse", icon: Circle, shortcut: "O", zh: "圈画", en: "Circle" },
  { id: "eraser", icon: Eraser, shortcut: "E", zh: "橡皮擦", en: "Eraser" },
  { id: "select", icon: MousePointer2, shortcut: "V", zh: "选择移动", en: "Select" },
  { id: "pan", icon: Hand, shortcut: "Space", zh: "抓手", en: "Pan" },
];

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("IMAGE_LOAD_FAILED"));
    img.src = src;
  });
}

function createThumbUrl(img) {
  const maxSide = 120;
  const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * ratio));
  c.height = Math.max(1, Math.round(img.naturalHeight * ratio));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.72);
}

function createPageRecord({ name, image, objectUrl = null }) {
  return {
    id: createAnnotationId("page"),
    name,
    image,
    objectUrl,
    thumbUrl: createThumbUrl(image),
    naturalWidth: image.naturalWidth,
    naturalHeight: image.naturalHeight,
    rotation: 0,
    history: [[]],
    historyIndex: 0,
  };
}

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function ImageMarkupTool({ language }) {
  const t = useCallback((zh, en) => (language === "en" ? en : zh), [language]);
  const toast = useToast();

  // Multi-page image queue state
  const [pages, setPages] = useState([]);
  const [activePageId, setActivePageId] = useState(null);

  // Active tool & styling controls
  const [activeTool, setActiveTool] = useState("pen");
  const [penColor, setPenColor] = useState("#ef4444");
  const [penSize, setPenSize] = useState(5);
  const [pressureEnabled, setPressureEnabled] = useState(true);

  const [highlighterColor, setHighlighterColor] = useState("#fde047");
  const [highlighterSize, setHighlighterSize] = useState(28);
  const [highlighterOpacity, setHighlighterOpacity] = useState(0.42);

  const [stampKind, setStampKind] = useState("check");
  const [stampColor, setStampColor] = useState("#ef4444");
  const [stampSize, setStampSize] = useState(64);
  const [scoreLabel, setScoreLabel] = useState("100");

  const [textSize, setTextSize] = useState(28);
  const [textWithBg, setTextWithBg] = useState(true);
  const [eraserRadius, setEraserRadius] = useState(18);

  // Viewport & interaction states
  const [zoom, setZoom] = useState(1);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [spacePressed, setSpacePressed] = useState(false);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [exportMime, setExportMime] = useState("image/png");
  const [exportQuality, setExportQuality] = useState(0.92);
  const [exporting, setExporting] = useState(false);

  // Inline floating text editor state (in logical image coords)
  const [textDraft, setTextDraft] = useState(null); // { x, y, value }

  // Live transient drawing states (refs + tick to keep pointermove super smooth)
  const [renderTick, setRenderTick] = useState(0);
  const draftAnnRef = useRef(null);
  const hoverPointRef = useRef(null);
  const eraserHitIdsRef = useRef(new Set());
  const dragMoveRef = useRef(null); // { id, startPt, originAnn, currentAnn }
  const panStateRef = useRef(null); // { startClientX, startClientY, scrollLeft, scrollTop }
  const activePointerIdRef = useRef(null);
  const lastSampleTimeRef = useRef(0);

  const stageRef = useRef(null);
  const baseCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const addMoreInputRef = useRef(null);
  const textInputRef = useRef(null);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) || pages[0] || null,
    [pages, activePageId],
  );

  const activeAnnotations = useMemo(() => {
    if (!activePage) return [];
    return activePage.history[activePage.historyIndex] || [];
  }, [activePage]);

  const logicalSize = useMemo(() => {
    if (!activePage) return { width: 0, height: 0 };
    return getRotatedDimensions(
      activePage.naturalWidth,
      activePage.naturalHeight,
      activePage.rotation,
    );
  }, [activePage]);

  const imageScale = useMemo(
    () => computeImageScale(logicalSize.width, logicalSize.height),
    [logicalSize.width, logicalSize.height],
  );

  const stampCounts = useMemo(
    () => countGradingStamps(activeAnnotations),
    [activeAnnotations],
  );

  const effectiveTool = spacePressed ? "pan" : activeTool;
  const canUndo = !!activePage && activePage.historyIndex > 0;
  const canRedo = !!activePage && activePage.historyIndex < activePage.history.length - 1;

  // Cleanup ObjectURLs on unmount
  useEffect(() => {
    return () => {
      for (const page of pagesRef.current) {
        if (page.objectUrl) URL.revokeObjectURL(page.objectUrl);
      }
    };
  }, []);

  // Load built-in demo worksheet on first mount so users can start drawing immediately
  const loadDemoWorksheet = useCallback(
    async (silent = false) => {
      try {
        const dataUrl = createDemoWorksheetDataUrl(language);
        const img = await loadImageElement(dataUrl);
        const demoName = language === "en" ? "demo-worksheet.png" : "示例作业图.png";
        const newPage = createPageRecord({ name: demoName, image: img });
        setPages((prev) => {
          for (const p of prev) {
            if (p.objectUrl) URL.revokeObjectURL(p.objectUrl);
          }
          return [newPage];
        });
        setActivePageId(newPage.id);
        setSelectedId(null);
        setTextDraft(null);
        setFitTrigger((n) => n + 1);
        if (!silent) {
          toast(t("已加载示例作业图，可直接用红笔或印章批改", "Loaded demo worksheet"), "success");
        }
      } catch {
        toast(t("示例图生成失败", "Failed to generate demo image"), "error");
      }
    },
    [language, t, toast],
  );

  useEffect(() => {
    if (pagesRef.current.length === 0) {
      loadDemoWorksheet(true);
    }
  }, [loadDemoWorksheet]);

  // Fit canvas cleanly into stage container whenever image changes or user clicks Fit
  const fitToStage = useCallback(() => {
    if (!stageRef.current || !logicalSize.width || !logicalSize.height) return;
    const rect = stageRef.current.getBoundingClientRect();
    const availW = Math.max(260, rect.width - 40);
    const availH = Math.max(260, rect.height - 40);
    const nextZoom = clamp(
      Math.min(availW / logicalSize.width, availH / logicalSize.height, 1),
      0.15,
      3,
    );
    setZoom(Number(nextZoom.toFixed(3)));
  }, [logicalSize.width, logicalSize.height]);

  useEffect(() => {
    if (!activePage) return;
    const raf = requestAnimationFrame(fitToStage);
    return () => cancelAnimationFrame(raf);
  }, [activePage?.id, activePage?.rotation, fullscreen, fitTrigger, fitToStage]);

  // Helper to commit a new annotation list into the active page's history stack
  const commitAnnotations = useCallback(
    (updater) => {
      if (!activePage) return;
      setPages((prev) =>
        prev.map((page) => {
          if (page.id !== activePage.id) return page;
          const current = page.history[page.historyIndex] || [];
          const next = typeof updater === "function" ? updater(current) : updater;
          if (next === current) return page;
          const truncated = page.history.slice(0, page.historyIndex + 1);
          truncated.push(next);
          if (truncated.length > MAX_HISTORY_STEPS) {
            truncated.shift();
          }
          return {
            ...page,
            history: truncated,
            historyIndex: truncated.length - 1,
          };
        }),
      );
    },
    [activePage],
  );

  const handleUndo = useCallback(() => {
    if (!activePage || activePage.historyIndex <= 0) return;
    setSelectedId(null);
    setTextDraft(null);
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id ? { ...p, historyIndex: Math.max(0, p.historyIndex - 1) } : p,
      ),
    );
  }, [activePage]);

  const handleRedo = useCallback(() => {
    if (!activePage || activePage.historyIndex >= activePage.history.length - 1) return;
    setSelectedId(null);
    setTextDraft(null);
    setPages((prev) =>
      prev.map((p) =>
        p.id === activePage.id
          ? { ...p, historyIndex: Math.min(p.history.length - 1, p.historyIndex + 1) }
          : p,
      ),
    );
  }, [activePage]);

  const handleClearAnnotations = useCallback(() => {
    if (!activePage || activeAnnotations.length === 0) return;
    commitAnnotations([]);
    setSelectedId(null);
    setTextDraft(null);
    toast(t("已清空当前页批注（原图保留，可随时撤回）", "Cleared annotations (undo available)"), "info");
  }, [activePage, activeAnnotations.length, commitAnnotations, t, toast]);

  const handleRotate = useCallback(
    (deltaDeg) => {
      if (!activePage) return;
      setTextDraft(null);
      setPages((prev) =>
        prev.map((page) => {
          if (page.id !== activePage.id) return page;
          const oldDim = getRotatedDimensions(page.naturalWidth, page.naturalHeight, page.rotation);
          const nextRotation = normalizeRotation(page.rotation + deltaDeg);
          const nextHistory = page.history.map((snapshot) =>
            rotateAnnotations(snapshot, oldDim.width, oldDim.height, deltaDeg),
          );
          return {
            ...page,
            rotation: nextRotation,
            history: nextHistory,
          };
        }),
      );
    },
    [activePage],
  );

  const handleDeleteSelected = useCallback(() => {
    if (!selectedId) return;
    commitAnnotations((list) => list.filter((item) => item.id !== selectedId));
    setSelectedId(null);
  }, [selectedId, commitAnnotations]);

  // Import local files (replace or append mode)
  const importFiles = useCallback(
    async (fileList, { append = false } = {}) => {
      const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith("image/"));
      if (files.length === 0) {
        toast(t("请选择 PNG、JPEG 或 WebP 格式的图片文件", "Please choose valid image files"), "error");
        return;
      }

      const loaded = [];
      let skippedLarge = 0;
      for (const file of files) {
        if (file.size > MAX_IMAGE_FILE_BYTES) {
          skippedLarge += 1;
          continue;
        }
        const objectUrl = URL.createObjectURL(file);
        try {
          const img = await loadImageElement(objectUrl);
          loaded.push(createPageRecord({ name: file.name || "image.png", image: img, objectUrl }));
        } catch {
          URL.revokeObjectURL(objectUrl);
        }
      }

      if (skippedLarge > 0) {
        toast(
          t(
            `已跳过 ${skippedLarge} 张超过 25 MiB 的图片`,
            `Skipped ${skippedLarge} image(s) larger than 25 MiB`,
          ),
          "error",
        );
      }

      if (loaded.length === 0) {
        if (skippedLarge === 0) {
          toast(t("无法解码所选图片，请换一张重试", "Failed to decode the selected image"), "error");
        }
        return;
      }

      setPages((prev) => {
        if (append) {
          return [...prev, ...loaded];
        }
        for (const p of prev) {
          if (p.objectUrl) URL.revokeObjectURL(p.objectUrl);
        }
        return loaded;
      });
      setActivePageId(loaded[0].id);
      setSelectedId(null);
      setTextDraft(null);
      setFitTrigger((n) => n + 1);
      toast(
        t(
          loaded.length > 1 ? `已导入 ${loaded.length} 张图片，可逐页批改` : `已加载图片：${loaded[0].name}`,
          loaded.length > 1 ? `Loaded ${loaded.length} images` : `Loaded ${loaded[0].name}`,
        ),
        "success",
      );
    },
    [t, toast],
  );

  const removePage = useCallback(
    (pageId) => {
      setPages((prev) => {
        const target = prev.find((p) => p.id === pageId);
        if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
        const remaining = prev.filter((p) => p.id !== pageId);
        if (activePageId === pageId) {
          setActivePageId(remaining[0]?.id || null);
        }
        return remaining;
      });
      setSelectedId(null);
      setTextDraft(null);
    },
    [activePageId],
  );

  // Clipboard paste image support (Ctrl/Cmd + V)
  useEffect(() => {
    function onPaste(event) {
      if (isEditableTarget(document.activeElement)) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      const imageFiles = [];
      for (const item of items) {
        if (item.type && item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            const ext = file.type.split("/")[1] || "png";
            const namedFile = new File([file], `pasted-${Date.now()}.${ext}`, { type: file.type });
            imageFiles.push(namedFile);
          }
        }
      }
      if (imageFiles.length > 0) {
        event.preventDefault();
        importFiles(imageFiles, { append: pagesRef.current.length > 1 });
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [importFiles]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(event) {
      if (isEditableTarget(event.target)) return;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
        return;
      }
      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        setSpacePressed(true);
        return;
      }
      if (event.key === "Escape") {
        if (textDraft) {
          setTextDraft(null);
        } else if (selectedId) {
          setSelectedId(null);
        } else if (fullscreen) {
          setFullscreen(false);
        }
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        if (selectedId) {
          event.preventDefault();
          handleDeleteSelected();
        }
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const lower = event.key.toLowerCase();
      if (lower === "p") setActiveTool("pen");
      else if (lower === "m") setActiveTool("highlighter");
      else if (lower === "s") setActiveTool("stamp");
      else if (lower === "a") setActiveTool("arrow");
      else if (lower === "l") setActiveTool("line");
      else if (lower === "r") setActiveTool("rect");
      else if (lower === "o") setActiveTool("ellipse");
      else if (lower === "t") setActiveTool("text");
      else if (lower === "e") setActiveTool("eraser");
      else if (lower === "v") setActiveTool("select");
      else if (lower === "h") setCompareOriginal(true);
      else if (lower === "=" || lower === "+") setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 0.15, 4));
      else if (lower === "-") setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 0.15, 4));
      else if (lower === "0") fitToStage();
    }

    function onKeyUp(event) {
      if (event.code === "Space") setSpacePressed(false);
      if (event.key.toLowerCase() === "h") setCompareOriginal(false);
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleUndo, handleRedo, handleDeleteSelected, fitToStage, fullscreen, selectedId, textDraft]);

  // Display CSS dimensions & crisp backing-store DPR calculation
  const displayWidth = Math.max(1, Math.round(logicalSize.width * zoom));
  const displayHeight = Math.max(1, Math.round(logicalSize.height * zoom));

  const backingScale = useMemo(() => {
    if (!logicalSize.width || !logicalSize.height) return 1;
    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    const desiredW = displayWidth * dpr;
    const desiredH = displayHeight * dpr;
    const maxCap = Math.min(3200, Math.max(logicalSize.width, logicalSize.height) * 2);
    const capRatio = Math.min(1, maxCap / Math.max(desiredW, desiredH, 1));
    return (displayWidth * dpr * capRatio) / logicalSize.width;
  }, [displayWidth, displayHeight, logicalSize.width, logicalSize.height]);

  // Draw static rotated base image layer only when page, rotation, or backing size changes
  useEffect(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas || !activePage || !logicalSize.width || !logicalSize.height) return;
    const w = Math.max(1, Math.round(logicalSize.width * backingScale));
    const h = Math.max(1, Math.round(logicalSize.height * backingScale));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(backingScale, backingScale);
    drawBaseImageRotated(
      ctx,
      activePage.image,
      activePage.naturalWidth,
      activePage.naturalHeight,
      activePage.rotation,
    );
    ctx.restore();
  }, [activePage, logicalSize.width, logicalSize.height, backingScale]);

  // Draw interactive vector annotation overlay (super fast even on 4K photos)
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas || !activePage || !logicalSize.width || !logicalSize.height) return;
    const w = Math.max(1, Math.round(logicalSize.width * backingScale));
    const h = Math.max(1, Math.round(logicalSize.height * backingScale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    if (compareOriginal) return;

    ctx.save();
    ctx.scale(backingScale, backingScale);

    const dragMove = dragMoveRef.current;
    const hitSet = eraserHitIdsRef.current;

    for (const ann of activeAnnotations) {
      const item = dragMove && dragMove.id === ann.id ? dragMove.currentAnn : ann;
      if (hitSet.has(item.id)) {
        ctx.save();
        ctx.globalAlpha = 0.25;
        drawAnnotation(ctx, item);
        ctx.restore();
      } else {
        drawAnnotation(ctx, item);
      }
    }

    if (draftAnnRef.current) {
      drawAnnotation(ctx, draftAnnRef.current);
    }

    // Hover preview for stamp tool so teacher/user can aim accurately
    if (effectiveTool === "stamp" && hoverPointRef.current && !draftAnnRef.current && !textDraft) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawAnnotation(ctx, {
        type: "stamp",
        stampKind,
        label: scoreLabel.trim() || "100",
        x: hoverPointRef.current.x,
        y: hoverPointRef.current.y,
        size: stampSize * imageScale,
        color: stampColor,
        opacity: 1,
      });
      ctx.restore();
    }

    // Eraser circle indicator on canvas
    if (effectiveTool === "eraser" && hoverPointRef.current) {
      const r = eraserRadius * imageScale;
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.fillStyle = "rgba(239, 68, 68, 0.12)";
      ctx.lineWidth = Math.max(1.2, 1.5 / zoom);
      ctx.setLineDash([4 / zoom, 3 / zoom]);
      ctx.beginPath();
      ctx.arc(hoverPointRef.current.x, hoverPointRef.current.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Selection bounding box in select mode
    if (selectedId && effectiveTool === "select") {
      const target =
        dragMove && dragMove.id === selectedId
          ? dragMove.currentAnn
          : activeAnnotations.find((a) => a.id === selectedId);
      if (target) {
        const b = getAnnotationBounds(target, ctx);
        const pad = 6 / zoom;
        ctx.save();
        ctx.strokeStyle = "#2563eb";
        ctx.lineWidth = Math.max(1.2, 1.6 / zoom);
        ctx.setLineDash([6 / zoom, 4 / zoom]);
        ctx.strokeRect(b.x - pad, b.y - pad, b.width + pad * 2, b.height + pad * 2);
        ctx.restore();
      }
    }

    ctx.restore();
  }, [
    activePage,
    activeAnnotations,
    logicalSize.width,
    logicalSize.height,
    backingScale,
    compareOriginal,
    effectiveTool,
    stampKind,
    stampColor,
    stampSize,
    scoreLabel,
    eraserRadius,
    imageScale,
    selectedId,
    textDraft,
    zoom,
    renderTick,
  ]);

  // Convert PointerEvent to logical image coordinates
  const getPointerImageCoords = useCallback(
    (event) => {
      const canvas = overlayCanvasRef.current;
      if (!canvas || !logicalSize.width || !logicalSize.height) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const x = ((event.clientX - rect.left) / rect.width) * logicalSize.width;
      const y = ((event.clientY - rect.top) / rect.height) * logicalSize.height;
      let pressure = 0.5;
      if (event.pointerType === "pen" && typeof event.pressure === "number" && event.pressure > 0) {
        pressure = clamp(event.pressure, 0.12, 1);
      } else if (pressureEnabled && draftAnnRef.current?.points?.length) {
        // Velocity-based subtle natural calligraphy modulation for mouse/touch
        const pts = draftAnnRef.current.points;
        const prev = pts[pts.length - 1];
        const dt = Math.max(4, performance.now() - lastSampleTimeRef.current);
        const speed = Math.hypot(x - prev.x, y - prev.y) / dt;
        pressure = clamp(0.76 - speed * 0.14, 0.32, 0.85);
      }
      lastSampleTimeRef.current = performance.now();
      return {
        x: clamp(x, 0, logicalSize.width),
        y: clamp(y, 0, logicalSize.height),
        p: pressure,
      };
    },
    [logicalSize.width, logicalSize.height, pressureEnabled],
  );

  const commitTextDraft = useCallback(() => {
    if (!textDraft) return;
    const trimmed = textDraft.value.trim();
    if (trimmed) {
      const newAnn = {
        id: createAnnotationId("txt"),
        type: "text",
        text: trimmed,
        x: textDraft.x,
        y: textDraft.y,
        fontSize: Math.round(textSize * imageScale),
        color: penColor,
        withBg: textWithBg,
        opacity: 1,
      };
      commitAnnotations((list) => [...list, newAnn]);
    }
    setTextDraft(null);
  }, [textDraft, textSize, imageScale, penColor, textWithBg, commitAnnotations]);

  // Focus text box immediately when opened
  useEffect(() => {
    if (textDraft && textInputRef.current) {
      textInputRef.current.focus();
    }
  }, [textDraft?.x, textDraft?.y]);

  const handlePointerDown = (event) => {
    if (!activePage || event.button === 2) return;
    // If editing text, commit existing text first before starting a new action
    if (textDraft) {
      commitTextDraft();
      return;
    }

    // Middle mouse button or Pan tool / Spacebar => drag scroll stage
    if (effectiveTool === "pan" || event.button === 1) {
      if (!stageRef.current) return;
      event.preventDefault();
      activePointerIdRef.current = event.pointerId;
      event.currentTarget.setPointerCapture(event.pointerId);
      panStateRef.current = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        scrollLeft: stageRef.current.scrollLeft,
        scrollTop: stageRef.current.scrollTop,
      };
      return;
    }

    const pt = getPointerImageCoords(event);
    if (!pt) return;
    event.preventDefault();

    if (effectiveTool === "text") {
      setTextDraft({ x: pt.x, y: pt.y, value: "" });
      return;
    }

    if (effectiveTool === "stamp") {
      const newStamp = {
        id: createAnnotationId("stp"),
        type: "stamp",
        stampKind,
        label: scoreLabel.trim() || "100",
        x: pt.x,
        y: pt.y,
        size: Math.round(stampSize * imageScale),
        color: stampColor,
        opacity: 1,
      };
      commitAnnotations((list) => [...list, newStamp]);
      return;
    }

    activePointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);

    if (effectiveTool === "select") {
      const ctx = overlayCanvasRef.current?.getContext("2d") || null;
      const hit = findTopHitAnnotation(activeAnnotations, pt.x, pt.y, 14 * imageScale, ctx);
      if (hit) {
        setSelectedId(hit.id);
        dragMoveRef.current = {
          id: hit.id,
          startPt: pt,
          originAnn: hit,
          currentAnn: hit,
        };
      } else {
        setSelectedId(null);
      }
      setRenderTick((n) => n + 1);
      return;
    }

    if (effectiveTool === "eraser") {
      eraserHitIdsRef.current = new Set();
      const ctx = overlayCanvasRef.current?.getContext("2d") || null;
      const tol = eraserRadius * imageScale;
      const hit = findTopHitAnnotation(activeAnnotations, pt.x, pt.y, tol, ctx);
      if (hit) {
        eraserHitIdsRef.current.add(hit.id);
      }
      hoverPointRef.current = pt;
      setRenderTick((n) => n + 1);
      return;
    }

    setSelectedId(null);

    if (effectiveTool === "pen" || effectiveTool === "highlighter") {
      const isHighlighter = effectiveTool === "highlighter";
      draftAnnRef.current = {
        id: createAnnotationId(isHighlighter ? "hl" : "pen"),
        type: effectiveTool,
        points: [pt],
        color: isHighlighter ? highlighterColor : penColor,
        width: (isHighlighter ? highlighterSize : penSize) * imageScale,
        opacity: isHighlighter ? highlighterOpacity : 1,
        pressureSensitive: !isHighlighter && pressureEnabled,
      };
      setRenderTick((n) => n + 1);
      return;
    }

    if (
      effectiveTool === "line" ||
      effectiveTool === "arrow" ||
      effectiveTool === "rect" ||
      effectiveTool === "ellipse"
    ) {
      draftAnnRef.current = {
        id: createAnnotationId(effectiveTool),
        type: effectiveTool,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        color: penColor,
        width: Math.max(2, penSize * imageScale),
        opacity: 1,
      };
      setRenderTick((n) => n + 1);
    }
  };

  const handlePointerMove = (event) => {
    if (!activePage) return;

    if (panStateRef.current && stageRef.current && activePointerIdRef.current === event.pointerId) {
      const dx = event.clientX - panStateRef.current.startClientX;
      const dy = event.clientY - panStateRef.current.startClientY;
      stageRef.current.scrollLeft = panStateRef.current.scrollLeft - dx;
      stageRef.current.scrollTop = panStateRef.current.scrollTop - dy;
      return;
    }

    const pt = getPointerImageCoords(event);
    if (!pt) return;
    hoverPointRef.current = pt;

    if (activePointerIdRef.current !== event.pointerId) {
      if (effectiveTool === "stamp" || effectiveTool === "eraser") {
        setRenderTick((n) => n + 1);
      }
      return;
    }

    if (dragMoveRef.current) {
      const dx = pt.x - dragMoveRef.current.startPt.x;
      const dy = pt.y - dragMoveRef.current.startPt.y;
      dragMoveRef.current.currentAnn = translateAnnotation(dragMoveRef.current.originAnn, dx, dy);
      setRenderTick((n) => n + 1);
      return;
    }

    if (effectiveTool === "eraser") {
      const ctx = overlayCanvasRef.current?.getContext("2d") || null;
      const tol = eraserRadius * imageScale;
      for (const ann of activeAnnotations) {
        if (eraserHitIdsRef.current.has(ann.id)) continue;
        if (findTopHitAnnotation([ann], pt.x, pt.y, tol, ctx)) {
          eraserHitIdsRef.current.add(ann.id);
        }
      }
      setRenderTick((n) => n + 1);
      return;
    }

    const draft = draftAnnRef.current;
    if (!draft) return;

    if (draft.type === "pen" || draft.type === "highlighter") {
      const minStep = Math.max(1.2, 1.4 * imageScale);
      if (shouldAppendStrokePoint(draft.points, pt, minStep)) {
        draft.points.push(pt);
        setRenderTick((n) => n + 1);
      }
    } else if (
      draft.type === "line" ||
      draft.type === "arrow" ||
      draft.type === "rect" ||
      draft.type === "ellipse"
    ) {
      draft.x2 = pt.x;
      draft.y2 = pt.y;
      setRenderTick((n) => n + 1);
    }
  };

  const finishPointerInteraction = (event) => {
    if (activePointerIdRef.current !== null && event?.pointerId === activePointerIdRef.current) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if capture was already released
      }
    }
    activePointerIdRef.current = null;

    if (panStateRef.current) {
      panStateRef.current = null;
      return;
    }

    if (dragMoveRef.current) {
      const { id, originAnn, currentAnn } = dragMoveRef.current;
      dragMoveRef.current = null;
      if (originAnn !== currentAnn) {
        commitAnnotations((list) => list.map((item) => (item.id === id ? currentAnn : item)));
      }
      setRenderTick((n) => n + 1);
      return;
    }

    if (effectiveTool === "eraser" && eraserHitIdsRef.current.size > 0) {
      const toRemove = new Set(eraserHitIdsRef.current);
      eraserHitIdsRef.current = new Set();
      commitAnnotations((list) => list.filter((item) => !toRemove.has(item.id)));
      if (selectedId && toRemove.has(selectedId)) setSelectedId(null);
      setRenderTick((n) => n + 1);
      return;
    }

    if (draftAnnRef.current) {
      const finished = draftAnnRef.current;
      draftAnnRef.current = null;
      const isTinyShape =
        (finished.type === "line" ||
          finished.type === "arrow" ||
          finished.type === "rect" ||
          finished.type === "ellipse") &&
        Math.hypot(finished.x2 - finished.x1, finished.y2 - finished.y1) < 3 * imageScale;

      if (!isTinyShape) {
        commitAnnotations((list) => [...list, finished]);
      }
      setRenderTick((n) => n + 1);
    }
  };

  const handleStageWheel = (event) => {
    if (event.ctrlKey || event.metaKey || fullscreen) {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => clamp(Number((z + delta).toFixed(2)), 0.15, 4));
    }
  };

  // Export single page to Blob
  const renderPageToBlob = useCallback(
    (page, mime = exportMime, quality = exportQuality) =>
      new Promise((resolve, reject) => {
        const off = document.createElement("canvas");
        try {
          const anns = page.history[page.historyIndex] || [];
          renderCompositeToCanvas(
            off,
            {
              image: page.image,
              naturalWidth: page.naturalWidth,
              naturalHeight: page.naturalHeight,
              rotation: page.rotation,
              annotations: anns,
              backgroundFill: mime === "image/jpeg" ? "#ffffff" : null,
            },
            MAX_EXPORT_DIMENSION,
          );
          off.toBlob(
            (blob) => {
              off.width = 0;
              off.height = 0;
              if (!blob) reject(new Error("EXPORT_FAILED"));
              else resolve(blob);
            },
            mime,
            quality,
          );
        } catch (err) {
          off.width = 0;
          off.height = 0;
          reject(err);
        }
      }),
    [exportMime, exportQuality],
  );

  const handleExportCurrent = async () => {
    if (!activePage || exporting) return;
    setExporting(true);
    try {
      const blob = await renderPageToBlob(activePage, exportMime, exportQuality);
      const ext = exportMime === "image/jpeg" ? "jpg" : exportMime.split("/")[1];
      const baseName = activePage.name.replace(/\.[^.]+$/, "") || "image";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}-graded.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(t("已导出高清批改图片", "Exported graded image"), "success");
    } catch {
      toast(t("导出图片失败，请尝试切换 PNG 格式", "Failed to export image"), "error");
    } finally {
      setExporting(false);
    }
  };

  const handleCopyToClipboard = async () => {
    if (!activePage || exporting) return;
    if (!navigator.clipboard || typeof window.ClipboardItem === "undefined") {
      toast(t("当前浏览器不支持直接复制图片，请使用导出按钮", "Clipboard image copy not supported here"), "error");
      return;
    }
    setExporting(true);
    try {
      const blob = await renderPageToBlob(activePage, "image/png", 1);
      await navigator.clipboard.write([new window.ClipboardItem({ "image/png": blob })]);
      toast(t("已复制批改结果到剪贴板，可直接粘贴发送", "Copied graded image to clipboard"), "success");
    } catch {
      toast(t("复制失败（请检查页面焦点或浏览器权限）", "Copy failed — try Export instead"), "error");
    } finally {
      setExporting(false);
    }
  };

  const handleExportAllZip = async () => {
    if (pages.length < 2 || exporting) return;
    setExporting(true);
    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const ext = exportMime === "image/jpeg" ? "jpg" : exportMime.split("/")[1];
      const usedNames = new Set();

      for (let i = 0; i < pages.length; i += 1) {
        const page = pages[i];
        const blob = await renderPageToBlob(page, exportMime, exportQuality);
        const rawBase = page.name.replace(/\.[^.]+$/, "") || `page-${i + 1}`;
        let fileName = `${String(i + 1).padStart(2, "0")}-${rawBase}-graded.${ext}`;
        while (usedNames.has(fileName)) {
          fileName = `${String(i + 1).padStart(2, "0")}-${rawBase}-${Date.now()}.${ext}`;
        }
        usedNames.add(fileName);
        zip.file(fileName, blob);
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `graded-images-${pages.length}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast(t(`已打包导出 ${pages.length} 张批改图片`, `Exported ${pages.length} graded images as ZIP`), "success");
    } catch {
      toast(t("打包导出 ZIP 失败", "Failed to export ZIP archive"), "error");
    } finally {
      setExporting(false);
    }
  };

  const activePageIndex = pages.findIndex((p) => p.id === activePage?.id);
  const goToRelativePage = (offset) => {
    if (pages.length < 2 || activePageIndex < 0) return;
    const nextIdx = (activePageIndex + offset + pages.length) % pages.length;
    setActivePageId(pages[nextIdx].id);
    setSelectedId(null);
    setTextDraft(null);
  };

  const canvasCursorClass =
    effectiveTool === "pan"
      ? "imk-canvas--pan"
      : effectiveTool === "select"
        ? "imk-canvas--select"
        : effectiveTool === "text"
          ? "imk-canvas--text"
          : effectiveTool === "eraser"
            ? "imk-canvas--eraser"
            : "imk-canvas--draw";

  return (
    <Card className={fullscreen ? "imk-card imk-card--fullscreen" : "imk-card"}>
      <CardContent className="local-tool__content imk-workspace">
        {/* Top File & Export Bar */}
        <div className="imk-topbar">
          <div className="imk-topbar__group">
            <Button onClick={() => fileInputRef.current?.click()}>
              <ImagePlus size={15} />
              {t("上传图片", "Upload Image")}
            </Button>
            {pages.length > 0 && (
              <Button variant="secondary" onClick={() => addMoreInputRef.current?.click()}>
                <Plus size={15} />
                {t("添加多页", "Add Pages")}
              </Button>
            )}
            <Button variant="secondary" onClick={() => loadDemoWorksheet(false)}>
              <Sparkles size={15} />
              {t("示例作业", "Demo")}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
              multiple
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files?.length) importFiles(e.target.files, { append: false });
                e.target.value = "";
              }}
            />
            <input
              ref={addMoreInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
              multiple
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files?.length) importFiles(e.target.files, { append: true });
                e.target.value = "";
              }}
            />
          </div>

          <div className="imk-topbar__stats">
            {activePage && (
              <Badge>
                {logicalSize.width} × {logicalSize.height}
              </Badge>
            )}
            {stampCounts.check > 0 && (
              <span className="imk-stat-chip imk-stat-chip--check">✓ {stampCounts.check}</span>
            )}
            {stampCounts.cross > 0 && (
              <span className="imk-stat-chip imk-stat-chip--cross">✗ {stampCounts.cross}</span>
            )}
            {stampCounts.halfCheck > 0 && (
              <span className="imk-stat-chip imk-stat-chip--half">✓/ {stampCounts.halfCheck}</span>
            )}
            <Badge>
              {t(`批注 ${activeAnnotations.length}`, `${activeAnnotations.length} marks`)}
            </Badge>
          </div>

          <div className="imk-topbar__group">
            <Button
              variant={compareOriginal ? "primary" : "outline"}
              size="sm"
              disabled={!activePage || activeAnnotations.length === 0}
              onPointerDown={() => setCompareOriginal(true)}
              onPointerUp={() => setCompareOriginal(false)}
              onPointerLeave={() => setCompareOriginal(false)}
              title={t("按住临时隐藏批注查看原图 (快捷键 H)", "Hold to compare original (H)")}
            >
              <Eye size={14} />
              {t("按住看原图", "Original")}
            </Button>

            <Select
              aria-label={t("导出格式", "Export format")}
              className="imk-format-select"
              value={exportMime}
              onChange={(e) => setExportMime(e.target.value)}
            >
              <option value="image/png">PNG</option>
              <option value="image/jpeg">JPG</option>
              <option value="image/webp">WebP</option>
            </Select>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyToClipboard}
              disabled={!activePage || exporting}
              title={t("复制高清批改结果到剪贴板", "Copy graded image to clipboard")}
            >
              <Copy size={14} />
              {t("复制图片", "Copy")}
            </Button>

            <Button
              size="sm"
              onClick={handleExportCurrent}
              disabled={!activePage || exporting}
            >
              <Download size={14} />
              {t("导出图片", "Export")}
            </Button>

            {pages.length > 1 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportAllZip}
                disabled={exporting}
                title={t("将全部批改后的图片打包下载为 ZIP", "Download all graded pages as ZIP")}
              >
                <FileArchive size={14} />
                {t(`导出ZIP(${pages.length})`, `ZIP (${pages.length})`)}
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setFullscreen((v) => !v)}
              title={t(fullscreen ? "退出全屏批改 (Esc)" : "全屏沉浸批改", fullscreen ? "Exit fullscreen" : "Fullscreen mode")}
            >
              {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </Button>
          </div>
        </div>

        {/* Main Drawing Tools Ribbon */}
        <div className="imk-ribbon">
          <div className="imk-tool-group" role="toolbar" aria-label={t("批改工具", "Markup tools")}>
            {TOOL_BUTTON_META.map((item) => {
              const Icon = item.icon;
              const active = effectiveTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`imk-tool-btn ${active ? "imk-tool-btn--active" : ""}`}
                  onClick={() => {
                    if (textDraft) commitTextDraft();
                    setActiveTool(item.id);
                    if (item.id !== "select") setSelectedId(null);
                  }}
                  title={`${t(item.zh, item.en)} (${item.shortcut})`}
                  aria-pressed={active}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{t(item.zh, item.en)}</span>
                </button>
              );
            })}
          </div>

          <div className="imk-tool-group imk-tool-group--actions">
            <button
              type="button"
              className="imk-icon-btn"
              onClick={handleUndo}
              disabled={!canUndo}
              title={t("撤回 (Ctrl/Cmd+Z)", "Undo (Ctrl/Cmd+Z)")}
              aria-label={t("撤回", "Undo")}
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              className="imk-icon-btn"
              onClick={handleRedo}
              disabled={!canRedo}
              title={t("重做 (Ctrl/Cmd+Shift+Z)", "Redo (Ctrl/Cmd+Shift+Z)")}
              aria-label={t("重做", "Redo")}
            >
              <Redo2 size={15} />
            </button>
            <span className="imk-divider" aria-hidden="true" />
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => handleRotate(-90)}
              disabled={!activePage}
              title={t("逆时针旋转 90°（批注同步旋转）", "Rotate 90° CCW")}
              aria-label={t("向左旋转 90°", "Rotate CCW")}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => handleRotate(90)}
              disabled={!activePage}
              title={t("顺时针旋转 90°（批注同步旋转）", "Rotate 90° CW")}
              aria-label={t("向右旋转 90°", "Rotate CW")}
            >
              <RotateCw size={15} />
            </button>
            <span className="imk-divider" aria-hidden="true" />
            <button
              type="button"
              className="imk-icon-btn imk-icon-btn--danger"
              onClick={handleClearAnnotations}
              disabled={!activePage || activeAnnotations.length === 0}
              title={t("清空当前页批注（保留原图）", "Clear all marks on this page")}
              aria-label={t("清空批注", "Clear marks")}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Context-Sensitive Tool Options & Zoom Bar */}
        <div className="imk-subbar">
          <div className="imk-subbar__options">
            {(effectiveTool === "pen" ||
              effectiveTool === "arrow" ||
              effectiveTool === "line" ||
              effectiveTool === "rect" ||
              effectiveTool === "ellipse") && (
              <>
                <div className="imk-swatches" aria-label={t("画笔颜色", "Stroke color")}>
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      className={`imk-swatch ${penColor.toLowerCase() === c.hex ? "imk-swatch--active" : ""}`}
                      style={{ backgroundColor: c.hex }}
                      onClick={() => setPenColor(c.hex)}
                      title={t(c.zh, c.en)}
                      aria-label={t(c.zh, c.en)}
                    />
                  ))}
                  <input
                    type="color"
                    className="imk-color-picker"
                    value={penColor}
                    onChange={(e) => setPenColor(e.target.value)}
                    title={t("自定义颜色", "Custom color")}
                    aria-label={t("自定义颜色", "Custom color")}
                  />
                </div>
                <label className="imk-slider-field">
                  <span>{t(`粗细 ${penSize}`, `Size ${penSize}`)}</span>
                  <input
                    type="range"
                    min="1"
                    max="24"
                    value={penSize}
                    onChange={(e) => setPenSize(Number(e.target.value))}
                  />
                </label>
                {effectiveTool === "pen" && (
                  <label className="imk-check-inline">
                    <input
                      type="checkbox"
                      checked={pressureEnabled}
                      onChange={(e) => setPressureEnabled(e.target.checked)}
                    />
                    {t("笔锋/压感", "Pressure")}
                  </label>
                )}
              </>
            )}

            {effectiveTool === "highlighter" && (
              <>
                <div className="imk-swatches" aria-label={t("荧光笔颜色", "Highlighter color")}>
                  {HIGHLIGHTER_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      className={`imk-swatch ${highlighterColor.toLowerCase() === c.hex ? "imk-swatch--active" : ""}`}
                      style={{ backgroundColor: c.hex }}
                      onClick={() => setHighlighterColor(c.hex)}
                      title={t(c.zh, c.en)}
                      aria-label={t(c.zh, c.en)}
                    />
                  ))}
                  <input
                    type="color"
                    className="imk-color-picker"
                    value={highlighterColor}
                    onChange={(e) => setHighlighterColor(e.target.value)}
                    aria-label={t("自定义荧光色", "Custom highlighter color")}
                  />
                </div>
                <label className="imk-slider-field">
                  <span>{t(`笔宽 ${highlighterSize}`, `Width ${highlighterSize}`)}</span>
                  <input
                    type="range"
                    min="12"
                    max="58"
                    value={highlighterSize}
                    onChange={(e) => setHighlighterSize(Number(e.target.value))}
                  />
                </label>
                <label className="imk-slider-field">
                  <span>{t(`透明 ${Math.round(highlighterOpacity * 100)}%`, `Opacity ${Math.round(highlighterOpacity * 100)}%`)}</span>
                  <input
                    type="range"
                    min="20"
                    max="75"
                    value={Math.round(highlighterOpacity * 100)}
                    onChange={(e) => setHighlighterOpacity(Number(e.target.value) / 100)}
                  />
                </label>
              </>
            )}

            {effectiveTool === "stamp" && (
              <>
                <div className="imk-stamp-pills">
                  {STAMP_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`imk-pill ${stampKind === preset.id ? "imk-pill--active" : ""}`}
                      onClick={() => {
                        setStampKind(preset.id);
                        if (preset.id === "star" && stampColor === "#ef4444") {
                          setStampColor("#f59e0b");
                        } else if (preset.id !== "star" && stampColor === "#f59e0b") {
                          setStampColor("#ef4444");
                        }
                      }}
                    >
                      <span className="imk-pill__symbol">{preset.symbol}</span>
                      <span>{t(preset.zh, preset.en)}</span>
                    </button>
                  ))}
                </div>
                <div className="imk-swatches">
                  {COLOR_PRESETS.slice(0, 5).map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      className={`imk-swatch ${stampColor.toLowerCase() === c.hex ? "imk-swatch--active" : ""}`}
                      style={{ backgroundColor: c.hex }}
                      onClick={() => setStampColor(c.hex)}
                      title={t(c.zh, c.en)}
                      aria-label={t(c.zh, c.en)}
                    />
                  ))}
                </div>
                <label className="imk-slider-field">
                  <span>{t(`大小 ${stampSize}`, `Size ${stampSize}`)}</span>
                  <input
                    type="range"
                    min="30"
                    max="140"
                    value={stampSize}
                    onChange={(e) => setStampSize(Number(e.target.value))}
                  />
                </label>
                {stampKind === "score" && (
                  <div className="imk-score-controls">
                    <Input
                      value={scoreLabel}
                      maxLength={12}
                      onChange={(e) => setScoreLabel(e.target.value)}
                      placeholder={t("分数/评语", "Score")}
                      className="imk-score-input"
                    />
                    <div className="imk-score-quick">
                      {(QUICK_SCORE_LABELS[language === "en" ? "en" : "zh"] || QUICK_SCORE_LABELS.zh).map(
                        (lbl) => (
                          <button
                            key={lbl}
                            type="button"
                            className={`imk-mini-chip ${scoreLabel === lbl ? "imk-mini-chip--active" : ""}`}
                            onClick={() => setScoreLabel(lbl)}
                          >
                            {lbl}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {effectiveTool === "text" && (
              <>
                <div className="imk-swatches">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      className={`imk-swatch ${penColor.toLowerCase() === c.hex ? "imk-swatch--active" : ""}`}
                      style={{ backgroundColor: c.hex }}
                      onClick={() => setPenColor(c.hex)}
                      title={t(c.zh, c.en)}
                      aria-label={t(c.zh, c.en)}
                    />
                  ))}
                </div>
                <label className="imk-slider-field">
                  <span>{t(`字号 ${textSize}`, `Font ${textSize}`)}</span>
                  <input
                    type="range"
                    min="16"
                    max="72"
                    value={textSize}
                    onChange={(e) => setTextSize(Number(e.target.value))}
                  />
                </label>
                <label className="imk-check-inline">
                  <input
                    type="checkbox"
                    checked={textWithBg}
                    onChange={(e) => setTextWithBg(e.target.checked)}
                  />
                  {t("白底衬托", "Backdrop")}
                </label>
                <span className="imk-hint">
                  {t("点击图片任意位置输入批语，Ctrl+Enter 确认", "Click image to type note, Ctrl+Enter to apply")}
                </span>
              </>
            )}

            {effectiveTool === "eraser" && (
              <>
                <label className="imk-slider-field">
                  <span>{t(`擦除范围 ${eraserRadius}`, `Radius ${eraserRadius}`)}</span>
                  <input
                    type="range"
                    min="8"
                    max="48"
                    value={eraserRadius}
                    onChange={(e) => setEraserRadius(Number(e.target.value))}
                  />
                </label>
                <span className="imk-hint">
                  {t(
                    "按住滑过批改笔迹、印章或文字即可无损擦除，原图完好无损",
                    "Drag across marks, stamps or text to erase cleanly without affecting the photo",
                  )}
                </span>
              </>
            )}

            {effectiveTool === "select" && (
              <>
                {selectedId ? (
                  <>
                    <span className="imk-hint">
                      {t("已选中批注，拖动可微调位置", "Selected mark — drag to reposition")}
                    </span>
                    <Button variant="outline" size="sm" onClick={handleDeleteSelected}>
                      <Trash2 size={13} />
                      {t("删除选中 (Del)", "Delete (Del)")}
                    </Button>
                  </>
                ) : (
                  <span className="imk-hint">
                    {t(
                      "点击任意批改笔迹、印章、图形或文字即可选中移动或删除",
                      "Click any stroke, stamp, shape or text to move or delete it",
                    )}
                  </span>
                )}
              </>
            )}

            {effectiveTool === "pan" && (
              <span className="imk-hint">
                {t(
                  "按住左键拖拽画布平移视图；按住 Ctrl/Cmd + 滚轮缩放细节",
                  "Drag to pan canvas; Ctrl/Cmd + scroll wheel to zoom",
                )}
              </span>
            )}
          </div>

          <div className="imk-zoom-bar">
            {exportMime !== "image/png" && (
              <label className="imk-slider-field imk-slider-field--compact" title={t("导出压缩质量", "Export quality")}>
                <span>{Math.round(exportQuality * 100)}%</span>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={Math.round(exportQuality * 100)}
                  onChange={(e) => setExportQuality(Number(e.target.value) / 100)}
                />
              </label>
            )}
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => setZoom((z) => clamp(Number((z - 0.15).toFixed(2)), 0.15, 4))}
              title={t("缩小 (-)", "Zoom out (-)")}
              aria-label={t("缩小", "Zoom out")}
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              className="imk-zoom-readout"
              onClick={fitToStage}
              title={t("点击适应窗口 (快捷键 0)", "Fit to viewport (0)")}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => setZoom((z) => clamp(Number((z + 0.15).toFixed(2)), 0.15, 4))}
              title={t("放大 (+)", "Zoom in (+)")}
              aria-label={t("放大", "Zoom in")}
            >
              <ZoomIn size={14} />
            </button>
            <button
              type="button"
              className="imk-mini-chip"
              onClick={fitToStage}
            >
              {t("适应", "Fit")}
            </button>
            <button
              type="button"
              className="imk-mini-chip"
              onClick={() => setZoom(1)}
            >
              100%
            </button>
          </div>
        </div>

        {/* Main Interactive Stage */}
        <div
          ref={stageRef}
          className={`imk-stage ${dragOver ? "imk-stage--dragover" : ""}`}
          onWheel={handleStageWheel}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            if (e.currentTarget === e.target) setDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer?.files?.length) {
              importFiles(e.dataTransfer.files, { append: false });
            }
          }}
        >
          {dragOver && (
            <div className="imk-drop-mask">
              <ImagePlus size={32} />
              <strong>{t("松开鼠标以导入待批改图片", "Drop image(s) to start grading")}</strong>
            </div>
          )}

          {!activePage ? (
            <div className="imk-empty">
              <ImagePlus size={36} />
              <h3>{t("上传、拖拽或 Ctrl+V 粘贴图片开始手写批改", "Upload, drop, or paste an image to mark up")}</h3>
              <p>
                {t(
                  "支持 PNG / JPEG / WebP，本地浏览器处理不上传，支持鼠标、触控屏与 Apple Pencil。",
                  "Supports PNG / JPEG / WebP locally in your browser with mouse, touch, and stylus.",
                )}
              </p>
              <div className="imk-empty__actions">
                <Button onClick={() => fileInputRef.current?.click()}>
                  {t("选择本地图片", "Choose Local Image")}
                </Button>
                <Button variant="secondary" onClick={() => loadDemoWorksheet(false)}>
                  {t("加载示例作业图", "Load Demo Worksheet")}
                </Button>
              </div>
            </div>
          ) : (
            <div
              className="imk-canvas-frame"
              style={{ width: `${displayWidth}px`, height: `${displayHeight}px` }}
            >
              <canvas
                ref={baseCanvasRef}
                className="imk-canvas imk-canvas--base"
                style={{ width: `${displayWidth}px`, height: `${displayHeight}px` }}
              />
              <canvas
                ref={overlayCanvasRef}
                className={`imk-canvas imk-canvas--overlay ${canvasCursorClass}`}
                style={{ width: `${displayWidth}px`, height: `${displayHeight}px` }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishPointerInteraction}
                onPointerCancel={finishPointerInteraction}
                onPointerLeave={() => {
                  hoverPointRef.current = null;
                  if (effectiveTool === "stamp" || effectiveTool === "eraser") {
                    setRenderTick((n) => n + 1);
                  }
                }}
              />

              {/* Inline Floating Text Note Editor */}
              {textDraft && (
                <div
                  className="imk-text-editor"
                  style={{
                    left: `${clamp(textDraft.x * zoom, 8, Math.max(8, displayWidth - 220))}px`,
                    top: `${clamp(textDraft.y * zoom, 8, Math.max(8, displayHeight - 90))}px`,
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <textarea
                    ref={textInputRef}
                    rows={2}
                    value={textDraft.value}
                    style={{ color: penColor }}
                    placeholder={t("输入批语…", "Type annotation…")}
                    onChange={(e) => setTextDraft((d) => (d ? { ...d, value: e.target.value } : null))}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setTextDraft(null);
                      } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        commitTextDraft();
                      }
                    }}
                  />
                  <div className="imk-text-editor__actions">
                    <Button size="sm" onClick={commitTextDraft}>
                      {t("确定", "Apply")}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setTextDraft(null)}>
                      {t("取消", "Cancel")}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Multi-page Queue Strip (shown when 2+ images are loaded) */}
        {pages.length > 1 && (
          <div className="imk-filmstrip">
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => goToRelativePage(-1)}
              title={t("上一张", "Previous page")}
              aria-label={t("上一张", "Previous page")}
            >
              <ChevronLeft size={16} />
            </button>
            <div className="imk-filmstrip__list">
              {pages.map((page, idx) => {
                const count = (page.history[page.historyIndex] || []).length;
                const isActive = page.id === activePage?.id;
                return (
                  <div
                    key={page.id}
                    className={`imk-thumb ${isActive ? "imk-thumb--active" : ""}`}
                    onClick={() => {
                      if (textDraft) commitTextDraft();
                      setActivePageId(page.id);
                      setSelectedId(null);
                    }}
                  >
                    <img src={page.thumbUrl} alt={page.name} />
                    <div className="imk-thumb__meta">
                      <span>
                        #{idx + 1} {page.name}
                      </span>
                      {count > 0 && <em className="imk-thumb__badge">{count}</em>}
                    </div>
                    <button
                      type="button"
                      className="imk-thumb__remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePage(page.id);
                      }}
                      title={t("移除此图", "Remove page")}
                      aria-label={t("移除此图", "Remove page")}
                    >
                      <X size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="imk-icon-btn"
              onClick={() => goToRelativePage(1)}
              title={t("下一张", "Next page")}
              aria-label={t("下一张", "Next page")}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

        {/* Compact footer tips */}
        <p className="imk-footer-note">
          {t(
            "本地处理不上传 · 支持直接 Ctrl/Cmd+V 粘贴截图 · 按住空格拖拽平移 · Ctrl/Cmd+滚轮缩放 · P红笔 / M荧光 / S印章 / T文字 / E橡皮擦 / Ctrl+Z撤回",
            "100% local in-browser · Paste screenshots with Ctrl/Cmd+V · Hold Space to pan · Ctrl/Cmd+Wheel to zoom · Shortcuts: P Pen / M Highlight / S Stamp / T Text / E Eraser / Ctrl+Z Undo",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
