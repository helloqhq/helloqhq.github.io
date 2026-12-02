import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Bookmark,
  ClipboardPaste,
  Columns3,
  Download,
  EyeOff,
  FileSpreadsheet,
  FolderOpen,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  LockOpen,
  Minus,
  Plus,
  Redo2,
  RefreshCw,
  Rows3,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  TableProperties,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { useToast } from "../components/toast";
import { readStorageItem, writeStorageItem } from "../lib/consent.js";
import { STORAGE_KEYS } from "../lib/site.js";
import {
  buildComparisonColumns,
  createEmptyRawTable,
  createSampleTables,
  DEFAULT_COLUMN_HANDLING,
  DEFAULT_REGIONAL_SETTINGS,
  DEFAULT_TABLE_COMPARE_SETTINGS,
  DEFAULT_VIEW_SETTINGS,
  getColumnDisplayName,
  getTableColCount,
  getTableDataSlice,
  getTableHeaders,
  MAX_TABLE_RECOMMENDED_BYTES,
  MAX_TABLE_RECOMMENDED_ROWS,
  normalizeRawRows,
  resolveHasHeader,
} from "../lib/table-compare-model.js";
import {
  decodeTableBytes,
  detectFirstLineHeader,
  loadTableFromFile,
  loadTableFromText,
  parseDelimitedTableText,
  parseFixedWidthTableText,
  parseSpreadsheetBuffer,
  parseTableSession,
  serializeTableSession,
  serializeTableToDelimitedBytes,
  serializeTableToXlsxBytes,
  TABLE_ENCODINGS,
  triggerTableDownload,
} from "../lib/table-compare-io.js";
import { compareTables } from "../lib/table-compare-engine.js";
import { TableCompareGrid } from "./TableCompareGrid.jsx";
import {
  ColumnRuleQuickDialog,
  FindGoToDialog,
  HelpDialog,
  PasteDataDialog,
  ReportDialog,
  SessionSettingsDialog,
  SessionsDialog,
  StatsDialog,
  TableDialog,
} from "./TableCompareDialogs.jsx";
import "./table-compare.css";

const PREFS_KEY = STORAGE_KEYS.tableComparePreferences;
const SESSIONS_KEY = STORAGE_KEYS.tableCompareSessions;

function loadSavedPreferences() {
  try {
    const raw = JSON.parse(readStorageItem(PREFS_KEY, { fallback: "{}" }));
    if (raw && typeof raw === "object") {
      return {
        ...DEFAULT_TABLE_COMPARE_SETTINGS,
        ...raw,
        defaultHandling: {
          ...DEFAULT_COLUMN_HANDLING,
          ...(raw.defaultHandling || {}),
        },
        regional: {
          ...DEFAULT_REGIONAL_SETTINGS,
          ...(raw.regional || {}),
        },
        view: {
          ...DEFAULT_VIEW_SETTINGS,
          ...(raw.view || {}),
        },
      };
    }
  } catch {
    // ignore corrupted preferences
  }
  return {
    ...DEFAULT_TABLE_COMPARE_SETTINGS,
    defaultHandling: { ...DEFAULT_COLUMN_HANDLING },
    regional: { ...DEFAULT_REGIONAL_SETTINGS },
    view: { ...DEFAULT_VIEW_SETTINGS },
  };
}

function loadSavedSessions() {
  try {
    const raw = JSON.parse(readStorageItem(SESSIONS_KEY, { fallback: "[]" }));
    if (Array.isArray(raw)) {
      return raw.filter((s) => s && typeof s === "object" && s.id && s.leftTable && s.rightTable);
    }
  } catch {
    // ignore
  }
  return [];
}

function cloneRawRows(rows) {
  return rows.map((r) => [...r]);
}

