import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  BarChart3,
  ChevronsDown,
  ChevronsUp,
  Download,
  Eye,
  EyeOff,
  FileArchive,
  FileDiff,
  Filter,
  FolderGit2,
  FolderOpen,
  FolderPlus,
  HelpCircle,
  Layers,
  Loader2,
  Play,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useToast } from "../components/toast";
import { readStorageItem, writeStorageItem } from "../lib/consent.js";
import { STORAGE_KEYS } from "../lib/site.js";
import {
  buildComparisonTree,
  collectAllDirKeys,
  collectFilePairNodes,
  COMMON_IGNORE_PRESET_TEXT,
  DEFAULT_COMPARE_SETTINGS,
  flattenVisibleRows,
} from "../lib/folder-compare-engine.js";
import {
  createSampleSources,
  createSubSource,
  expandZipEntry,
  loadFromDataTransfer,
  loadFromDirectoryHandle,
  loadFromFileList,
  loadFromZipFile,
} from "../lib/folder-compare-model.js";
import { compareContentPair } from "../lib/folder-compare-content.js";
import {
  buildSyncPlan,
  createFolderInSource,
  executeSyncPlan,
  exportSourceAsZip,
} from "../lib/folder-compare-sync.js";
import {
  formatBytes,
  parseFolderSnapshot,
  serializeFolderSnapshot,
  triggerBlobDownload,
} from "../lib/folder-compare-io.js";
import {
  CompareSettingsDialog,
  FiltersDialog,
  HelpDialog,
  NewFolderDialog,
  ReportDialog,
  StatsDialog,
  SyncPreviewDialog,
} from "./FolderCompareDialogs.jsx";
import { FolderCompareInspector } from "./FolderCompareInspector.jsx";
import { FolderCompareTree } from "./FolderCompareTree.jsx";
import "./folder-compare.css";

const PREFS_KEY = STORAGE_KEYS.folderComparePreferences;

function loadSavedPreferences() {
  try {
    const raw = JSON.parse(readStorageItem(PREFS_KEY, { fallback: "{}" }));
    if (raw && typeof raw === "object") {
      return {
        ...DEFAULT_COMPARE_SETTINGS,
        ...raw,
        textRules: {
          ...DEFAULT_COMPARE_SETTINGS.textRules,
          ...(raw.textRules || {}),
        },
        alignmentOverrides: [], // Never persist alignment overrides across new unrelated folders
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return { ...DEFAULT_COMPARE_SETTINGS };
}

export function FolderCompareTool({ language }) {
  const isEn = language === "en";
  const t = useCallback((zh, en) => (isEn ? en : zh), [isEn]);
  const pushToast = useToast();

  const workspaceRef = useRef(null);
  const searchInputRef = useRef(null);
  const leftDirInputRef = useRef(null);
  const rightDirInputRef = useRef(null);
  const leftFileInputRef = useRef(null);
  const rightFileInputRef = useRef(null);

  const [settings, setSettings] = useState(loadSavedPreferences);
  const [leftSource, setLeftSource] = useState(null);
  const [rightSource, setRightSource] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const [expandedKeys, setExpandedKeys] = useState(() => new Set());
  const [selectedKeys, setSelectedKeys] = useState(() => new Set());
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const [searchText, setSearchText] = useState("");
  const [dragTarget, setDragTarget] = useState(null); // "left" | "right" | null

  const [contentResults, setContentResults] = useState(() => new Map());
  const [workerFallbackNote, setWorkerFallbackNote] = useState(false);
  const [jobState, setJobState] = useState({
    active: false,
    kind: "", // "scan" | "content" | "sync" | "export"
    label: "",
    done: 0,
    total: 0,
  });

  const [pendingAlign, setPendingAlign] = useState(null); // { entry, side }
  const [dialog, setDialog] = useState(null); // { type, ... }
  const [inspectorPair, setInspectorPair] = useState(null);
  const [openMenu, setOpenMenu] = useState(null); // "sync" | "content" | "snapshot" | null

  const abortRef = useRef(null);
  const workerRef = useRef(null);
  const contentJobIdRef = useRef(0);

  // Measure workspace top so it fills the first viewport nicely
  useLayoutEffect(() => {
    const el = workspaceRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const top = Math.max(0, Math.round(rect.top + window.scrollY));
      el.style.setProperty("--fc-workspace-top", `${Math.min(top, 220)}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Persist user preferences when allowed
  useEffect(() => {
    try {
      const toStore = {
        ...settings,
        alignmentOverrides: [],
      };
      writeStorageItem(PREFS_KEY, JSON.stringify(toStore));
    } catch {
      // storage denied or quota error
    }
  }, [settings]);

  // Close top dropdown menus on outside click
  useEffect(() => {
    if (!openMenu) return undefined;
    const close = () => setOpenMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenu]);

  // Build comparison tree reactively
  const treeData = useMemo(() => {
    if (!leftSource && !rightSource) {
      return { roots: [], stats: null };
    }
    return buildComparisonTree(
      leftSource,
      rightSource,
      settings,
      contentResults,
    );
  }, [contentResults, leftSource, rightSource, settings]);

  const { rows, diffRowIndices } = useMemo(
    () => flattenVisibleRows(treeData.roots, expandedKeys, searchText),
    [expandedKeys, searchText, treeData.roots],
  );

  const jumpDiff = useCallback(
    (delta) => {
      if (!diffRowIndices.length) {
        pushToast(t("当前视图中没有差异文件", "No differing files in current view"), "default");
        return;
      }
      const pos = diffRowIndices.findIndex((i) =>
        delta > 0 ? i > focusedIndex : i >= focusedIndex,
      );
      let nextIdx;
      if (delta > 0) {
        nextIdx = pos >= 0 ? diffRowIndices[pos] : diffRowIndices[0];
      } else {
        const prevList = diffRowIndices.filter((i) => i < focusedIndex);
        nextIdx = prevList.length
          ? prevList[prevList.length - 1]
          : diffRowIndices[diffRowIndices.length - 1];
      }
      setFocusedIndex(nextIdx);
      const targetRow = rows[nextIdx];
      if (targetRow) {
        setSelectedKeys(new Set([targetRow.node.key]));
      }
    },
    [diffRowIndices, focusedIndex, pushToast, rows, t],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        if (workspaceRef.current && leftSource && rightSource) {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      } else if (e.altKey && e.key === "ArrowDown") {
        e.preventDefault();
        jumpDiff(1);
      } else if (e.altKey && e.key === "ArrowUp") {
        e.preventDefault();
        jumpDiff(-1);
      } else if (e.key === "Escape" && pendingAlign) {
        setPendingAlign(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jumpDiff, leftSource, pendingAlign, rightSource]);

  // Cleanup worker on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      workerRef.current?.terminate();
    };
  }, []);

  const pushHistorySnapshot = useCallback((nextLeft, nextRight) => {
    setHistory((prev) => {
      const base = prev.slice(0, historyIndex + 1);
      const next = [...base, { left: nextLeft, right: nextRight }].slice(-20);
      setHistoryIndex(next.length - 1);
      return next;
    });
  }, [historyIndex]);

  const applySources = useCallback(
    (nextLeft, nextRight, { resetHistory = false, autoExpandDiffs = true } = {}) => {
      setLeftSource(nextLeft);
      setRightSource(nextRight);
      setContentResults(new Map());
      setSelectedKeys(new Set());
      setFocusedIndex(-1);
      setPendingAlign(null);

      if (nextLeft && nextRight && autoExpandDiffs) {
        const preview = buildComparisonTree(nextLeft, nextRight, settings, null);
        setExpandedKeys(collectAllDirKeys(preview.roots, true));
      } else {
        setExpandedKeys(new Set());
      }

      if (resetHistory) {
        setHistory([{ left: nextLeft, right: nextRight }]);
        setHistoryIndex(0);
      } else if (nextLeft || nextRight) {
        pushHistorySnapshot(nextLeft, nextRight);
      }
    },
    [pushHistorySnapshot, settings],
  );

  // Run content comparison in Web Worker (with graceful main-thread fallback)
  const runContentCompare = useCallback(
    async (method) => {
      setOpenMenu(null);
      if (!leftSource || !rightSource) return;

      const updatedSettings = { ...settings, contentMethod: method };
      setSettings(updatedSettings);

      if (method === "none") {
        contentJobIdRef.current += 1;
        workerRef.current?.postMessage({
          type: "cancel",
          jobId: contentJobIdRef.current,
        });
        setContentResults(new Map());
        setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
        return;
      }

      const freshTree = buildComparisonTree(
        leftSource,
        rightSource,
        updatedSettings,
        null,
      );
      const pairs = collectFilePairNodes(freshTree.roots);
      if (pairs.length === 0) {
        pushToast(
          t("没有需要执行内容比对的双侧配对文件", "No paired files to compare"),
          "default",
        );
        return;
      }

      contentJobIdRef.current += 1;
      const jobId = contentJobIdRef.current;
      const nextMap = new Map();
      setContentResults(new Map());
      setJobState({
        active: true,
        kind: "content",
        label:
          method === "crc32"
            ? t("正在计算 CRC32…", "Computing CRC32…")
            : method === "binary"
              ? t("正在逐字节比对…", "Comparing bytes…")
              : t("正在执行规则文本比对…", "Comparing by text rules…"),
        done: 0,
        total: pairs.length,
      });

      let useWorker = typeof Worker !== "undefined";
      let worker = workerRef.current;
      if (useWorker && !worker) {
        try {
          worker = new Worker(
            new URL("./folder-compare.worker.js", import.meta.url),
            { type: "module" },
          );
          workerRef.current = worker;
        } catch {
          useWorker = false;
          setWorkerFallbackNote(true);
        }
      }

      const preparePayload = async (node) => {
        const l = node.left;
        const r = node.right;
        let leftFile = l.file || null;
        let rightFile = r.file || null;
        let leftBytes = null;
        let rightBytes = null;
        if (!leftFile && !l.snapshotOnly) {
          leftBytes = await l.getBytes();
        }
        if (!rightFile && !r.snapshotOnly) {
          rightBytes = await r.getBytes();
        }
        return {
          leftFile,
          rightFile,
          leftBytes,
          rightBytes,
          leftCrc: l.crc32 || null,
          rightCrc: r.crc32 || null,
        };
      };

      if (useWorker && worker) {
        let cursor = 0;
        let completed = 0;

        await new Promise((resolve) => {
          const cleanup = () => {
            worker.removeEventListener("message", onMessage);
            worker.removeEventListener("error", onError);
          };

          const pump = async () => {
            if (contentJobIdRef.current !== jobId) {
              cleanup();
              resolve();
              return;
            }
            if (cursor >= pairs.length) return;
            const node = pairs[cursor];
            cursor += 1;
            const payload = await preparePayload(node);
            if (contentJobIdRef.current !== jobId) {
              cleanup();
              resolve();
              return;
            }
            const transfers = [];
            if (payload.leftBytes?.buffer) transfers.push(payload.leftBytes.buffer);
            if (payload.rightBytes?.buffer) transfers.push(payload.rightBytes.buffer);

            worker.postMessage(
              {
                type: "compare-pair",
                jobId,
                nodeKey: node.key,
                ...payload,
                method,
                textRules: updatedSettings.textRules,
              },
              transfers,
            );
          };

          const onMessage = (event) => {
            const msg = event.data;
            if (!msg || msg.jobId !== jobId) return;
            if (msg.type === "pair-result") {
              nextMap.set(msg.nodeKey, msg.result);
              completed += 1;
              if (completed % 5 === 0 || completed === pairs.length) {
                setContentResults(new Map(nextMap));
                setJobState((prev) => ({ ...prev, done: completed }));
              }
              if (completed >= pairs.length) {
                cleanup();
                resolve();
              } else {
                pump();
              }
            }
          };

          const onError = () => {
            setWorkerFallbackNote(true);
            cleanup();
            resolve();
          };

          worker.addEventListener("message", onMessage);
          worker.addEventListener("error", onError);
          const concurrency = Math.min(3, pairs.length);
          for (let i = 0; i < concurrency; i += 1) {
            pump();
          }
        });
      } else {
        // Fallback: main-thread chunked comparison
        for (let i = 0; i < pairs.length; i += 1) {
          if (contentJobIdRef.current !== jobId) break;
          const node = pairs[i];
          const payload = await preparePayload(node);
          const result = await compareContentPair({
            leftInput: payload.leftFile || payload.leftBytes || null,
            rightInput: payload.rightFile || payload.rightBytes || null,
            leftCrc: payload.leftCrc,
            rightCrc: payload.rightCrc,
            method,
            textRules: updatedSettings.textRules,
          });
          nextMap.set(node.key, result);
          if ((i + 1) % 4 === 0 || i + 1 === pairs.length) {
            setContentResults(new Map(nextMap));
            setJobState((prev) => ({ ...prev, done: i + 1 }));
            await new Promise((r) => setTimeout(r, 0));
          }
        }
      }

      if (contentJobIdRef.current === jobId) {
        setContentResults(new Map(nextMap));
        setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
        pushToast(t("内容比对已完成", "Content comparison finished"), "success");
      }
    },
    [leftSource, pushToast, rightSource, settings, t],
  );

  const stopActiveJob = () => {
    abortRef.current?.abort();
    contentJobIdRef.current += 1;
    workerRef.current?.postMessage({
      type: "cancel",
      jobId: contentJobIdRef.current,
    });
    setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
    pushToast(t("已取消当前任务", "Task cancelled"), "default");
  };

  // Loaders for left or right side
  async function loadSideSource(side, loaderFn) {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setJobState({
      active: true,
      kind: "scan",
      label: t("正在扫描目录结构…", "Scanning directory structure…"),
      done: 0,
      total: 0,
    });

    try {
      const source = await loaderFn({
        signal: controller.signal,
        onProgress: ({ scannedCount }) =>
          setJobState((prev) => ({ ...prev, done: scannedCount })),
      });
      if (side === "left") {
        applySources(source, rightSource);
      } else {
        applySources(leftSource, source);
      }
      pushToast(
        t(`已载入 ${source.label}`, `Loaded ${source.label}`),
        "success",
      );
    } catch (err) {
      if (err?.name !== "AbortError") {
        pushToast(err?.message || String(err), "error");
      }
    } finally {
      setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
    }
  }

  async function pickDirectory(side) {
    if (typeof window.showDirectoryPicker === "function") {
      try {
        const handle = await window.showDirectoryPicker();
        await loadSideSource(side, (opts) =>
          loadFromDirectoryHandle(handle, opts),
        );
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    if (side === "left") leftDirInputRef.current?.click();
    else rightDirInputRef.current?.click();
  }

  function handleDirectoryInput(side, e) {
    const files = e.target.files;
    if (!files || !files.length) return;
    loadSideSource(side, (opts) => loadFromFileList(files, opts));
    e.target.value = "";
  }

  async function handleArchiveOrSnapshotInput(side, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    if (/\.zip$/i.test(file.name)) {
      await loadSideSource(side, (opts) => loadFromZipFile(file, opts));
    } else {
      try {
        const text = await file.text();
        const source = parseFolderSnapshot(text, file.name);
        if (side === "left") applySources(source, rightSource);
        else applySources(leftSource, source);
        pushToast(
          t(`已加载快照 ${source.rootName}`, `Loaded snapshot ${source.rootName}`),
          "success",
        );
      } catch (err) {
        pushToast(err?.message || String(err), "error");
      }
    }
  }

  async function handleDrop(side, e) {
    e.preventDefault();
    setDragTarget(null);
    const dt = e.dataTransfer;
    if (!dt) return;
    const files = Array.from(dt.files || []);
    if (files.length === 1 && /\.utsnap\.json$/i.test(files[0].name)) {
      try {
        const text = await files[0].text();
        const source = parseFolderSnapshot(text, files[0].name);
        if (side === "left") applySources(source, rightSource);
        else applySources(leftSource, source);
        pushToast(
          t(`已加载快照 ${source.rootName}`, `Loaded snapshot ${source.rootName}`),
          "success",
        );
      } catch (err) {
        pushToast(err?.message || String(err), "error");
      }
      return;
    }
    await loadSideSource(side, (opts) => loadFromDataTransfer(dt, opts));
  }

  function loadSamples() {
    const { left, right } = createSampleSources(language);
    applySources(left, right, { resetHistory: true, autoExpandDiffs: true });
    pushToast(
      t("已载入示例项目目录", "Loaded sample project folders"),
      "success",
    );
  }

  async function refreshRescan() {
    if (!leftSource && !rightSource) return;
    const reload = async (src) => {
      if (src?.sourceType === "fsa" && src.rootHandle) {
        return loadFromDirectoryHandle(src.rootHandle);
      }
      return src;
    };
    setJobState({
      active: true,
      kind: "scan",
      label: t("正在重新扫描…", "Rescanning…"),
      done: 0,
      total: 0,
    });
    try {
      const [nl, nr] = await Promise.all([
        reload(leftSource),
        reload(rightSource),
      ]);
      applySources(nl, nr, { autoExpandDiffs: false });
      pushToast(t("已刷新对比视图", "Comparison refreshed"), "success");
    } catch (err) {
      pushToast(err?.message || String(err), "error");
    } finally {
      setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
    }
  }

  function swapSides() {
    if (!leftSource && !rightSource) return;
    applySources(rightSource, leftSource);
  }

  function goHistory(delta) {
    const nextIdx = historyIndex + delta;
    if (nextIdx < 0 || nextIdx >= history.length) return;
    const item = history[nextIdx];
    setHistoryIndex(nextIdx);
    setLeftSource(item.left);
    setRightSource(item.right);
    setContentResults(new Map());
    setSelectedKeys(new Set());
  }

  function handleSetBase(targetSide, node) {
    if (targetSide === "both" && node.left && node.right) {
      const nl = createSubSource(leftSource, node.left.relPath);
      const nr = createSubSource(rightSource, node.right.relPath);
      applySources(nl, nr);
    } else if (targetSide === "left" && node.left) {
      applySources(createSubSource(leftSource, node.left.relPath), rightSource);
    } else if (targetSide === "right" && node.right) {
      applySources(leftSource, createSubSource(rightSource, node.right.relPath));
    }
  }

  async function handleExpandZip(side, relPath) {
    try {
      if (side === "left" && leftSource) {
        const next = await expandZipEntry(leftSource, relPath);
        setLeftSource(next);
      } else if (side === "right" && rightSource) {
        const next = await expandZipEntry(rightSource, relPath);
        setRightSource(next);
      }
      pushToast(t("已展开 ZIP 压缩包内容", "Expanded ZIP archive"), "success");
    } catch (err) {
      pushToast(err?.message || String(err), "error");
    }
  }

  function openSyncDialog(strategy, overrideSelected = null) {
    setOpenMenu(null);
    if (!leftSource || !rightSource) return;
    const plan = buildSyncPlan(
      treeData.roots,
      overrideSelected,
      strategy,
      { respectFilters: !settings.suppressFilters },
    );
    setDialog({ type: "sync", plan });
  }

  async function runSyncPlan(plan) {
    setJobState({
      active: true,
      kind: "sync",
      label: t("正在同步文件…", "Synchronizing files…"),
      done: 0,
      total: plan.activeCount,
    });
    try {
      const res = await executeSyncPlan(plan, leftSource, rightSource, {
        onProgress: ({ completed, total }) =>
          setJobState((prev) => ({ ...prev, done: completed, total })),
      });
      setLeftSource(res.leftSource);
      setRightSource(res.rightSource);
      setContentResults(new Map());
      if (res.failures.length > 0) {
        pushToast(
          t(
            `完成 ${res.completed - res.failures.length} 项，失败 ${res.failures.length} 项：${res.failures[0].message}`,
            `Completed with ${res.failures.length} error(s): ${res.failures[0].message}`,
          ),
          "error",
        );
      } else {
        pushToast(
          t(`已成功执行 ${res.completed} 项操作`, `Executed ${res.completed} operation(s)`),
          "success",
        );
      }
    } catch (err) {
      pushToast(err?.message || String(err), "error");
    } finally {
      setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
    }
  }

  async function handleExportSideZip(side) {
    const source = side === "left" ? leftSource : rightSource;
    if (!source) return;
    setJobState({
      active: true,
      kind: "export",
      label: t("正在打包 ZIP…", "Packing ZIP archive…"),
      done: 0,
      total: source.entries.size,
    });
    try {
      const blob = await exportSourceAsZip(source, {
        onProgress: ({ completed, total }) =>
          setJobState((prev) => ({ ...prev, done: completed, total })),
      });
      triggerBlobDownload(blob, `${source.rootName || side}-synced.zip`);
      pushToast(t("已导出同步后的 ZIP 压缩包", "Exported synced ZIP"), "success");
    } catch (err) {
      pushToast(err?.message || String(err), "error");
    } finally {
      setJobState({ active: false, kind: "", label: "", done: 0, total: 0 });
    }
  }

  function saveSnapshot(side) {
    setOpenMenu(null);
    const source = side === "left" ? leftSource : rightSource;
    if (!source) return;
    const crcMap = new Map();
    const collectCrc = (nodes) => {
      for (const node of nodes) {
        if (node.kind === "file") {
          if (side === "left" && node.left && node.contentResult?.leftCrc) {
            crcMap.set(node.left.relPath, node.contentResult.leftCrc);
          }
          if (side === "right" && node.right && node.contentResult?.rightCrc) {
            crcMap.set(node.right.relPath, node.contentResult.rightCrc);
          }
        } else if (node.children?.length) {
          collectCrc(node.children);
        }
      }
    };
    collectCrc(treeData.roots);
    const json = serializeFolderSnapshot(source, crcMap);
    triggerBlobDownload(
      new Blob([json], { type: "application/json;charset=utf-8" }),
      `${source.rootName || side}.utsnap.json`,
    );
    pushToast(t("已保存文件夹快照", "Folder snapshot saved"), "success");
  }

  function handleSelectRow(keys, index, mode) {
    setFocusedIndex(index);
    setSelectedKeys((prev) => {
      if (mode === "single") return new Set(keys);
      const next = new Set(prev);
      if (mode === "toggle") {
        for (const k of keys) {
          if (next.has(k)) next.delete(k);
          else next.add(k);
        }
      } else if (mode === "range") {
        return new Set(keys);
      }
      return next;
    });
  }

  function handleKeyNavigate(e) {
    if (!rows.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(rows.length - 1, focusedIndex + 1);
      setFocusedIndex(next);
      setSelectedKeys(new Set([rows[next].node.key]));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = Math.max(0, focusedIndex - 1);
      setFocusedIndex(next);
      setSelectedKeys(new Set([rows[next].node.key]));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const current = rows[focusedIndex];
      if (!current) return;
      if (current.node.kind === "dir") {
        toggleExpand(current.node.key);
      } else {
        setInspectorPair({
          left: current.node.left,
          right: current.node.right,
          node: current.node,
        });
      }
    } else if (e.key === " ") {
      e.preventDefault();
      const current = rows[focusedIndex];
      if (!current) return;
      handleSelectRow([current.node.key], focusedIndex, "toggle");
    }
  }

  function toggleExpand(key) {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  const hasBoth = Boolean(leftSource && rightSource);
  const stats = treeData.stats;
  const hasActiveFilter = Boolean(
    settings.nameFilterText ||
      settings.includeFiles.length ||
      settings.excludeFiles.length ||
      settings.includeFolders.length ||
      settings.excludeFolders.length ||
      settings.excludeSystemFiles ||
      settings.minSizeBytes != null ||
      settings.maxSizeBytes != null ||
      settings.modifiedAfter ||
      settings.modifiedBefore,
  );

  const displayFilterOptions = [
    ["all", t("全部", "All")],
    ["diffs", t("仅差异", "Diffs")],
    ["same", t("相同", "Same")],
    ["orphans", t("仅孤立", "Orphans")],
    ["diffs-no-orphans", t("仅修改", "Modified")],
    ["left-newer", t("左较新", "Left Newer")],
    ["right-newer", t("右较新", "Right Newer")],
  ];

  return (
    <div ref={workspaceRef} className="fc-workspace">
      {/* Hidden inputs for cross-browser folder/archive/snapshot picking */}
      <input
        ref={leftDirInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        hidden
        onChange={(e) => handleDirectoryInput("left", e)}
      />
      <input
        ref={rightDirInputRef}
        type="file"
        webkitdirectory=""
        directory=""
        multiple
        hidden
        onChange={(e) => handleDirectoryInput("right", e)}
      />
      <input
        ref={leftFileInputRef}
        type="file"
        accept=".zip,.utsnap.json,.json"
        hidden
        onChange={(e) => handleArchiveOrSnapshotInput("left", e)}
      />
      <input
        ref={rightFileInputRef}
        type="file"
        accept=".zip,.utsnap.json,.json"
        hidden
        onChange={(e) => handleArchiveOrSnapshotInput("right", e)}
      />

      {/* Top Primary Toolbar */}
      <div className="fc-toolbar">
        <div className="fc-toolbar__group">
          <button
            type="button"
            className="fc-tool-btn fc-tool-btn--accent"
            onClick={loadSamples}
          >
            <Sparkles size={14} /> {t("加载示例", "Load Sample")}
          </button>

          <button
            type="button"
            className="fc-tool-btn"
            disabled={!hasBoth}
            onClick={refreshRescan}
            title={t("重新扫描当前目录", "Rescan folders")}
          >
            <RefreshCw size={14} /> {t("刷新", "Refresh")}
          </button>

          <button
            type="button"
            className="fc-tool-btn"
            disabled={!leftSource && !rightSource}
            onClick={swapSides}
            title={t("交换左右目录", "Swap left and right")}
          >
            <ArrowLeftRight size={14} /> {t("交换", "Swap")}
          </button>

          <div className="fc-dropdown">
            <button
              type="button"
              className={`fc-tool-btn ${settings.contentMethod !== "none" ? "is-active" : ""}`}
              disabled={!hasBoth}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === "content" ? null : "content");
              }}
            >
              <Play size={14} />
              {settings.contentMethod === "crc32"
                ? t("内容: CRC32", "Content: CRC32")
                : settings.contentMethod === "binary"
                  ? t("内容: 二进制", "Content: Binary")
                  : settings.contentMethod === "rules"
                    ? t("内容: 规则文本", "Content: Rules")
                    : t("内容比对", "Content Compare")}
            </button>
            {openMenu === "content" ? (
              <div className="fc-dropdown__menu" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => runContentCompare("crc32")}>
                  {t("CRC32 校验和比对（快速可靠）", "CRC32 Checksum Compare")}
                </button>
                <button type="button" onClick={() => runContentCompare("binary")}>
                  {t("逐字节二进制比对", "Byte-by-byte Binary Compare")}
                </button>
                <button type="button" onClick={() => runContentCompare("rules")}>
                  {t("按文本规则比对（忽略空白/换行/大小写）", "Rule-based Text Compare")}
                </button>
                <div className="fc-menu-divider" />
                <button type="button" onClick={() => runContentCompare("none")}>
                  {t("仅使用快速元信息（清除内容缓存）", "Quick Metadata Only")}
                </button>
              </div>
            ) : null}
          </div>

          <div className="fc-dropdown">
            <button
              type="button"
              className="fc-tool-btn"
              disabled={!hasBoth}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === "sync" ? null : "sync");
              }}
            >
              <FolderGit2 size={14} /> {t("协调与同步", "Sync & Reconcile")}
            </button>
            {openMenu === "sync" ? (
              <div className="fc-dropdown__menu" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => openSyncDialog("update-right", null)}
                >
                  <ArrowRight size={14} /> {t("更新右侧（左→右）", "Update Right (L → R)")}
                </button>
                <button
                  type="button"
                  onClick={() => openSyncDialog("update-left", null)}
                >
                  <ArrowLeft size={14} /> {t("更新左侧（右→左）", "Update Left (R → L)")}
                </button>
                <button
                  type="button"
                  onClick={() => openSyncDialog("update-both", null)}
                >
                  <ArrowLeftRight size={14} /> {t("双向更新（互补较新/独有）", "Update Both Sides")}
                </button>
                <div className="fc-menu-divider" />
                <button
                  type="button"
                  onClick={() => openSyncDialog("mirror-right", null)}
                >
                  {t("镜像到右侧（含删除右侧孤立）", "Mirror to Right (Exact)")}
                </button>
                <button
                  type="button"
                  onClick={() => openSyncDialog("mirror-left", null)}
                >
                  {t("镜像到左侧（含删除左侧孤立）", "Mirror to Left (Exact)")}
                </button>
                {selectedKeys.size > 0 ? (
                  <>
                    <div className="fc-menu-divider" />
                    <button
                      type="button"
                      onClick={() => openSyncDialog("copy-to-right", selectedKeys)}
                    >
                      {t("复制选中项到右侧", "Copy Selected to Right")}
                    </button>
                    <button
                      type="button"
                      onClick={() => openSyncDialog("copy-to-left", selectedKeys)}
                    >
                      {t("复制选中项到左侧", "Copy Selected to Left")}
                    </button>
                    <button
                      type="button"
                      className="is-danger"
                      onClick={() => openSyncDialog("delete-both", selectedKeys)}
                    >
                      <Trash2 size={14} /> {t("删除选中项…", "Delete Selected…")}
                    </button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>

        <div className="fc-toolbar__group">
          <button
            type="button"
            className="fc-tool-btn"
            onClick={() => setDialog({ type: "settings" })}
          >
            <SlidersHorizontal size={14} /> {t("比对设置", "Rules")}
          </button>
          <button
            type="button"
            className={`fc-tool-btn ${hasActiveFilter ? "is-active" : ""}`}
            onClick={() => setDialog({ type: "filters" })}
          >
            <Filter size={14} /> {t("过滤条件", "Filters")}
          </button>

          <div className="fc-dropdown">
            <button
              type="button"
              className="fc-tool-btn"
              disabled={!leftSource && !rightSource}
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu(openMenu === "snapshot" ? null : "snapshot");
              }}
            >
              <Download size={14} /> {t("快照与报告", "Snapshot & Report")}
            </button>
            {openMenu === "snapshot" ? (
              <div className="fc-dropdown__menu fc-dropdown__menu--right" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  disabled={!hasBoth}
                  onClick={() => {
                    setOpenMenu(null);
                    setDialog({ type: "report" });
                  }}
                >
                  <FileDiff size={14} /> {t("导出对比报告 (HTML/CSV/MD)…", "Export Report…")}
                </button>
                <div className="fc-menu-divider" />
                <button
                  type="button"
                  disabled={!leftSource}
                  onClick={() => saveSnapshot("left")}
                >
                  <Download size={14} /> {t("保存左侧目录快照 (.utsnap.json)", "Save Left Snapshot")}
                </button>
                <button
                  type="button"
                  disabled={!rightSource}
                  onClick={() => saveSnapshot("right")}
                >
                  <Download size={14} /> {t("保存右侧目录快照 (.utsnap.json)", "Save Right Snapshot")}
                </button>
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="fc-tool-btn"
            disabled={!hasBoth}
            onClick={() => setDialog({ type: "stats" })}
          >
            <BarChart3 size={14} /> {t("统计", "Stats")}
          </button>
          <button
            type="button"
            className="fc-tool-btn"
            onClick={() => setDialog({ type: "help" })}
          >
            <HelpCircle size={14} /> {t("使用帮助", "Help")}
          </button>
        </div>
      </div>

      {/* Secondary Filter & Navigation Bar */}
      <div className="fc-filterbar">
        <div className="fc-seg-group fc-seg-group--compact">
          {displayFilterOptions.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={settings.displayFilter === id ? "is-active" : ""}
              onClick={() =>
                setSettings((prev) => ({ ...prev, displayFilter: id }))
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="fc-filterbar__controls">
          <button
            type="button"
            className={`fc-chip-btn ${settings.ignoreMinor ? "is-active" : ""}`}
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                ignoreMinor: !prev.ignoreMinor,
              }))
            }
            title={t("将次要差异视为相同", "Treat minor differences as same")}
          >
            {t("忽略次要", "Ignore Minor")}
          </button>

          <button
            type="button"
            className={`fc-chip-btn ${settings.suppressFilters ? "is-warn" : ""}`}
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                suppressFilters: !prev.suppressFilters,
              }))
            }
            title={t("临时显示被过滤隐藏的条目", "Temporarily show filtered items")}
          >
            {settings.suppressFilters ? <Eye size={13} /> : <EyeOff size={13} />}
            {t("停用过滤", "Suppress")}
          </button>

          <button
            type="button"
            className={`fc-chip-btn ${settings.viewMode === "flatten" ? "is-active" : ""}`}
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                viewMode: prev.viewMode === "tree" ? "flatten" : "tree",
              }))
            }
            title={t("平铺所有子目录文件进行对比", "Flatten all folders")}
          >
            <Layers size={13} />
            {settings.viewMode === "flatten"
              ? t("平铺视图", "Flattened")
              : t("树形视图", "Tree")}
          </button>

          <div className="fc-icon-pair">
            <button
              type="button"
              disabled={!hasBoth || settings.viewMode === "flatten"}
              onClick={() => setExpandedKeys(collectAllDirKeys(treeData.roots, false))}
              title={t("全部展开", "Expand all")}
            >
              <ChevronsDown size={14} />
            </button>
            <button
              type="button"
              disabled={!hasBoth || settings.viewMode === "flatten"}
              onClick={() => setExpandedKeys(new Set())}
              title={t("全部折叠", "Collapse all")}
            >
              <ChevronsUp size={14} />
            </button>
            <button
              type="button"
              disabled={!hasBoth}
              onClick={() => jumpDiff(-1)}
              title={t("上一个差异 (Alt+↑)", "Previous diff (Alt+↑)")}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              disabled={!hasBoth}
              onClick={() => jumpDiff(1)}
              title={t("下一个差异 (Alt+↓)", "Next diff (Alt+↓)")}
            >
              <ArrowDown size={14} />
            </button>
          </div>

          <div className="fc-quick-input">
            <Filter size={12} />
            <input
              type="text"
              value={settings.nameFilterText}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  nameFilterText: e.target.value,
                }))
              }
              placeholder={t("文件过滤，如 *.js;-dist/", "Mask e.g. *.js;-dist/")}
              aria-label="Name filter"
            />
            <button
              type="button"
              className="fc-quick-preset-btn"
              title={t("切换常用忽略规则", "Toggle common ignore preset")}
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  nameFilterText:
                    prev.nameFilterText === COMMON_IGNORE_PRESET_TEXT
                      ? ""
                      : COMMON_IGNORE_PRESET_TEXT,
                }))
              }
            >
              {settings.nameFilterText === COMMON_IGNORE_PRESET_TEXT
                ? t("已过滤", "Preset")
                : t("预设", "Preset")}
            </button>
          </div>

          <div className="fc-quick-input fc-quick-input--search">
            <Search size={12} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t("搜索路径 (Ctrl+F)", "Find path (Ctrl+F)")}
              aria-label="Search path"
            />
            {searchText ? (
              <button
                type="button"
                className="fc-clear-x"
                onClick={() => setSearchText("")}
                aria-label="Clear"
              >
                <X size={12} />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Pending Manual Align Guide Banner */}
      {pendingAlign ? (
        <div className="fc-align-banner">
          <span>
            {t(
              `手动对齐模式：请点击${pendingAlign.side === "left" ? "右侧" : "左侧"}任意同类型项目，与「${pendingAlign.entry.name}」对齐。`,
              `Manual Align: Click a matching item on the ${pendingAlign.side === "left" ? "right" : "left"} side to pair with "${pendingAlign.entry.name}".`,
            )}
          </span>
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={() => setPendingAlign(null)}
          >
            {t("取消对齐", "Cancel")}
          </button>
        </div>
      ) : null}

      {workerFallbackNote ? (
        <div className="fc-info-banner fc-info-banner--inline">
          {t(
            "当前环境限制后台线程，内容比对已自动切换为主线程分帧模式，功能不受影响。",
            "Worker thread unavailable; content comparison automatically switched to chunked main-thread mode.",
          )}
        </div>
      ) : null}

      {/* Dual Base Folder Bars */}
      <div className="fc-base-bars">
        {[
          { side: "left", source: leftSource },
          { side: "right", source: rightSource },
        ].map(({ side, source }) => (
          <div className="fc-base-bar" key={side}>
            <div className="fc-base-bar__info">
              <span className="fc-side-badge">
                {side === "left" ? t("左", "L") : t("右", "R")}
              </span>
              {source ? (
                <>
                  <strong className="fc-base-path" title={source.label}>
                    {source.label}
                  </strong>
                  <span
                    className={`fc-mode-tag ${source.writable ? "is-writable" : ""}`}
                  >
                    {source.writable
                      ? t("本地可写", "Disk R/W")
                      : source.sourceType === "zip"
                        ? "ZIP"
                        : source.sourceType === "snapshot"
                          ? t("快照", "Snapshot")
                          : source.sourceType === "sample"
                            ? t("示例", "Sample")
                            : t("只读内存", "Read-only")}
                  </span>
                  {source.dirtyVirtual ? (
                    <button
                      type="button"
                      className="fc-export-zip-pill"
                      onClick={() => handleExportSideZip(side)}
                    >
                      <Download size={12} /> {t("导出同步 ZIP", "Export Synced ZIP")}
                    </button>
                  ) : null}
                </>
              ) : (
                <span className="fc-base-empty">
                  {side === "left"
                    ? t("未选择左侧目录", "No left folder selected")
                    : t("未选择右侧目录", "No right folder selected")}
                </span>
              )}
            </div>

            <div className="fc-base-bar__actions">
              {side === "left" ? (
                <div className="fc-history-btns">
                  <button
                    type="button"
                    disabled={historyIndex <= 0}
                    onClick={() => goHistory(-1)}
                    title={t("后退到上一组目录", "Back")}
                  >
                    <ArrowLeft size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={historyIndex >= history.length - 1}
                    onClick={() => goHistory(1)}
                    title={t("前进到下一组目录", "Forward")}
                  >
                    <ArrowRight size={13} />
                  </button>
                </div>
              ) : null}

              {source ? (
                <button
                  type="button"
                  className="fc-mini-btn"
                  onClick={() =>
                    setDialog({
                      type: "new-folder",
                      side,
                      parentPath: "",
                    })
                  }
                  title={t("新建根级文件夹", "New folder")}
                >
                  <FolderPlus size={13} />
                </button>
              ) : null}

              <button
                type="button"
                className="fc-mini-btn"
                onClick={() => pickDirectory(side)}
              >
                <FolderOpen size={13} /> {t("选择目录", "Folder")}
              </button>
              <button
                type="button"
                className="fc-mini-btn"
                onClick={() =>
                  side === "left"
                    ? leftFileInputRef.current?.click()
                    : rightFileInputRef.current?.click()
                }
              >
                <FileArchive size={13} /> {t("ZIP/快照", "ZIP/Snap")}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Area: Dropzone Empty State OR Virtual Comparison Tree */}
      {!leftSource || !rightSource ? (
        <div className="fc-drop-grid">
          {[
            {
              side: "left",
              source: leftSource,
              title: t("左侧基准文件夹", "Left Base Folder"),
            },
            {
              side: "right",
              source: rightSource,
              title: t("右侧对比文件夹", "Right Base Folder"),
            },
          ].map(({ side, source, title }) => (
            <div
              key={side}
              className={`fc-dropzone ${dragTarget === side ? "is-dragover" : ""} ${source ? "is-loaded" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragTarget(side);
              }}
              onDragLeave={() => setDragTarget(null)}
              onDrop={(e) => handleDrop(side, e)}
            >
              <div className="fc-dropzone__icon">
                {source ? <FolderGit2 size={28} /> : <Upload size={28} />}
              </div>
              <h3>{title}</h3>
              {source ? (
                <p className="fc-dropzone__loaded">
                  {t(
                    `已就绪：${source.label}（${source.entries.size} 项），请继续选择另一侧或直接替换。`,
                    `Ready: ${source.label} (${source.entries.size} entries). Pick the other side or replace.`,
                  )}
                </p>
              ) : (
                <p>
                  {t(
                    "将本地文件夹、.zip 压缩包或 .utsnap.json 快照拖放到此处，或点击下方按钮载入。",
                    "Drop a local folder, .zip archive, or .utsnap.json snapshot here, or use the buttons below.",
                  )}
                </p>
              )}
              <div className="fc-dropzone__btns">
                <button
                  type="button"
                  className="fc-btn fc-btn--primary"
                  onClick={() => pickDirectory(side)}
                >
                  <FolderOpen size={15} /> {t("选择本地文件夹", "Select Folder")}
                </button>
                <button
                  type="button"
                  className="fc-btn fc-btn--secondary"
                  onClick={() =>
                    side === "left"
                      ? leftFileInputRef.current?.click()
                      : rightFileInputRef.current?.click()
                  }
                >
                  <FileArchive size={15} /> {t("导入 ZIP / 快照", "Import ZIP / Snapshot")}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <FolderCompareTree
          rows={rows}
          selectedKeys={selectedKeys}
          focusedIndex={focusedIndex}
          showCrcColumn={settings.contentMethod === "crc32"}
          sortBy={settings.sortBy}
          sortDir={settings.sortDir}
          viewMode={settings.viewMode}
          pendingAlign={pendingAlign}
          language={language}
          onToggleSort={(col) =>
            setSettings((prev) => ({
              ...prev,
              sortBy: col,
              sortDir:
                prev.sortBy === col && prev.sortDir === "asc" ? "desc" : "asc",
            }))
          }
          onToggleExpand={toggleExpand}
          onExpandZip={handleExpandZip}
          onSelectRow={handleSelectRow}
          onOpenRow={(node) =>
            setInspectorPair({
              left: node.left,
              right: node.right,
              node,
            })
          }
          onQuickCopy={(node, targetSide) => {
            const strategy =
              targetSide === "right" ? "copy-to-right" : "copy-to-left";
            openSyncDialog(strategy, new Set([node.key]));
          }}
          onSetBase={handleSetBase}
          onStartAlign={(entry, side) => setPendingAlign({ entry, side })}
          onCompleteAlign={(targetEntry, targetSide) => {
            if (!pendingAlign) return;
            const leftPath =
              pendingAlign.side === "left"
                ? pendingAlign.entry.relPath
                : targetEntry.relPath;
            const rightPath =
              pendingAlign.side === "right"
                ? pendingAlign.entry.relPath
                : targetEntry.relPath;
            setSettings((prev) => ({
              ...prev,
              alignmentOverrides: [
                ...(prev.alignmentOverrides || []),
                { leftPath, rightPath },
              ],
            }));
            setPendingAlign(null);
            pushToast(
              t(
                `已添加手动对齐：${leftPath} ↔ ${rightPath}`,
                `Aligned ${leftPath} ↔ ${rightPath}`,
              ),
              "success",
            );
          }}
          onRequestDelete={(side, node) =>
            openSyncDialog(
              side === "left" ? "delete-left" : "delete-right",
              new Set([node.key]),
            )
          }
          onRequestNewFolder={(side, parentPath) =>
            setDialog({ type: "new-folder", side, parentPath })
          }
          onCopyPath={async (path) => {
            try {
              await navigator.clipboard.writeText(path);
              pushToast(t("已复制相对路径", "Relative path copied"), "success");
            } catch {
              pushToast(t("无法访问剪贴板", "Clipboard unavailable"), "error");
            }
          }}
          onKeyNavigate={handleKeyNavigate}
        />
      )}

      {/* Bottom Status Bar */}
      <footer className="fc-statusbar">
        <div className="fc-statusbar__left">
          {jobState.active ? (
            <div className="fc-progress-inline">
              <Loader2 size={13} className="fc-spin" />
              <span>
                {jobState.label}
                {jobState.total > 0
                  ? ` (${jobState.done}/${jobState.total})`
                  : jobState.done > 0
                    ? ` (${jobState.done})`
                    : ""}
              </span>
              <button
                type="button"
                className="fc-stop-btn"
                onClick={stopActiveJob}
              >
                <Square size={10} /> {t("停止", "Stop")}
              </button>
            </div>
          ) : stats ? (
            <div className="fc-status-pills">
              <span className="fc-st-item fc-st-item--diff">
                <i /> {t(`差异 ${stats.diffCount}`, `Diff ${stats.diffCount}`)}
              </span>
              <span className="fc-st-item fc-st-item--minor">
                <i /> {t(`次要 ${stats.minorCount}`, `Minor ${stats.minorCount}`)}
              </span>
              <span className="fc-st-item fc-st-item--left">
                <i /> {t(`仅左 ${stats.leftOrphanCount}`, `Left ${stats.leftOrphanCount}`)}
              </span>
              <span className="fc-st-item fc-st-item--right">
                <i /> {t(`仅右 ${stats.rightOrphanCount}`, `Right ${stats.rightOrphanCount}`)}
              </span>
              <span className="fc-st-item fc-st-item--same">
                <i /> {t(`相同 ${stats.sameCount}`, `Same ${stats.sameCount}`)}
              </span>
            </div>
          ) : (
            <span className="fc-muted-note">
              {t(
                "所有目录扫描、文件读取与比较均在本地浏览器内完成，不上传服务器。",
                "All folder scanning and comparison run locally in your browser.",
              )}
            </span>
          )}
        </div>

        <div className="fc-statusbar__right">
          {hasBoth ? (
            <>
              <span>
                {t(`显示 ${rows.length} 行`, `${rows.length} visible`)}
              </span>
              {selectedKeys.size > 0 ? (
                <span>
                  {t(`已选 ${selectedKeys.size} 项`, `${selectedKeys.size} selected`)}
                </span>
              ) : null}
              <span>
                {formatBytes(stats?.leftBytes || 0)} / {formatBytes(stats?.rightBytes || 0)}
              </span>
            </>
          ) : null}
        </div>
      </footer>

      {/* Modals */}
      {dialog?.type === "settings" ? (
        <CompareSettingsDialog
          settings={settings}
          language={language}
          onApply={(next) => {
            const methodChanged = next.contentMethod !== settings.contentMethod;
            setSettings(next);
            if (methodChanged && hasBoth) {
              setTimeout(() => runContentCompare(next.contentMethod), 0);
            }
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "filters" ? (
        <FiltersDialog
          settings={settings}
          language={language}
          onApply={setSettings}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "sync" ? (
        <SyncPreviewDialog
          plan={dialog.plan}
          leftSource={leftSource}
          rightSource={rightSource}
          language={language}
          onConfirm={runSyncPlan}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "report" ? (
        <ReportDialog
          rows={rows}
          stats={stats || { sameCount: 0, diffCount: 0, minorCount: 0, leftOrphanCount: 0, rightOrphanCount: 0 }}
          leftTitle={leftSource?.label || "Left"}
          rightTitle={rightSource?.label || "Right"}
          language={language}
          onCopy={async (content) => {
            try {
              await navigator.clipboard.writeText(content);
              pushToast(t("报告已复制到剪贴板", "Report copied"), "success");
            } catch {
              pushToast(t("剪贴板复制失败", "Copy failed"), "error");
            }
          }}
          onDownload={(content, filename, mime) => {
            triggerBlobDownload(new Blob([content], { type: mime }), filename);
            pushToast(t("已下载比较报告", "Report downloaded"), "success");
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "stats" && stats ? (
        <StatsDialog
          stats={stats}
          leftSource={leftSource}
          rightSource={rightSource}
          language={language}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "new-folder" ? (
        <NewFolderDialog
          sideLabel={
            dialog.side === "left" ? t("左侧", "Left") : t("右侧", "Right")
          }
          parentPath={dialog.parentPath}
          language={language}
          onCreate={async (folderName) => {
            if (dialog.side === "left" && leftSource) {
              const updated = await createFolderInSource(
                leftSource,
                dialog.parentPath,
                folderName,
              );
              setLeftSource(updated);
            } else if (dialog.side === "right" && rightSource) {
              const updated = await createFolderInSource(
                rightSource,
                dialog.parentPath,
                folderName,
              );
              setRightSource(updated);
            }
            pushToast(t("文件夹已创建", "Folder created"), "success");
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}

      {dialog?.type === "help" ? (
        <HelpDialog language={language} onClose={() => setDialog(null)} />
      ) : null}

      {inspectorPair ? (
        <FolderCompareInspector
          pair={inspectorPair}
          language={language}
          onCopyPairSide={(pair, targetSide) => {
            setInspectorPair(null);
            if (pair.node) {
              openSyncDialog(
                targetSide === "right" ? "copy-to-right" : "copy-to-left",
                new Set([pair.node.key]),
              );
            }
          }}
          onClose={() => setInspectorPair(null)}
        />
      ) : null}
    </div>
  );
}