export function TableCompareTool({ language }) {
  const isEn = language === "en";
  const t = useCallback((zh, en) => (isEn ? en : zh), [isEn]);
  const pushToast = useToast();

  const workspaceRef = useRef(null);
  const leftFileRef = useRef(null);
  const rightFileRef = useRef(null);
  const rawBytesRef = useRef({ left: null, right: null });
  const workerRef = useRef(null);
  const jobIdRef = useRef(0);

  const [settings, setSettings] = useState(loadSavedPreferences);
  const [leftTable, setLeftTable] = useState(() => createEmptyRawTable("left"));
  const [rightTable, setRightTable] = useState(() => createEmptyRawTable("right"));
  const [columns, setColumns] = useState([]);

  const [compareResult, setCompareResult] = useState({
    rows: [],
    stats: {
      totalRows: 0,
      leftRowCount: 0,
      rightRowCount: 0,
      sameCount: 0,
      minorCount: 0,
      diffCount: 0,
      leftOnlyCount: 0,
      rightOnlyCount: 0,
      resolvedTypes: [],
      columnDiffCounts: [],
      columnMinorCounts: [],
      simplified: false,
    },
  });
  const [comparing, setComparing] = useState(false);
  const [workerFallback, setWorkerFallback] = useState(false);

  const [selectedIndices, setSelectedIndices] = useState(() => new Set());
  const [lastSelectedIdx, setLastSelectedIdx] = useState(-1);
  const [activeCell, setActiveCell] = useState(null);
  const [editingCell, setEditingCell] = useState(null);
  const [searchMatch, setSearchMatch] = useState(null);
  const [scrollTargetIndex, setScrollTargetIndex] = useState(null);
  const [editedRowKeys, setEditedRowKeys] = useState(() => new Set());

  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [dragSide, setDragSide] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [savedSessions, setSavedSessions] = useState(loadSavedSessions);
  const [largeWarning, setLargeWarning] = useState(null); // { side, fileName, byteSize, rowCount, applyFn }

  const hasLeft = leftTable.rawRows.length > 0;
  const hasRight = rightTable.rawRows.length > 0;
  const hasAny = hasLeft || hasRight;

  // Measure workspace top offset so it fills the first screen cleanly
  useLayoutEffect(() => {
    const el = workspaceRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const top = Math.max(0, Math.round(rect.top + window.scrollY));
      el.style.setProperty("--tbc-workspace-top", `${Math.min(top, 220)}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // Persist user preferences when storage is allowed
  useEffect(() => {
    try {
      writeStorageItem(PREFS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage quota errors
    }
  }, [settings]);

  // Auto switch to over-under on narrow viewports initially if user didn't explicitly force
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth <= 760) {
      setSettings((prev) =>
        prev.view.layout === "over-under"
          ? prev
          : { ...prev, view: { ...prev.view, layout: "over-under" } },
      );
    }
  }, []);

  // Initialize background worker
  useEffect(() => {
    try {
      const worker = new Worker(new URL("./table-compare.worker.js", import.meta.url), {
        type: "module",
      });
      worker.onmessage = (event) => {
        const msg = event.data || {};
        if (msg.jobId !== jobIdRef.current) return;
        setComparing(false);
        if (msg.type === "result" && msg.result) {
          setCompareResult(msg.result);
        } else if (msg.type === "error") {
          pushToast(
            t(`比较计算失败：${msg.error}`, `Comparison error: ${msg.error}`),
            "error",
          );
        }
      };
      worker.onerror = () => {
        setWorkerFallback(true);
        setComparing(false);
      };
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      setWorkerFallback(true);
      return undefined;
    }
  }, [pushToast, t]);

  // Run comparison whenever tables, columns, or comparison rules change
  const runComparison = useCallback(
    (lTbl, rTbl, cols, cfg) => {
      if (!lTbl.rawRows.length && !rTbl.rawRows.length) {
        setCompareResult({
          rows: [],
          stats: {
            totalRows: 0,
            leftRowCount: 0,
            rightRowCount: 0,
            sameCount: 0,
            minorCount: 0,
            diffCount: 0,
            leftOnlyCount: 0,
            rightOnlyCount: 0,
            resolvedTypes: [],
            columnDiffCounts: [],
            columnMinorCounts: [],
            simplified: false,
          },
        });
        setComparing(false);
        return;
      }

      const nextJobId = jobIdRef.current + 1;
      jobIdRef.current = nextJobId;

      const worker = workerRef.current;
      if (worker && !workerFallback) {
        setComparing(true);
        worker.postMessage({
          type: "compare",
          jobId: nextJobId,
          leftTable: lTbl,
          rightTable: rTbl,
          columns: cols,
          settings: cfg,
        });
      } else {
        try {
          const res = compareTables({
            leftTable: lTbl,
            rightTable: rTbl,
            columns: cols,
            settings: cfg,
          });
          setCompareResult(res);
        } catch (err) {
          pushToast(
            t(`比较失败：${err?.message || err}`, `Comparison failed: ${err?.message || err}`),
            "error",
          );
        }
        setComparing(false);
      }
    },
    [workerFallback, pushToast, t],
  );

  useEffect(() => {
    runComparison(leftTable, rightTable, columns, settings);
  }, [
    leftTable,
    rightTable,
    columns,
    settings.alignmentMode,
    settings.closenessMatching,
    settings.ignoreUnimportant,
    settings.defaultHandling,
    settings.regional,
    runComparison,
  ]);

  const stopComparison = () => {
    const cancelId = jobIdRef.current + 1;
    jobIdRef.current = cancelId;
    if (workerRef.current) {
      workerRef.current.postMessage({ type: "cancel", jobId: cancelId });
    }
    setComparing(false);
    pushToast(t("已取消当前比对任务", "Comparison cancelled"), "info");
  };

  const visibleRows = useMemo(() => {
    const filter = settings.view.filter || "all";
    const all = compareResult.rows || [];
    if (filter === "all") return all;
    if (filter === "diff") return all.filter((r) => r.effectiveStatus !== "same");
    if (filter === "same") return all.filter((r) => r.effectiveStatus === "same");
    if (filter === "left-only") return all.filter((r) => r.effectiveStatus === "left-only");
    if (filter === "right-only") return all.filter((r) => r.effectiveStatus === "right-only");
    return all;
  }, [compareResult.rows, settings.view.filter]);

  const pushUndoSnapshot = useCallback(
    (lTbl, rTbl, editedSet) => {
      setUndoStack((prev) => [
        ...prev.slice(-39),
        {
          leftRows: cloneRawRows(lTbl.rawRows),
          rightRows: cloneRawRows(rTbl.rawRows),
          leftDirty: lTbl.dirty,
          rightDirty: rTbl.dirty,
          editedRowKeys: new Set(editedSet),
        },
      ]);
      setRedoStack([]);
    },
    [],
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const snap = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [
      ...prev,
      {
        leftRows: cloneRawRows(leftTable.rawRows),
        rightRows: cloneRawRows(rightTable.rawRows),
        leftDirty: leftTable.dirty,
        rightDirty: rightTable.dirty,
        editedRowKeys: new Set(editedRowKeys),
      },
    ]);
    setLeftTable((p) => ({ ...p, rawRows: snap.leftRows, dirty: snap.leftDirty }));
    setRightTable((p) => ({ ...p, rawRows: snap.rightRows, dirty: snap.rightDirty }));
    setEditedRowKeys(snap.editedRowKeys || new Set());
    pushToast(t("已撤销上一步操作", "Undone"), "info");
  }, [undoStack, leftTable, rightTable, editedRowKeys, pushToast, t]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const snap = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setUndoStack((prev) => [
      ...prev,
      {
        leftRows: cloneRawRows(leftTable.rawRows),
        rightRows: cloneRawRows(rightTable.rawRows),
        leftDirty: leftTable.dirty,
        rightDirty: rightTable.dirty,
        editedRowKeys: new Set(editedRowKeys),
      },
    ]);
    setLeftTable((p) => ({ ...p, rawRows: snap.leftRows, dirty: snap.leftDirty }));
    setRightTable((p) => ({ ...p, rawRows: snap.rightRows, dirty: snap.rightDirty }));
    setEditedRowKeys(snap.editedRowKeys || new Set());
    pushToast(t("已重做操作", "Redone"), "info");
  }, [redoStack, leftTable, rightTable, editedRowKeys, pushToast, t]);

  const applyLoadedSide = useCallback(
    (side, nextTable, rawBytes = null) => {
      rawBytesRef.current[side] = rawBytes;
      setUndoStack([]);
      setRedoStack([]);
      setEditedRowKeys(new Set());
      setSelectedIndices(new Set());
      setActiveCell(null);
      setEditingCell(null);

      if (side === "left") {
        setLeftTable(nextTable);
        setColumns(
          buildComparisonColumns(nextTable, rightTable, { matchByHeader: false }),
        );
      } else {
        setRightTable(nextTable);
        setColumns(
          buildComparisonColumns(leftTable, nextTable, { matchByHeader: false }),
        );
      }
    },
    [leftTable, rightTable],
  );

  const handleOpenFile = useCallback(
    async (side, file) => {
      if (!file) return;
      try {
        const { table, rawBytes } = await loadTableFromFile(file, side);
        const commit = () => {
          applyLoadedSide(side, table, rawBytes);
          pushToast(
            t(
              `已载入${side === "left" ? "左侧" : "右侧"}表格：${table.name}（${table.rawRows.length} 行）`,
              `Loaded ${side} table: ${table.name} (${table.rawRows.length} rows)`,
            ),
            "success",
          );
        };

        if (
          rawBytes.byteLength > MAX_TABLE_RECOMMENDED_BYTES ||
          table.rawRows.length > MAX_TABLE_RECOMMENDED_ROWS
        ) {
          setLargeWarning({
            side,
            fileName: table.name,
            byteSize: rawBytes.byteLength,
            rowCount: table.rawRows.length,
            applyFn: commit,
          });
          return;
        }
        commit();
      } catch (err) {
        const msg = err?.message || "";
        if (msg.startsWith("ENCODE_DECODE_FAILED:")) {
          const enc = msg.split(":")[1];
          pushToast(
            t(
              `无法按 ${enc.toUpperCase()} 解码文件，请在文件栏或格式设置中切换正确编码。`,
              `Failed to decode as ${enc.toUpperCase()}. Switch encoding in the file bar.`,
            ),
            "error",
          );
        } else {
          pushToast(
            t(`读取表格文件失败：${msg || "格式不受支持"}`, `Failed to load table: ${msg}`),
            "error",
          );
        }
      }
    },
    [applyLoadedSide, pushToast, t],
  );

  const handleImportPaste = useCallback(
    (side, text, opts) => {
      try {
        const table = loadTableFromText(text, side, opts);
        if (!table.rawRows.length) {
          pushToast(t("未检测到有效表格行", "No valid table rows found"), "warning");
          return;
        }
        const commit = () => {
          applyLoadedSide(side, table, null);
          pushToast(
            t(`已导入 ${table.rawRows.length} 行数据`, `Imported ${table.rawRows.length} rows`),
            "success",
          );
        };
        if (
          table.byteSize > MAX_TABLE_RECOMMENDED_BYTES ||
          table.rawRows.length > MAX_TABLE_RECOMMENDED_ROWS
        ) {
          setLargeWarning({
            side,
            fileName: table.name,
            byteSize: table.byteSize,
            rowCount: table.rawRows.length,
            applyFn: commit,
          });
          return;
        }
        commit();
      } catch (err) {
        pushToast(t(`解析失败：${err?.message}`, `Parse error: ${err?.message}`), "error");
      }
    },
    [applyLoadedSide, pushToast, t],
  );

  const handleSwitchSheet = (side, nextSheet) => {
    const rawBytes = rawBytesRef.current[side];
    if (!rawBytes) return;
    try {
      const parsed = parseSpreadsheetBuffer(rawBytes, nextSheet);
      const base = side === "left" ? leftTable : rightTable;
      const updated = {
        ...base,
        activeSheet: parsed.activeSheet,
        sheetNames: parsed.sheetNames,
        rawRows: parsed.rows,
        detectedHasHeader: detectFirstLineHeader(parsed.rows),
        dirty: false,
      };
      applyLoadedSide(side, updated, rawBytes);
    } catch (err) {
      pushToast(t(`切换工作表失败：${err?.message}`, `Sheet switch failed: ${err?.message}`), "error");
    }
  };

  const handleSwitchEncoding = (side, nextEncoding) => {
    const rawBytes = rawBytesRef.current[side];
    const base = side === "left" ? leftTable : rightTable;
    if (!rawBytes) {
      const updated = { ...base, encoding: nextEncoding };
      if (side === "left") setLeftTable(updated);
      else setRightTable(updated);
      return;
    }
    try {
      const decoded = decodeTableBytes(rawBytes, nextEncoding);
      const parsed =
        base.formatType === "fixed"
          ? { rows: parseFixedWidthTableText(decoded.text, base.fixedWidths).rows, delimiter: "" }
          : parseDelimitedTableText(decoded.text, {
              delimiter: base.delimiter,
              quoteChar: base.quoteChar,
              mergeConsecutiveDelimiters: base.mergeConsecutiveDelimiters,
              trimDelimiterWhitespace: base.trimDelimiterWhitespace,
            });
      const updated = {
        ...base,
        encoding: decoded.encoding,
        bom: decoded.bom,
        rawRows: parsed.rows,
        detectedHasHeader: detectFirstLineHeader(parsed.rows),
        dirty: false,
      };
      applyLoadedSide(side, updated, rawBytes);
      pushToast(
        t(`已按 ${nextEncoding.toUpperCase()} 重新解码`, `Decoded with ${nextEncoding.toUpperCase()}`),
        "success",
      );
    } catch {
      pushToast(
        t(
          `当前文件字节无法按 ${nextEncoding.toUpperCase()} 完整解码，请尝试其他编码。`,
          `File bytes are not valid ${nextEncoding.toUpperCase()}.`,
        ),
        "error",
      );
    }
  };

  const handleLoadSample = () => {
    const { leftTable: l, rightTable: r, columns: cols } = createSampleTables(language);
    rawBytesRef.current = { left: null, right: null };
    setUndoStack([]);
    setRedoStack([]);
    setEditedRowKeys(new Set());
    setSelectedIndices(new Set());
    setActiveCell(null);
    setEditingCell(null);
    setLeftTable(l);
    setRightTable(r);
    setColumns(cols);
    pushToast(t("已加载双语商品库存核对示例", "Loaded sample inventory tables"), "success");
  };

  const handleSwapSides = () => {
    const tmpBytes = rawBytesRef.current.left;
    rawBytesRef.current.left = rawBytesRef.current.right;
    rawBytesRef.current.right = tmpBytes;

    const nextLeft = { ...rightTable, side: "left" };
    const nextRight = { ...leftTable, side: "right" };
    setLeftTable(nextLeft);
    setRightTable(nextRight);
    setColumns((prev) =>
      prev.map((c) => ({
        ...c,
        leftColIndex: c.rightColIndex,
        rightColIndex: c.leftColIndex,
      })),
    );
    setUndoStack([]);
    setRedoStack([]);
    setSelectedIndices(new Set());
    pushToast(t("已交换左右两侧表格", "Swapped left and right tables"), "info");
  };

  const handleClearSession = () => {
    rawBytesRef.current = { left: null, right: null };
    setLeftTable(createEmptyRawTable("left"));
    setRightTable(createEmptyRawTable("right"));
    setColumns([]);
    setUndoStack([]);
    setRedoStack([]);
    setEditedRowKeys(new Set());
    setSelectedIndices(new Set());
    setActiveCell(null);
    setEditingCell(null);
    pushToast(t("已清空当前工作区", "Workspace cleared"), "info");
  };

  // Editing & Copy coordination
  const handleCommitEdit = useCallback(() => {
    if (!editingCell) return;
    const { visibleIdx, colIdx, side, value } = editingCell;
    setEditingCell(null);
    const row = visibleRows[visibleIdx];
    const col = columns[colIdx];
    if (!row || !col) return;

    const physRow = side === "left" ? row.leftPhysicalRow : row.rightPhysicalRow;
    const rawColIdx = side === "left" ? col.leftColIndex : col.rightColIndex;
    if (!physRow || rawColIdx === null || rawColIdx < 0) return;

    const targetTable = side === "left" ? leftTable : rightTable;
    const rowIndex0 = physRow - 1;
    const prevVal = targetTable.rawRows[rowIndex0]?.[rawColIdx] ?? "";
    if (prevVal === value) return;

    pushUndoSnapshot(leftTable, rightTable, editedRowKeys);
    const nextRows = cloneRawRows(targetTable.rawRows);
    while (nextRows[rowIndex0].length <= rawColIdx) nextRows[rowIndex0].push("");
    nextRows[rowIndex0][rawColIdx] = value;

    const rowKey = `${row.leftDataIndex ?? "x"}_${row.rightDataIndex ?? "x"}`;
    setEditedRowKeys((prev) => new Set(prev).add(rowKey));

    if (side === "left") {
      setLeftTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    } else {
      setRightTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    }
  }, [editingCell, visibleRows, columns, leftTable, rightTable, editedRowKeys, pushUndoSnapshot]);

  const copyRowsToSide = useCallback(
    (indicesList, direction) => {
      if (settings.view.disableEditing) {
        pushToast(t("当前已开启只读保护，请先解锁编辑", "Editing is locked"), "warning");
        return;
      }
      const indices = Array.from(indicesList).filter(
        (idx) => idx >= 0 && idx < visibleRows.length,
      );
      if (indices.length === 0) {
        pushToast(t("请先选择要复制的行", "Select rows to copy first"), "info");
        return;
      }

      const toRight = direction === "to-right";
      const srcTable = toRight ? leftTable : rightTable;
      const dstTable = toRight ? rightTable : leftTable;
      const dstColCount = Math.max(getTableColCount(dstTable), columns.length);
      const nextDstRows = cloneRawRows(dstTable.rawRows);
      let applied = 0;

      // Ensure destination header exists if destination is completely empty and source has header
      if (nextDstRows.length === 0 && resolveHasHeader(srcTable) && srcTable.rawRows.length > 0) {
        const hdr = new Array(dstColCount).fill("");
        columns.forEach((col) => {
          const sIdx = toRight ? col.leftColIndex : col.rightColIndex;
          const dIdx = toRight ? col.rightColIndex : col.leftColIndex;
          if (sIdx !== null && dIdx !== null && dIdx >= 0) {
            hdr[dIdx] = srcTable.rawRows[0][sIdx] ?? "";
          }
        });
        nextDstRows.push(hdr);
      }

      pushUndoSnapshot(leftTable, rightTable, editedRowKeys);

      for (const vIdx of indices) {
        const row = visibleRows[vIdx];
        if (!row) continue;
        const srcPhys = toRight ? row.leftPhysicalRow : row.rightPhysicalRow;
        const dstPhys = toRight ? row.rightPhysicalRow : row.leftPhysicalRow;
        if (!srcPhys) continue; // Cannot copy blank placeholder into target

        const srcRowArr = srcTable.rawRows[srcPhys - 1] || [];
        if (dstPhys) {
          const dstIdx0 = dstPhys - 1;
          while (nextDstRows[dstIdx0].length < dstColCount) nextDstRows[dstIdx0].push("");
          columns.forEach((col) => {
            const sIdx = toRight ? col.leftColIndex : col.rightColIndex;
            const dIdx = toRight ? col.rightColIndex : col.leftColIndex;
            if (sIdx !== null && dIdx !== null && dIdx >= 0) {
              nextDstRows[dstIdx0][dIdx] = srcRowArr[sIdx] ?? "";
            }
          });
          applied += 1;
        } else {
          const newRow = new Array(dstColCount).fill("");
          columns.forEach((col) => {
            const sIdx = toRight ? col.leftColIndex : col.rightColIndex;
            const dIdx = toRight ? col.rightColIndex : col.leftColIndex;
            if (sIdx !== null && dIdx !== null && dIdx >= 0) {
              newRow[dIdx] = srcRowArr[sIdx] ?? "";
            }
          });
          nextDstRows.push(newRow);
          applied += 1;
        }
      }

      if (applied === 0) {
        setUndoStack((prev) => prev.slice(0, -1));
        pushToast(
          t("选中行在源侧为空占位行，未执行写入", "Selected rows have no source data"),
          "info",
        );
        return;
      }

      if (toRight) {
        setRightTable((p) => ({ ...p, rawRows: normalizeRawRows(nextDstRows), dirty: true }));
        pushToast(t(`已将 ${applied} 行复制到右侧`, `Copied ${applied} row(s) to right`), "success");
      } else {
        setLeftTable((p) => ({ ...p, rawRows: normalizeRawRows(nextDstRows), dirty: true }));
        pushToast(t(`已将 ${applied} 行复制到左侧`, `Copied ${applied} row(s) to left`), "success");
      }
    },
    [
      settings.view.disableEditing,
      visibleRows,
      leftTable,
      rightTable,
      columns,
      editedRowKeys,
      pushUndoSnapshot,
      pushToast,
      t,
    ],
  );

  const handleInsertBlankRow = (side) => {
    if (settings.view.disableEditing) {
      pushToast(t("当前已开启只读保护", "Editing is locked"), "warning");
      return;
    }
    const targetTable = side === "left" ? leftTable : rightTable;
    const colsCount = Math.max(1, getTableColCount(targetTable));
    pushUndoSnapshot(leftTable, rightTable, editedRowKeys);
    const nextRows = cloneRawRows(targetTable.rawRows);
    nextRows.push(new Array(colsCount).fill(""));
    if (side === "left") {
      setLeftTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    } else {
      setRightTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    }
    pushToast(t(`已在${side === "left" ? "左侧" : "右侧"}末尾插入新行`, "Inserted blank row"), "info");
  };

  const handleDeleteSelectedRows = (side) => {
    if (settings.view.disableEditing) {
      pushToast(t("当前已开启只读保护", "Editing is locked"), "warning");
      return;
    }
    if (selectedIndices.size === 0) {
      pushToast(t("请先选择要删除的行", "Select rows first"), "info");
      return;
    }
    const targetTable = side === "left" ? leftTable : rightTable;
    const physToDelete = new Set();
    for (const vIdx of selectedIndices) {
      const row = visibleRows[vIdx];
      if (!row) continue;
      const p = side === "left" ? row.leftPhysicalRow : row.rightPhysicalRow;
      if (p) physToDelete.add(p - 1);
    }
    if (physToDelete.size === 0) return;

    pushUndoSnapshot(leftTable, rightTable, editedRowKeys);
    const nextRows = targetTable.rawRows.filter((_, idx) => !physToDelete.has(idx));
    setSelectedIndices(new Set());
    if (side === "left") {
      setLeftTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    } else {
      setRightTable((p) => ({ ...p, rawRows: nextRows, dirty: true }));
    }
    pushToast(
      t(`已从${side === "left" ? "左侧" : "右侧"}移除 ${physToDelete.size} 行`, `Deleted ${physToDelete.size} row(s)`),
      "info",
    );
  };

  // Navigation (Next/Prev diff, Next/Prev edit)
  const navigateDiff = useCallback(
    (direction) => {
      if (visibleRows.length === 0) return;
      const cur = activeCell?.visibleIdx ?? (direction > 0 ? -1 : visibleRows.length);
      const count = visibleRows.length;
      for (let step = 1; step <= count; step += 1) {
        const idx = (cur + direction * step + count) % count;
        if (visibleRows[idx].effectiveStatus !== "same") {
          setSelectedIndices(new Set([idx]));
          setActiveCell((prev) => ({
            visibleIdx: idx,
            colIdx: prev?.colIdx ?? 0,
            side: prev?.side ?? "left",
          }));
          setScrollTargetIndex(idx);
          return;
        }
      }
      pushToast(t("当前筛选视图中没有差异行", "No differences in current filter"), "info");
    },
    [visibleRows, activeCell, pushToast, t],
  );

  const navigateEdit = useCallback(
    (direction) => {
      if (visibleRows.length === 0 || editedRowKeys.size === 0) {
        pushToast(t("暂无已编辑行", "No edited rows"), "info");
        return;
      }
      const cur = activeCell?.visibleIdx ?? (direction > 0 ? -1 : visibleRows.length);
      const count = visibleRows.length;
      for (let step = 1; step <= count; step += 1) {
        const idx = (cur + direction * step + count) % count;
        const r = visibleRows[idx];
        const rk = `${r.leftDataIndex ?? "x"}_${r.rightDataIndex ?? "x"}`;
        if (editedRowKeys.has(rk)) {
          setSelectedIndices(new Set([idx]));
          setActiveCell((prev) => ({
            visibleIdx: idx,
            colIdx: prev?.colIdx ?? 0,
            side: prev?.side ?? "left",
          }));
          setScrollTargetIndex(idx);
          return;
        }
      }
    },
    [visibleRows, editedRowKeys, activeCell, pushToast, t],
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (dialog) return;

      const mod = e.metaKey || e.ctrlKey;
      if (e.key === "F7" && !e.shiftKey) {
        e.preventDefault();
        navigateDiff(1);
      } else if ((e.key === "F7" && e.shiftKey) || (e.altKey && e.key === "ArrowUp")) {
        e.preventDefault();
        navigateDiff(-1);
      } else if (e.altKey && e.key === "ArrowDown") {
        e.preventDefault();
        navigateDiff(1);
      } else if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setDialog({ type: "find", tab: "find" });
      } else if (mod && e.key.toLowerCase() === "g") {
        e.preventDefault();
        setDialog({ type: "find", tab: "goto" });
      } else if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((mod && e.shiftKey && e.key.toLowerCase() === "z") || (mod && e.key.toLowerCase() === "y")) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, navigateDiff, handleUndo, handleRedo]);

  // Save/Export single side table
  const handleSaveSide = (side, format = "csv") => {
    const tbl = side === "left" ? leftTable : rightTable;
    if (!tbl.rawRows.length) return;
    const baseName = (tbl.name || `${side}_table`).replace(/\.[^.]+$/, "");
    try {
      if (format === "xlsx") {
        const bytes = serializeTableToXlsxBytes(tbl);
        triggerTableDownload(
          new Blob([bytes], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          }),
          `${baseName}.xlsx`,
        );
      } else {
        const delim = format === "tsv" ? "\t" : tbl.delimiter || ",";
        const bytes = serializeTableToDelimitedBytes(tbl, {
          delimiter: delim,
          encoding: tbl.encoding || "utf-8",
          bom: tbl.bom,
        });
        const ext = format === "tsv" ? "tsv" : "csv";
        triggerTableDownload(
          new Blob([bytes], { type: "text/csv;charset=utf-8" }),
          `${baseName}.${ext}`,
        );
      }
      if (side === "left") setLeftTable((p) => ({ ...p, dirty: false }));
      else setRightTable((p) => ({ ...p, dirty: false }));
      pushToast(t(`已导出 ${baseName}.${format}`, `Exported ${baseName}.${format}`), "success");
    } catch (err) {
      const msg = err?.message || "";
      if (msg.startsWith("ENCODE_UNREPRESENTABLE:")) {
        const enc = msg.split(":")[1];
        pushToast(
          t(
            `内容包含 ${enc.toUpperCase()} 无法表示的字符，请先切换为 UTF-8 后再保存，避免乱码丢失。`,
            `Content contains characters not representable in ${enc.toUpperCase()}. Switch to UTF-8 first.`,
          ),
          "error",
        );
      } else {
        pushToast(t(`保存失败：${msg}`, `Save failed: ${msg}`), "error");
      }
    }
  };

  // Find & Go To handlers
  const handleFindStep = (query, { direction = 1, matchCase = false, useRegex = false }) => {
    if (!visibleRows.length || !query) return t("无可搜索内容", "Nothing to search");
    let matcher;
    try {
      if (useRegex) {
        const rx = new RegExp(query, matchCase ? "" : "i");
        matcher = (val) => rx.test(String(val ?? ""));
      } else {
        const needle = matchCase ? query : query.toLowerCase();
        matcher = (val) => {
          const hay = matchCase ? String(val ?? "") : String(val ?? "").toLowerCase();
          return hay.includes(needle);
        };
      }
    } catch {
      return t("正则表达式语法无效", "Invalid regular expression");
    }

    const total = visibleRows.length;
    const startRow = activeCell?.visibleIdx ?? (direction > 0 ? 0 : total - 1);
    for (let step = 0; step < total; step += 1) {
      const rIdx = (startRow + direction * (step + 1) + total) % total;
      const row = visibleRows[rIdx];
      for (let cIdx = 0; cIdx < columns.length; cIdx += 1) {
        if (columns[cIdx].visible === false) continue;
        const cell = row.cells[cIdx];
        if (row.leftDataIndex !== null && matcher(cell?.leftValue)) {
          setSelectedIndices(new Set([rIdx]));
          setActiveCell({ visibleIdx: rIdx, colIdx: cIdx, side: "left" });
          setSearchMatch({ visibleIdx: rIdx, colIdx: cIdx, side: "left" });
          setScrollTargetIndex(rIdx);
          return t(`已定位到第 ${rIdx + 1} 行（左侧）`, `Found at row ${rIdx + 1} (left)`);
        }
        if (row.rightDataIndex !== null && matcher(cell?.rightValue)) {
          setSelectedIndices(new Set([rIdx]));
          setActiveCell({ visibleIdx: rIdx, colIdx: cIdx, side: "right" });
          setSearchMatch({ visibleIdx: rIdx, colIdx: cIdx, side: "right" });
          setScrollTargetIndex(rIdx);
          return t(`已定位到第 ${rIdx + 1} 行（右侧）`, `Found at row ${rIdx + 1} (right)`);
        }
      }
    }
    return t("未找到匹配内容", "No match found");
  };

  const handleGoTo = ({ rowMode, rowNumber, colNumber }) => {
    if (!visibleRows.length) return;
    let targetIdx = -1;
    if (rowMode === "aligned") {
      targetIdx = Math.min(visibleRows.length - 1, Math.max(0, rowNumber - 1));
    } else if (rowMode === "left") {
      targetIdx = visibleRows.findIndex((r) => r.leftPhysicalRow === rowNumber);
    } else {
      targetIdx = visibleRows.findIndex((r) => r.rightPhysicalRow === rowNumber);
    }
    if (targetIdx < 0) {
      pushToast(t(`当前视图中未找到行 #${rowNumber}`, `Row #${rowNumber} not found in view`), "warning");
      return;
    }
    const cIdx = Math.min(Math.max(0, columns.length - 1), Math.max(0, colNumber - 1));
    setSelectedIndices(new Set([targetIdx]));
    setActiveCell({
      visibleIdx: targetIdx,
      colIdx: cIdx,
      side: rowMode === "right" ? "right" : "left",
    });
    setScrollTargetIndex(targetIdx);
  };

  // Column Resize & Auto-fit
  const handleResizeColumn = (colIdx, nextWidth) => {
    setColumns((prev) =>
      prev.map((c, i) => (i === colIdx ? { ...c, width: nextWidth } : c)),
    );
  };

  const handleAutoFitColumn = (colIdx) => {
    const col = columns[colIdx];
    if (!col) return;
    const leftHeaders = getTableHeaders(leftTable);
    const rightHeaders = getTableHeaders(rightTable);
    let maxChars = getColumnDisplayName(col, leftHeaders, rightHeaders).length + 4;
    const sampleRows = visibleRows.slice(0, 200);
    for (const r of sampleRows) {
      const c = r.cells[colIdx];
      if (c?.leftValue) maxChars = Math.max(maxChars, String(c.leftValue).length);
      if (c?.rightValue) maxChars = Math.max(maxChars, String(c.rightValue).length);
    }
    const width = Math.max(76, Math.min(420, Math.round(maxChars * 7.8 + 26)));
    handleResizeColumn(colIdx, width);
  };

  const handleAutoFitAllColumns = () => {
    const leftHeaders = getTableHeaders(leftTable);
    const rightHeaders = getTableHeaders(rightTable);
    const sampleRows = visibleRows.slice(0, 200);
    setColumns((prev) =>
      prev.map((col, idx) => {
        let maxChars = getColumnDisplayName(col, leftHeaders, rightHeaders).length + 4;
        for (const r of sampleRows) {
          const c = r.cells[idx];
          if (c?.leftValue) maxChars = Math.max(maxChars, String(c.leftValue).length);
          if (c?.rightValue) maxChars = Math.max(maxChars, String(c.rightValue).length);
        }
        return {
          ...col,
          width: Math.max(76, Math.min(400, Math.round(maxChars * 7.8 + 26))),
        };
      }),
    );
  };

  // Apply Session Settings Dialog output
  const handleApplySessionSettings = ({ columns: nextCols, settings: nextSettings, formats }) => {
    setSettings(nextSettings);

    // Re-parse if delimiter/encoding/fixed widths changed for raw text inputs
    const rebuildSideTable = (side, currentTbl, cfg) => {
      if (!currentTbl.rawRows.length) return currentTbl;
      let nextTbl = {
        ...currentTbl,
        hasHeaderMode: cfg.hasHeaderMode,
      };
      if (currentTbl.formatType === "spreadsheet") return nextTbl;

      const formatChanged =
        cfg.formatType !== currentTbl.formatType ||
        cfg.delimiter !== currentTbl.delimiter ||
        cfg.quoteChar !== currentTbl.quoteChar ||
        cfg.mergeConsecutiveDelimiters !== currentTbl.mergeConsecutiveDelimiters ||
        cfg.trimDelimiterWhitespace !== currentTbl.trimDelimiterWhitespace ||
        cfg.fixedWidths !== currentTbl.fixedWidths ||
        cfg.encoding !== currentTbl.encoding;

      if (formatChanged && rawBytesRef.current[side]) {
        try {
          const decoded = decodeTableBytes(rawBytesRef.current[side], cfg.encoding);
          if (cfg.formatType === "fixed") {
            const fixed = parseFixedWidthTableText(decoded.text, cfg.fixedWidths);
            nextTbl = {
              ...nextTbl,
              formatType: "fixed",
              encoding: decoded.encoding,
              bom: decoded.bom,
              fixedWidths: fixed.widths.join(";"),
              rawRows: fixed.rows,
              detectedHasHeader: detectFirstLineHeader(fixed.rows),
            };
          } else {
            const delim = parseDelimitedTableText(decoded.text, {
              delimiter: cfg.delimiter,
              quoteChar: cfg.quoteChar,
              mergeConsecutiveDelimiters: cfg.mergeConsecutiveDelimiters,
              trimDelimiterWhitespace: cfg.trimDelimiterWhitespace,
            });
            nextTbl = {
              ...nextTbl,
              formatType: "delimited",
              encoding: decoded.encoding,
              bom: decoded.bom,
              delimiter: delim.delimiter,
              quoteChar: cfg.quoteChar,
              mergeConsecutiveDelimiters: cfg.mergeConsecutiveDelimiters,
              trimDelimiterWhitespace: cfg.trimDelimiterWhitespace,
              rawRows: delim.rows,
              detectedHasHeader: detectFirstLineHeader(delim.rows),
            };
          }
        } catch {
          pushToast(
            t(
              `按 ${cfg.encoding.toUpperCase()} 重新解析${side === "left" ? "左" : "右"}侧失败`,
              `Failed to re-parse ${side} table with ${cfg.encoding}`,
            ),
            "error",
          );
        }
      }
      return nextTbl;
    };

    const nextLeft = rebuildSideTable("left", leftTable, formats.left);
    const nextRight = rebuildSideTable("right", rightTable, formats.right);
    setLeftTable(nextLeft);
    setRightTable(nextRight);
    setColumns(nextCols);
    pushToast(t("已应用列映射与比较规则", "Settings applied"), "success");
  };

  // Explicit Browser Session Save / Restore / Import / Export
  const handleSaveSessionRecord = (title) => {
    const id = `tbc_${Date.now()}`;
    const record = {
      id,
      title: String(title || `${leftTable.name || "Left"} ↔ ${rightTable.name || "Right"}`),
      savedAt: new Date().toISOString(),
      leftName: leftTable.name || "Left",
      rightName: rightTable.name || "Right",
      leftTable,
      rightTable,
      columns,
      settings,
    };
    const nextList = [record, ...savedSessions].slice(0, 15);
    try {
      writeStorageItem(SESSIONS_KEY, JSON.stringify(nextList));
      setSavedSessions(nextList);
      pushToast(t("已保存比较记录到浏览器", "Comparison record saved"), "success");
    } catch {
      pushToast(
        t("浏览器存储空间不足，请改用「导出记录 (.uttbl.json)」保存大表格。", "Storage full; export .uttbl.json file instead."),
        "error",
      );
    }
  };

  const handleRestoreSessionRecord = (id) => {
    const found = savedSessions.find((s) => s.id === id);
    if (!found) return;
    rawBytesRef.current = { left: null, right: null };
    setLeftTable(found.leftTable);
    setRightTable(found.rightTable);
    setColumns(found.columns);
    if (found.settings) setSettings(found.settings);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedIndices(new Set());
    pushToast(t(`已恢复记录：${found.title}`, `Restored: ${found.title}`), "success");
  };

  const handleDeleteSessionRecord = (id) => {
    const nextList = savedSessions.filter((s) => s.id !== id);
    setSavedSessions(nextList);
    try {
      writeStorageItem(SESSIONS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore
    }
    pushToast(t("已删除记录", "Record deleted"), "info");
  };

  const handleExportCurrentSession = () => {
    const json = serializeTableSession({
      leftTable,
      rightTable,
      columns,
      settings,
    });
    triggerTableDownload(
      new Blob([json], { type: "application/json;charset=utf-8" }),
      `table-compare-${Date.now()}.uttbl.json`,
    );
    pushToast(t("已导出比较记录文件", "Exported session file"), "success");
  };

  const handleImportSessionFile = async (file) => {
    try {
      const text = await file.text();
      const parsed = parseTableSession(text);
      rawBytesRef.current = { left: null, right: null };
      setLeftTable(parsed.leftTable);
      setRightTable(parsed.rightTable);
      setColumns(parsed.columns);
      if (parsed.settings) setSettings(parsed.settings);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedIndices(new Set());
      setDialog(null);
      pushToast(t(`已导入记录：${parsed.title}`, `Imported: ${parsed.title}`), "success");
    } catch {
      pushToast(
        t("记录文件格式无效或已损坏", "Invalid or corrupted session file"),
        "error",
      );
    }
  };

  const handleRowSelect = (vIdx, event) => {
    if (event?.shiftKey && lastSelectedIdx >= 0) {
      const start = Math.min(lastSelectedIdx, vIdx);
      const end = Math.max(lastSelectedIdx, vIdx);
      const next = new Set(selectedIndices);
      for (let i = start; i <= end; i += 1) next.add(i);
      setSelectedIndices(next);
    } else if (event?.metaKey || event?.ctrlKey) {
      const next = new Set(selectedIndices);
      if (next.has(vIdx)) next.delete(vIdx);
      else next.add(vIdx);
      setSelectedIndices(next);
      setLastSelectedIdx(vIdx);
    } else {
      setSelectedIndices(new Set([vIdx]));
      setLastSelectedIdx(vIdx);
    }
  };

  const stats = compareResult.stats;
  const view = settings.view;

  const renderSideFileBar = (side) => {
    const isLeft = side === "left";
    const tbl = isLeft ? leftTable : rightTable;
    const inputRef = isLeft ? leftFileRef : rightFileRef;
    const dataCount = getTableDataSlice(tbl).rows.length;

    return (
      <div
        className={`tbc-filebar ${dragSide === side ? "is-drag-over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragSide(side);
        }}
        onDragLeave={() => setDragSide(null)}
        onDrop={(e) => {
          e.preventDefault();
          setDragSide(null);
          const file = e.dataTransfer?.files?.[0];
          if (file) handleOpenFile(side, file);
        }}
      >
        <input
          ref={inputRef}
          type="file"
          hidden
          accept=".csv,.tsv,.tab,.txt,.xlsx,.xls,.xlsm,.ods,.html,.htm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleOpenFile(side, file);
            e.target.value = "";
          }}
        />
        <div className="tbc-filebar__info">
          <span className={`tbc-side-badge tbc-side-badge--${side}`}>
            {isLeft ? t("左", "L") : t("右", "R")}
          </span>
          <span className="tbc-filebar__name" title={tbl.name || ""}>
            {tbl.name || t("未载入表格", "No table loaded")}
            {tbl.dirty ? <em className="tbc-dirty-dot" title={t("有未导出修改", "Unsaved edits")}>*</em> : null}
          </span>
          {tbl.rawRows.length > 0 ? (
            <span className="tbc-filebar__dims">
              {dataCount}×{getTableColCount(tbl)}
            </span>
          ) : null}
        </div>

        <div className="tbc-filebar__actions">
          {tbl.sheetNames.length > 1 ? (
            <select
              className="tbc-mini-select"
              value={tbl.activeSheet}
              title={t("切换工作表", "Switch sheet")}
              onChange={(e) => handleSwitchSheet(side, e.target.value)}
            >
              {tbl.sheetNames.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : null}

          {tbl.rawRows.length > 0 && tbl.formatType !== "spreadsheet" ? (
            <select
              className="tbc-mini-select"
              value={tbl.encoding || "utf-8"}
              title={t("文件编码", "Encoding")}
              onChange={(e) => handleSwitchEncoding(side, e.target.value)}
            >
              {TABLE_ENCODINGS.map((enc) => (
                <option key={enc.value} value={enc.value}>
                  {enc.label}
                </option>
              ))}
            </select>
          ) : null}

          <button
            type="button"
            className="tbc-btn tbc-btn--xs"
            onClick={() => inputRef.current?.click()}
            title={t("打开表格文件", "Open file")}
          >
            <FolderOpen size={13} /> {t("打开", "Open")}
          </button>

          <button
            type="button"
            className="tbc-btn tbc-btn--xs"
            onClick={() => setDialog({ type: "paste", side })}
            title={t("粘贴表格文本", "Paste table text")}
          >
            <ClipboardPaste size={13} /> {t("粘贴", "Paste")}
          </button>

          {tbl.rawRows.length > 0 ? (
            <div className="tbc-save-group">
              <button
                type="button"
                className="tbc-btn tbc-btn--xs"
                onClick={() => handleSaveSide(side, "csv")}
                title={t("下载 CSV", "Download CSV")}
              >
                <Download size={12} /> CSV
              </button>
              <button
                type="button"
                className="tbc-btn tbc-btn--xs"
                onClick={() => handleSaveSide(side, "xlsx")}
                title={t("下载 XLSX", "Download XLSX")}
              >
                XLSX
              </button>
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  return (
    <div ref={workspaceRef} className="tbc-workspace">
      {/* Primary Toolbar */}
      <header className="tbc-toolbar">
        <div className="tbc-toolbar__group">
          <div className="tbc-filter-pills" role="group" aria-label={t("行筛选", "Row filter")}>
            {[
              ["all", t("全部", "All"), stats.totalRows],
              [
                "diff",
                t("差异", "Diff"),
                stats.diffCount + stats.minorCount + stats.leftOnlyCount + stats.rightOnlyCount,
              ],
              ["same", t("相同", "Same"), stats.sameCount],
              ["left-only", t("仅左", "Left"), stats.leftOnlyCount],
              ["right-only", t("仅右", "Right"), stats.rightOnlyCount],
            ].map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                className={`tbc-pill-btn ${view.filter === id ? "is-active" : ""}`}
                onClick={() =>
                  setSettings((p) => ({ ...p, view: { ...p.view, filter: id } }))
                }
              >
                <span>{label}</span>
                <b>{count}</b>
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`tbc-btn ${settings.ignoreUnimportant ? "is-toggled" : ""}`}
            onClick={() =>
              setSettings((p) => ({ ...p, ignoreUnimportant: !p.ignoreUnimportant }))
            }
            title={t("将容差内、大小写/空白等价及次要列视为相同", "Treat minor diffs as same")}
          >
            <EyeOff size={14} /> {t("忽略次要", "Ignore Minor")}
          </button>

          <button
            type="button"
            className={`tbc-btn ${settings.alignmentMode === "sorted" ? "is-toggled" : ""}`}
            onClick={() =>
              setSettings((p) => ({
                ...p,
                alignmentMode: p.alignmentMode === "sorted" ? "standard" : "sorted",
              }))
            }
            title={t("切换按主键排序对齐或保持原始行序", "Toggle sorted key alignment vs original order")}
          >
            <KeyRound size={14} />
            {settings.alignmentMode === "sorted"
              ? t("主键排序对齐", "Key Sorted")
              : t(`原序 (${settings.alignmentMode})`, `Unsorted (${settings.alignmentMode})`)}
          </button>

          <button
            type="button"
            className="tbc-btn"
            onClick={() => setDialog({ type: "settings", tab: "columns" })}
          >
            <SlidersHorizontal size={14} /> {t("列与规则", "Rules")}
          </button>
        </div>

        <div className="tbc-toolbar__group">
          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => navigateDiff(-1)}
            title={t("上一差异行 (Shift+F7)", "Previous difference (Shift+F7)")}
          >
            <ArrowUp size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => navigateDiff(1)}
            title={t("下一差异行 (F7)", "Next difference (F7)")}
          >
            <ArrowDown size={14} /> {t("差异", "Diff")}
          </button>

          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny || editedRowKeys.size === 0}
            onClick={() => navigateEdit(1)}
            title={t("跳转下一个已编辑行", "Next edited row")}
          >
            {t("已编辑", "Edits")}
          </button>

          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => setDialog({ type: "find", tab: "find" })}
            title={t("查找 / 转到行列 (Ctrl/Cmd+F)", "Find / Go To (Ctrl/Cmd+F)")}
          >
            <Search size={14} /> {t("查找", "Find")}
          </button>

          <span className="tbc-toolbar-sep" />

          <button
            type="button"
            className="tbc-btn"
            disabled={selectedIndices.size === 0 || view.disableEditing}
            onClick={() => copyRowsToSide(selectedIndices, "to-right")}
            title={t("将选中行复制到右侧", "Copy selected rows to right")}
          >
            <ArrowRight size={14} /> {t("到右侧", "To Right")}
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={selectedIndices.size === 0 || view.disableEditing}
            onClick={() => copyRowsToSide(selectedIndices, "to-left")}
            title={t("将选中行复制到左侧", "Copy selected rows to left")}
          >
            <ArrowLeft size={14} /> {t("到左侧", "To Left")}
          </button>

          <button
            type="button"
            className="tbc-btn"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title={t("撤销 (Ctrl/Cmd+Z)", "Undo")}
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title={t("重做 (Ctrl/Cmd+Shift+Z)", "Redo")}
          >
            <Redo2 size={14} />
          </button>

          <button
            type="button"
            className={`tbc-btn ${view.disableEditing ? "is-toggled" : ""}`}
            onClick={() =>
              setSettings((p) => ({
                ...p,
                view: { ...p.view, disableEditing: !p.view.disableEditing },
              }))
            }
            title={t("锁定/解锁编辑保护", "Lock/Unlock editing")}
          >
            {view.disableEditing ? <Lock size={14} /> : <LockOpen size={14} />}
          </button>

          <span className="tbc-toolbar-sep" />

          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={handleAutoFitAllColumns}
            title={t("自适应列宽", "Auto-fit column widths")}
          >
            <Columns3 size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            onClick={() =>
              setSettings((p) => ({
                ...p,
                view: {
                  ...p.view,
                  layout: p.view.layout === "side-by-side" ? "over-under" : "side-by-side",
                },
              }))
            }
            title={t("切换左右并排 / 上下排列", "Toggle Side-by-Side / Over-Under")}
          >
            <Rows3 size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={handleSwapSides}
            title={t("交换左右表格", "Swap sides")}
          >
            <ArrowLeftRight size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => runComparison(leftTable, rightTable, columns, settings)}
            title={t("重新比对", "Recompare")}
          >
            <RefreshCw size={14} />
          </button>

          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => setDialog({ type: "stats" })}
            title={t("统计信息", "Statistics")}
          >
            <BarChart3 size={14} />
          </button>
          <button
            type="button"
            className="tbc-btn"
            disabled={!hasAny}
            onClick={() => setDialog({ type: "report" })}
            title={t("导出比较报告", "Export report")}
          >
            <Download size={14} /> {t("报告", "Report")}
          </button>
          <button
            type="button"
            className="tbc-btn"
            onClick={() => setDialog({ type: "sessions" })}
            title={t("比较记录管理", "Comparison records")}
          >
            <Bookmark size={14} /> {t("记录", "Records")}
          </button>
          <button
            type="button"
            className="tbc-btn"
            onClick={handleLoadSample}
            title={t("加载内置示例表格", "Load sample tables")}
          >
            <Sparkles size={14} /> {t("示例", "Sample")}
          </button>
          <button
            type="button"
            className="tbc-btn"
            onClick={() => setDialog({ type: "help" })}
            title={t("使用帮助", "Help")}
          >
            <HelpCircle size={14} />
          </button>
        </div>
      </header>

      {/* Secondary Display / Row Operations Strip */}
      {hasAny ? (
        <div className="tbc-subbar">
          <div className="tbc-subbar__group">
            <label className="tbc-mini-check">
              <input
                type="checkbox"
                checked={view.showRowNumbers}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, showRowNumbers: e.target.checked },
                  }))
                }
              />
              <span>{t("行号", "Row #")}</span>
            </label>
            <label className="tbc-mini-check">
              <input
                type="checkbox"
                checked={view.showWhitespace}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, showWhitespace: e.target.checked },
                  }))
                }
              />
              <span>{t("可见空白", "Whitespace")}</span>
            </label>
            <label className="tbc-mini-check">
              <input
                type="checkbox"
                checked={view.showThumbnail}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, showThumbnail: e.target.checked },
                  }))
                }
              />
              <span>{t("缩略图", "Thumbnail")}</span>
            </label>
            <label className="tbc-mini-check">
              <input
                type="checkbox"
                checked={view.showDetails}
                onChange={(e) =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, showDetails: e.target.checked },
                  }))
                }
              />
              <span>{t("底部明细", "Details")}</span>
            </label>
            <span className="tbc-font-ctrl">
              <button
                type="button"
                onClick={() =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, fontSize: Math.max(11, (p.view.fontSize || 12) - 1) },
                  }))
                }
                title={t("缩小字号", "Decrease font")}
              >
                <Minus size={11} />
              </button>
              <span>{view.fontSize || 12}px</span>
              <button
                type="button"
                onClick={() =>
                  setSettings((p) => ({
                    ...p,
                    view: { ...p.view, fontSize: Math.min(18, (p.view.fontSize || 12) + 1) },
                  }))
                }
                title={t("放大字号", "Increase font")}
              >
                <Plus size={11} />
              </button>
            </span>
          </div>

          <div className="tbc-subbar__group">
            {!view.disableEditing ? (
              <>
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs"
                  onClick={() => handleInsertBlankRow("left")}
                >
                  <Plus size={11} /> {t("左增行", "+ Left Row")}
                </button>
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs"
                  onClick={() => handleInsertBlankRow("right")}
                >
                  <Plus size={11} /> {t("右增行", "+ Right Row")}
                </button>
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs"
                  disabled={selectedIndices.size === 0}
                  onClick={() => handleDeleteSelectedRows("left")}
                >
                  <Trash2 size={11} /> {t("删左选中", "Del Left")}
                </button>
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs"
                  disabled={selectedIndices.size === 0}
                  onClick={() => handleDeleteSelectedRows("right")}
                >
                  <Trash2 size={11} /> {t("删右选中", "Del Right")}
                </button>
              </>
            ) : null}
            <button
              type="button"
              className="tbc-btn tbc-btn--xs"
              onClick={handleClearSession}
            >
              {t("清空", "Clear")}
            </button>
          </div>
        </div>
      ) : null}

      {/* File Bars */}
      <div className={`tbc-filebars ${view.layout === "over-under" ? "is-stacked" : ""}`}>
        {renderSideFileBar("left")}
        {renderSideFileBar("right")}
      </div>

      {/* Main Content Area: Empty Launcher or Interactive Comparison Grid */}
      {!hasAny ? (
        <div className="tbc-empty-launcher">
          <div className="tbc-drop-grid">
            {["left", "right"].map((side) => (
              <div
                key={side}
                className={`tbc-drop-card ${dragSide === side ? "is-drag-over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragSide(side);
                }}
                onDragLeave={() => setDragSide(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragSide(null);
                  const file = e.dataTransfer?.files?.[0];
                  if (file) handleOpenFile(side, file);
                }}
              >
                <FileSpreadsheet size={32} className="tbc-drop-card__icon" />
                <h3>
                  {side === "left"
                    ? t("左侧基准表格", "Left Base Table")
                    : t("右侧对照表格", "Right Compare Table")}
                </h3>
                <p>
                  {t(
                    "拖放 CSV、TSV、TXT、Excel (.xlsx/.xls/.ods) 或 HTML 表格文件到此处",
                    "Drop CSV, TSV, TXT, Excel (.xlsx/.xls/.ods), or HTML table files here",
                  )}
                </p>
                <div className="tbc-drop-card__btns">
                  <button
                    type="button"
                    className="tbc-btn tbc-btn--primary"
                    onClick={() =>
                      (side === "left" ? leftFileRef : rightFileRef).current?.click()
                    }
                  >
                    <Upload size={14} /> {t("选择文件", "Choose File")}
                  </button>
                  <button
                    type="button"
                    className="tbc-btn"
                    onClick={() => setDialog({ type: "paste", side })}
                  >
                    <ClipboardPaste size={14} /> {t("粘贴文本", "Paste Data")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="tbc-empty-footer">
            <button type="button" className="tbc-btn tbc-btn--primary" onClick={handleLoadSample}>
              <Sparkles size={14} />{" "}
              {t("加载商品库存核对示例（体验主键排序与容差比较）", "Load Sample Inventory Tables")}
            </button>
            <button
              type="button"
              className="tbc-btn"
              onClick={() => setDialog({ type: "sessions" })}
            >
              <TableProperties size={14} /> {t("管理或导入比较记录", "Records & Import")}
            </button>
          </div>
        </div>
      ) : (
        <TableCompareGrid
          leftTable={leftTable}
          rightTable={rightTable}
          columns={columns}
          visibleRows={visibleRows}
          resolvedTypes={stats.resolvedTypes || []}
          columnDiffCounts={stats.columnDiffCounts || []}
          columnMinorCounts={stats.columnMinorCounts || []}
          settings={settings}
          selectedIndices={selectedIndices}
          activeCell={activeCell}
          editingCell={editingCell}
          searchMatch={searchMatch}
          editedRowKeys={editedRowKeys}
          onSelectRow={handleRowSelect}
          onActivateCell={(visibleIdx, colIdx, side) =>
            setActiveCell({ visibleIdx, colIdx, side })
          }
          onStartEdit={(visibleIdx, colIdx, side, value) =>
            setEditingCell({ visibleIdx, colIdx, side, value })
          }
          onChangeEdit={(value) =>
            setEditingCell((prev) => (prev ? { ...prev, value } : null))
          }
          onCommitEdit={handleCommitEdit}
          onCancelEdit={() => setEditingCell(null)}
          onCopyRowSide={(vIdx, dir) => copyRowsToSide([vIdx], dir)}
          onResizeColumn={handleResizeColumn}
          onAutoFitColumn={handleAutoFitColumn}
          onEditColumnRule={(colIdx) => setDialog({ type: "column-rule", colIdx })}
          scrollTargetIndex={scrollTargetIndex}
          onScrollHandled={() => setScrollTargetIndex(null)}
          language={language}
        />
      )}

      {/* Bottom Status Bar */}
      <footer className="tbc-statusbar">
        <div className="tbc-statusbar__left">
          {comparing ? (
            <div className="tbc-progress-inline">
              <Loader2 size={13} className="tbc-spin" />
              <span>{t("正在后台对齐表格…", "Aligning tables...")}</span>
              <button type="button" className="tbc-stop-btn" onClick={stopComparison}>
                <Square size={10} /> {t("停止", "Stop")}
              </button>
            </div>
          ) : hasAny ? (
            <div className="tbc-status-pills">
              <span className="tbc-st-item tbc-st-item--diff">
                <i /> {t(`差异 ${stats.diffCount}`, `Diff ${stats.diffCount}`)}
              </span>
              <span className="tbc-st-item tbc-st-item--minor">
                <i /> {t(`次要 ${stats.minorCount}`, `Minor ${stats.minorCount}`)}
              </span>
              <span className="tbc-st-item tbc-st-item--left">
                <i /> {t(`仅左 ${stats.leftOnlyCount}`, `Left ${stats.leftOnlyCount}`)}
              </span>
              <span className="tbc-st-item tbc-st-item--right">
                <i /> {t(`仅右 ${stats.rightOnlyCount}`, `Right ${stats.rightOnlyCount}`)}
              </span>
              <span className="tbc-st-item tbc-st-item--same">
                <i /> {t(`相同 ${stats.sameCount}`, `Same ${stats.sameCount}`)}
              </span>
              {stats.simplified ? (
                <span className="tbc-muted-note">
                  {t("（超大型差异已自动使用分段对齐）", "(Simplified alignment used for large diff)")}
                </span>
              ) : null}
              {workerFallback ? (
                <span className="tbc-muted-note">
                  {t("（主线程兼容模式）", "(Main-thread fallback)")}
                </span>
              ) : null}
            </div>
          ) : (
            <span className="tbc-muted-note">
              {t(
                "所有表格解析、主键对齐、容差计算与报告导出均在浏览器本地执行，不上传服务器。",
                "All parsing, alignment, comparison, and reporting run locally in your browser.",
              )}
            </span>
          )}
        </div>

        <div className="tbc-statusbar__right">
          {hasAny ? (
            <>
              <span>{t(`显示 ${visibleRows.length} 行`, `${visibleRows.length} visible`)}</span>
              {selectedIndices.size > 0 ? (
                <span>{t(`已选 ${selectedIndices.size} 行`, `${selectedIndices.size} selected`)}</span>
              ) : null}
            </>
          ) : null}
        </div>
      </footer>

      {/* Dialogs */}
      {dialog?.type === "settings" ? (
        <SessionSettingsDialog
          leftTable={leftTable}
          rightTable={rightTable}
          columns={columns}
          settings={settings}
          initialTab={dialog.tab || "columns"}
          onApplyAll={handleApplySessionSettings}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "column-rule" && columns[dialog.colIdx] ? (
        <ColumnRuleQuickDialog
          column={columns[dialog.colIdx]}
          columnIndex={dialog.colIdx}
          leftHeaders={getTableHeaders(leftTable)}
          rightHeaders={getTableHeaders(rightTable)}
          defaultHandling={settings.defaultHandling}
          onSaveColumn={(idx, updatedCol) =>
            setColumns((prev) => prev.map((c, i) => (i === idx ? updatedCol : c)))
          }
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "paste" ? (
        <PasteDataDialog
          side={dialog.side}
          onImport={handleImportPaste}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "find" ? (
        <FindGoToDialog
          initialTab={dialog.tab || "find"}
          totalVisibleRows={visibleRows.length}
          columnsCount={columns.length}
          onFindStep={handleFindStep}
          onGoTo={handleGoTo}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "stats" ? (
        <StatsDialog
          stats={stats}
          columns={columns}
          leftTable={leftTable}
          rightTable={rightTable}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "report" ? (
        <ReportDialog
          leftTable={leftTable}
          rightTable={rightTable}
          columns={columns}
          rows={compareResult.rows || []}
          stats={stats}
          onCopy={async (content) => {
            try {
              await navigator.clipboard.writeText(content);
              pushToast(t("已复制报告到剪贴板", "Report copied"), "success");
            } catch {
              pushToast(t("无法访问剪贴板", "Clipboard unavailable"), "error");
            }
          }}
          onDownload={(content, filename, mime) => {
            triggerTableDownload(new Blob([content], { type: mime }), filename);
            pushToast(t("已下载报告文件", "Report downloaded"), "success");
          }}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "sessions" ? (
        <SessionsDialog
          sessions={savedSessions}
          defaultTitle={`${leftTable.name || "Left"} ↔ ${rightTable.name || "Right"}`}
          canSaveCurrent={hasAny}
          onSaveSession={handleSaveSessionRecord}
          onRestoreSession={handleRestoreSessionRecord}
          onDeleteSession={handleDeleteSessionRecord}
          onExportCurrentSession={handleExportCurrentSession}
          onImportSessionFile={handleImportSessionFile}
          onClose={() => setDialog(null)}
          language={language}
        />
      ) : null}

      {dialog?.type === "help" ? (
        <HelpDialog onClose={() => setDialog(null)} language={language} />
      ) : null}

      {largeWarning ? (
        <TableDialog
          title={t("大型表格性能提示", "Large Table Notice")}
          onClose={() => setLargeWarning(null)}
          size="sm"
        >
          <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
            {t(
              `文件「${largeWarning.fileName}」包含 ${largeWarning.rowCount.toLocaleString()} 行（约 ${(largeWarning.byteSize / (1024 * 1024)).toFixed(1)} MiB），超过建议的快速响应阈值（50,000 行 / 15 MiB）。仍在本地浏览器中可继续解析，但可能耗时数秒。`,
              `File "${largeWarning.fileName}" has ${largeWarning.rowCount.toLocaleString()} rows (${(largeWarning.byteSize / (1024 * 1024)).toFixed(1)} MiB), exceeding the recommended 50,000 rows / 15 MiB threshold. Continuing locally may take a few seconds.`,
            )}
          </p>
          <footer className="tbc-dialog__footer">
            <button type="button" className="tbc-btn" onClick={() => setLargeWarning(null)}>
              {t("取消载入", "Cancel")}
            </button>
            <button
              type="button"
              className="tbc-btn tbc-btn--primary"
              onClick={() => {
                const fn = largeWarning.applyFn;
                setLargeWarning(null);
                fn();
              }}
            >
              {t("继续载入", "Continue")}
            </button>
          </footer>
        </TableDialog>
      ) : null}
    </div>
  );
}
