import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Binary,
  Calendar,
  CheckSquare,
  EyeOff,
  KeyRound,
  Type,
} from "lucide-react";
import { computeInlineTextDiff } from "../lib/table-compare-engine.js";
import { getColumnDisplayName, getTableHeaders } from "../lib/table-compare-model.js";

function renderWhitespaceText(value, showWhitespace) {
  const s = String(value ?? "");
  if (!showWhitespace) return s;
  return s.replace(/ /g, "·").replace(/\t/g, "→   ");
}

function TypeBadge({ type }) {
  if (type === "numeric") return <Binary size={11} className="tbc-col-icon" title="Numeric" />;
  if (type === "date") return <Calendar size={11} className="tbc-col-icon" title="Date" />;
  if (type === "boolean") return <CheckSquare size={11} className="tbc-col-icon" title="Boolean" />;
  return <Type size={11} className="tbc-col-icon" title="Text" />;
}

function formatReasonLabel(reason, isEn) {
  const map = {
    exact: isEn ? "Exact match" : "原文完全一致",
    "numeric-equal": isEn ? "Numeric value equal" : "数值等价（格式不同）",
    "date-equal": isEn ? "Date/time equal" : "日期时间等价",
    "boolean-equal": isEn ? "Boolean value equal" : "布尔值等价",
    "numeric-tolerance": isEn ? "Within numeric tolerance" : "在数值容差范围内",
    "date-tolerance": isEn ? "Within date tolerance" : "在日期容差范围内",
    "text-rule-match": isEn ? "Matched by case/whitespace rule" : "按大小写/空白规则等价",
    "unimportant-column": isEn ? "Unimportant column" : "已标为次要列",
    "numeric-diff": isEn ? "Numeric difference" : "数值差异",
    "date-diff": isEn ? "Date/time difference" : "日期时间差异",
    "boolean-diff": isEn ? "Boolean difference" : "布尔值差异",
    "value-diff": isEn ? "Content difference" : "内容差异",
    "left-only": isEn ? "Only in left table" : "仅左侧存在该行",
    "right-only": isEn ? "Only in right table" : "仅右侧存在该行",
    "unmapped-left": isEn ? "Column not mapped on left" : "左侧未映射此列",
    "unmapped-right": isEn ? "Column not mapped on right" : "右侧未映射此列",
  };
  return map[reason] || reason || "";
}

function formatDateDelta(ms, isEn) {
  const abs = Math.abs(ms);
  const sign = ms >= 0 ? "+" : "-";
  if (abs < 1000) return `${sign}${abs} ms`;
  if (abs < 60000) return `${sign}${(abs / 1000).toFixed(2)} s`;
  if (abs < 3600000) return `${sign}${(abs / 60000).toFixed(2)} min`;
  if (abs < 86400000) return `${sign}${(abs / 3600000).toFixed(2)} h`;
  return `${sign}${(abs / 86400000).toFixed(2)} ${isEn ? "days" : "天"}`;
}

function ThumbnailStrip({
  visibleRows,
  scrollInfo,
  totalRows,
  onJumpToFraction,
  language,
}) {
  const canvasRef = useRef(null);
  const stripRef = useRef(null);
  const draggingRef = useRef(false);
  const isEn = language === "en";

  useEffect(() => {
    const canvas = canvasRef.current;
    const strip = stripRef.current;
    if (!canvas || !strip) return;

    const rect = strip.getBoundingClientRect();
    const w = Math.max(18, Math.floor(rect.width));
    const h = Math.max(120, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    if (!visibleRows.length) return;
    const count = visibleRows.length;
    const step = h / count;

    for (let i = 0; i < count; i += 1) {
      const status = visibleRows[i].effectiveStatus;
      if (status === "same") continue;
      if (status === "diff") ctx.fillStyle = "#ef4444";
      else if (status === "minor") ctx.fillStyle = "#0ea5e9";
      else if (status === "left-only") ctx.fillStyle = "#3b82f6";
      else if (status === "right-only") ctx.fillStyle = "#f59e0b";
      const y = Math.floor(i * step);
      const barH = Math.max(2, Math.ceil(step));
      ctx.fillRect(2, y, w - 4, barH);
    }

    // Viewport lens
    if (totalRows > 0 && scrollInfo.viewportRows > 0) {
      const topFrac = Math.min(1, Math.max(0, scrollInfo.firstRow / totalRows));
      const heightFrac = Math.min(1, Math.max(0.03, scrollInfo.viewportRows / totalRows));
      const vy = Math.round(topFrac * h);
      const vh = Math.max(14, Math.round(heightFrac * h));
      ctx.fillStyle = "rgba(37, 99, 235, 0.14)";
      ctx.fillRect(0, vy, w, vh);
      ctx.strokeStyle = "rgba(37, 99, 235, 0.55)";
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, vy + 0.5, w - 1, Math.max(12, vh - 1));
    }
  }, [visibleRows, scrollInfo, totalRows]);

  const jumpFromPointer = (clientY) => {
    const strip = stripRef.current;
    if (!strip) return;
    const rect = strip.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
    onJumpToFraction(frac);
  };

  return (
    <div
      ref={stripRef}
      className="tbc-thumbnail"
      title={isEn ? "Click or drag to jump" : "点击或拖动缩略图定位"}
      onMouseDown={(e) => {
        draggingRef.current = true;
        jumpFromPointer(e.clientY);
      }}
      onMouseMove={(e) => {
        if (draggingRef.current) jumpFromPointer(e.clientY);
      }}
      onMouseUp={() => {
        draggingRef.current = false;
      }}
      onMouseLeave={() => {
        draggingRef.current = false;
      }}
    >
      <canvas ref={canvasRef} className="tbc-thumbnail__canvas" />
    </div>
  );
}

export function TableCompareGrid({
  leftTable,
  rightTable,
  columns,
  visibleRows,
  resolvedTypes,
  columnDiffCounts,
  columnMinorCounts,
  settings,
  selectedIndices,
  activeCell, // { visibleIdx, colIdx, side }
  editingCell, // { visibleIdx, colIdx, side, value }
  searchMatch, // { visibleIdx, colIdx, side }
  editedRowKeys,
  onSelectRow,
  onActivateCell,
  onStartEdit,
  onChangeEdit,
  onCommitEdit,
  onCancelEdit,
  onCopyRowSide,
  onResizeColumn,
  onAutoFitColumn,
  onEditColumnRule,
  scrollTargetIndex,
  onScrollHandled,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const view = settings.view;
  const fontSize = Math.max(11, Math.min(18, Number(view.fontSize) || 12));
  const rowHeight = Math.round(fontSize * 1.85 + 7);
  const headerHeight = 32;

  const leftScrollRef = useRef(null);
  const rightScrollRef = useRef(null);
  const syncLockRef = useRef(null);

  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(420);
  const [detailMode, setDetailMode] = useState("cell"); // "cell" | "row"

  const leftHeaders = useMemo(() => getTableHeaders(leftTable), [leftTable]);
  const rightHeaders = useMemo(() => getTableHeaders(rightTable), [rightTable]);

  const visibleColumns = useMemo(
    () =>
      columns
        .map((col, idx) => ({ col, idx }))
        .filter((item) => item.col.visible !== false),
    [columns],
  );

  // Track pane viewport height for virtualization
  useEffect(() => {
    const el = leftScrollRef.current || rightScrollRef.current;
    if (!el) return undefined;
    const updateHeight = () => {
      setViewportHeight(Math.max(120, el.clientHeight - headerHeight));
    };
    updateHeight();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", updateHeight);
    return () => window.removeEventListener("resize", updateHeight);
  }, [view.layout]);

  // Programmatic scroll jump (Next/Prev diff, thumbnail click, Find/GoTo)
  useEffect(() => {
    if (scrollTargetIndex === null || scrollTargetIndex === undefined) return;
    if (scrollTargetIndex < 0 || scrollTargetIndex >= visibleRows.length) {
      onScrollHandled?.();
      return;
    }
    const targetTop = Math.max(
      0,
      scrollTargetIndex * rowHeight - Math.floor(viewportHeight * 0.35),
    );
    if (leftScrollRef.current) leftScrollRef.current.scrollTop = targetTop;
    if (rightScrollRef.current) rightScrollRef.current.scrollTop = targetTop;
    setScrollTop(targetTop);
    onScrollHandled?.();
  }, [scrollTargetIndex, visibleRows.length, rowHeight, viewportHeight, onScrollHandled]);

  const handlePaneScroll = useCallback((sourceSide) => {
    if (syncLockRef.current && syncLockRef.current !== sourceSide) return;
    const sourceEl = sourceSide === "left" ? leftScrollRef.current : rightScrollRef.current;
    const otherEl = sourceSide === "left" ? rightScrollRef.current : leftScrollRef.current;
    if (!sourceEl) return;

    syncLockRef.current = sourceSide;
    setScrollTop(sourceEl.scrollTop);
    if (otherEl) {
      if (Math.abs(otherEl.scrollTop - sourceEl.scrollTop) > 1) {
        otherEl.scrollTop = sourceEl.scrollTop;
      }
      if (Math.abs(otherEl.scrollLeft - sourceEl.scrollLeft) > 1) {
        otherEl.scrollLeft = sourceEl.scrollLeft;
      }
    }
    requestAnimationFrame(() => {
      if (syncLockRef.current === sourceSide) syncLockRef.current = null;
    });
  }, []);

  const handleJumpToFraction = useCallback(
    (frac) => {
      const totalH = Math.max(0, visibleRows.length * rowHeight - viewportHeight);
      const nextTop = Math.round(frac * totalH);
      if (leftScrollRef.current) leftScrollRef.current.scrollTop = nextTop;
      if (rightScrollRef.current) rightScrollRef.current.scrollTop = nextTop;
      setScrollTop(nextTop);
    },
    [visibleRows.length, rowHeight, viewportHeight],
  );

  // Virtual window computation
  const overscan = 10;
  const firstVisible = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const visibleCount = Math.ceil(viewportHeight / rowHeight) + overscan * 2;
  const lastVisible = Math.min(visibleRows.length, firstVisible + visibleCount);
  const topSpacer = firstVisible * rowHeight;
  const bottomSpacer = Math.max(0, (visibleRows.length - lastVisible) * rowHeight);

  const sliceRows = useMemo(
    () => visibleRows.slice(firstVisible, lastVisible),
    [visibleRows, firstVisible, lastVisible],
  );

  const totalTableWidth = useMemo(() => {
    const rowNumW = view.showRowNumbers ? 56 : 0;
    const colsW = visibleColumns.reduce(
      (sum, { col }) => sum + (Number(col.width) || 148),
      0,
    );
    return rowNumW + colsW + 32; // + action gutter
  }, [visibleColumns, view.showRowNumbers]);

  // Column drag resizing
  const startColumnResize = (colIdx, startX, initialWidth) => {
    const onMove = (ev) => {
      const nextWidth = Math.max(56, Math.min(640, initialWidth + (ev.clientX - startX)));
      onResizeColumn(colIdx, nextWidth);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // Active row & cell for detail panel
  const activeRow =
    activeCell && activeCell.visibleIdx >= 0 && activeCell.visibleIdx < visibleRows.length
      ? visibleRows[activeCell.visibleIdx]
      : visibleRows[0] || null;

  const activeColIdx =
    activeCell?.colIdx !== undefined && activeCell.colIdx < columns.length
      ? activeCell.colIdx
      : (visibleColumns[0]?.idx ?? 0);

  const activeCellObj = activeRow?.cells?.[activeColIdx] || null;
  const activeColumn = columns[activeColIdx] || null;
  const inlineDiff = useMemo(() => {
    if (!activeCellObj) return null;
    return computeInlineTextDiff(activeCellObj.leftValue, activeCellObj.rightValue);
  }, [activeCellObj]);

  const renderSidePane = (side) => {
    const isLeft = side === "left";
    const refObj = isLeft ? leftScrollRef : rightScrollRef;

    return (
      <div
        ref={refObj}
        className={`tbc-pane ${isLeft ? "tbc-pane--left" : "tbc-pane--right"}`}
        style={{ fontSize: `${fontSize}px` }}
        onScroll={() => handlePaneScroll(side)}
      >
        <div
          className="tbc-table-canvas"
          style={{ width: `${Math.max(100, totalTableWidth)}px`, minWidth: "100%" }}
        >
          {/* Sticky Header */}
          <div className="tbc-thead" style={{ height: `${headerHeight}px` }}>
            {view.showRowNumbers ? (
              <div className="tbc-th tbc-th--rownum" title={t("原始行号", "Source row")}>
                {isLeft ? "L#" : "R#"}
              </div>
            ) : null}
            {visibleColumns.map(({ col, idx }) => {
              const title = getColumnDisplayName(col, leftHeaders, rightHeaders);
              const rType = resolvedTypes[idx] || "text";
              const diffCnt = (columnDiffCounts?.[idx] || 0) + (columnMinorCounts?.[idx] || 0);
              const unmapped = isLeft ? col.leftColIndex === null : col.rightColIndex === null;
              const isUnimportant =
                col.useDefault === false
                  ? col.handling?.unimportant
                  : settings.defaultHandling?.unimportant;
              return (
                <div
                  key={col.id}
                  className={`tbc-th ${col.isKey ? "tbc-th--key" : ""} ${isUnimportant ? "tbc-th--unimportant" : ""} ${unmapped ? "tbc-th--unmapped" : ""}`}
                  style={{ width: `${col.width || 148}px` }}
                  onDoubleClick={() => onEditColumnRule(idx)}
                  title={`${title} (${rType})${col.isKey ? " · Key" : ""} — ${t("双击配置此列规则", "Double-click to configure column")}`}
                >
                  <button
                    type="button"
                    className="tbc-th__btn"
                    onClick={() => onEditColumnRule(idx)}
                  >
                    {col.isKey ? (
                      <KeyRound size={11} className="tbc-key-icon" />
                    ) : (
                      <TypeBadge type={rType} />
                    )}
                    <span className="tbc-th__title">{title}</span>
                    {isUnimportant ? (
                      <EyeOff size={10} className="tbc-unimportant-icon" />
                    ) : null}
                    {diffCnt > 0 ? (
                      <span className="tbc-th__badge">{diffCnt}</span>
                    ) : null}
                  </button>
                  <span
                    className="tbc-col-resizer"
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      startColumnResize(idx, e.clientX, col.width || 148);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onAutoFitColumn(idx);
                    }}
                    title={t("拖动调整列宽，双击自动贴合", "Drag to resize, double-click to auto-fit")}
                  />
                </div>
              );
            })}
            <div className="tbc-th tbc-th--gutter" />
          </div>

          {/* Virtual Body */}
          <div className="tbc-tbody">
            {topSpacer > 0 ? <div style={{ height: `${topSpacer}px` }} /> : null}

            {sliceRows.map((row, localIdx) => {
              const vIdx = firstVisible + localIdx;
              const physRow = isLeft ? row.leftPhysicalRow : row.rightPhysicalRow;
              const hasSideRow = physRow !== null;
              const isSelected = selectedIndices.has(vIdx);
              const isFocusedRow = activeCell?.visibleIdx === vIdx;
              const rowKey = `${row.leftDataIndex ?? "x"}_${row.rightDataIndex ?? "x"}`;
              const isEdited = editedRowKeys?.has(rowKey);

              return (
                <div
                  key={`${row.alignedIndex}_${side}`}
                  className={`tbc-tr tbc-tr--${row.effectiveStatus} ${!hasSideRow ? "tbc-tr--orphan-blank" : ""} ${isSelected ? "is-selected" : ""} ${isFocusedRow ? "is-focused" : ""} ${isEdited ? "is-edited" : ""}`}
                  style={{ height: `${rowHeight}px` }}
                  onClick={(e) => onSelectRow(vIdx, e)}
                >
                  {view.showRowNumbers ? (
                    <div className="tbc-td tbc-td--rownum">
                      {hasSideRow ? physRow : "·"}
                    </div>
                  ) : null}

                  {visibleColumns.map(({ col, idx }) => {
                    const cell = row.cells[idx];
                    const cellVal = isLeft ? cell?.leftValue : cell?.rightValue;
                    const unmapped = isLeft
                      ? col.leftColIndex === null
                      : col.rightColIndex === null;
                    const isEditingHere =
                      editingCell &&
                      editingCell.visibleIdx === vIdx &&
                      editingCell.colIdx === idx &&
                      editingCell.side === side;
                    const isActiveHere =
                      activeCell?.visibleIdx === vIdx &&
                      activeCell?.colIdx === idx &&
                      activeCell?.side === side;
                    const isSearchHit =
                      searchMatch &&
                      searchMatch.visibleIdx === vIdx &&
                      searchMatch.colIdx === idx &&
                      searchMatch.side === side;

                    let cellClass = "tbc-td";
                    if (!hasSideRow || unmapped) {
                      cellClass += " tbc-td--placeholder";
                    } else if (cell?.effectiveStatus === "diff") {
                      cellClass += " tbc-td--diff";
                    } else if (cell?.effectiveStatus === "minor") {
                      cellClass += " tbc-td--minor";
                    }
                    if (isActiveHere) cellClass += " is-active-cell";
                    if (isSearchHit) cellClass += " is-search-hit";

                    return (
                      <div
                        key={col.id}
                        className={cellClass}
                        style={{ width: `${col.width || 148}px` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectRow(vIdx, e);
                          onActivateCell(vIdx, idx, side);
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (hasSideRow && !unmapped && !view.disableEditing) {
                            onStartEdit(vIdx, idx, side, cellVal ?? "");
                          }
                        }}
                      >
                        {isEditingHere ? (
                          <input
                            type="text"
                            className="tbc-cell-input"
                            autoFocus
                            value={editingCell.value}
                            onChange={(e) => onChangeEdit(e.target.value)}
                            onBlur={() => onCommitEdit()}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                onCommitEdit();
                              } else if (e.key === "Escape") {
                                e.preventDefault();
                                onCancelEdit();
                              }
                            }}
                          />
                        ) : (
                          <span className="tbc-cell-text">
                            {hasSideRow && !unmapped
                              ? renderWhitespaceText(cellVal ?? "", view.showWhitespace)
                              : ""}
                          </span>
                        )}
                      </div>
                    );
                  })}

                  <div className="tbc-td tbc-td--gutter">
                    {hasSideRow && row.effectiveStatus !== "same" && !view.disableEditing ? (
                      <button
                        type="button"
                        className="tbc-row-copy-btn"
                        title={
                          isLeft
                            ? t("复制该行到右侧", "Copy row to right")
                            : t("复制该行到左侧", "Copy row to left")
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopyRowSide(vIdx, isLeft ? "to-right" : "to-left");
                        }}
                      >
                        {isLeft ? <ArrowRight size={12} /> : <ArrowLeft size={12} />}
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}

            {bottomSpacer > 0 ? <div style={{ height: `${bottomSpacer}px` }} /> : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="tbc-main-area">
      <div
        className={`tbc-split-container ${view.layout === "over-under" ? "is-vertical" : "is-horizontal"}`}
      >
        {view.showThumbnail ? (
          <ThumbnailStrip
            visibleRows={visibleRows}
            totalRows={visibleRows.length}
            scrollInfo={{
              firstRow: Math.floor(scrollTop / rowHeight),
              viewportRows: Math.max(1, Math.floor(viewportHeight / rowHeight)),
            }}
            onJumpToFraction={handleJumpToFraction}
            language={language}
          />
        ) : null}

        <div className="tbc-panes-wrap">
          {renderSidePane("left")}
          <div className="tbc-pane-divider" />
          {renderSidePane("right")}
        </div>
      </div>

      {/* Bottom Cell / Row Inspector */}
      {view.showDetails ? (
        <section className="tbc-details" aria-label={t("单元格明细", "Cell Details")}>
          <header className="tbc-details__bar">
            <div className="tbc-details__tabs">
              <button
                type="button"
                className={detailMode === "cell" ? "is-active" : ""}
                onClick={() => setDetailMode("cell")}
              >
                {t("当前单元格对比", "Cell Diff")}
              </button>
              <button
                type="button"
                className={detailMode === "row" ? "is-active" : ""}
                onClick={() => setDetailMode("row")}
              >
                {t("当前整行字段", "Full Row")}
              </button>
            </div>

            {activeRow && activeColumn ? (
              <div className="tbc-details__meta">
                <span>
                  {getColumnDisplayName(activeColumn, leftHeaders, rightHeaders)}
                </span>
                <span className="tbc-pill-tag">
                  {resolvedTypes[activeColIdx] || "text"}
                </span>
                {activeCellObj ? (
                  <span className={`tbc-reason-tag tbc-reason-tag--${activeCellObj.effectiveStatus}`}>
                    {formatReasonLabel(activeCellObj.reason, isEn)}
                  </span>
                ) : null}
                {typeof activeCellObj?.delta === "number" && activeCellObj.delta !== 0 ? (
                  <span className="tbc-delta-tag">
                    Δ ={" "}
                    {resolvedTypes[activeColIdx] === "date"
                      ? formatDateDelta(activeCellObj.delta, isEn)
                      : `${activeCellObj.delta > 0 ? "+" : ""}${Number(activeCellObj.delta.toFixed(6))}`}
                  </span>
                ) : null}
              </div>
            ) : null}
          </header>

          {!activeRow ? (
            <div className="tbc-details__empty">
              {t("选中任意行或单元格后，在此查看逐字符差异与数值差值。", "Select a row or cell to inspect inline diffs and numeric/date deltas.")}
            </div>
          ) : detailMode === "cell" ? (
            <div className="tbc-details__cell-grid">
              <div className="tbc-details__side">
                <span className="tbc-details__side-label">
                  {t("左", "L")} {activeRow.leftPhysicalRow ? `#${activeRow.leftPhysicalRow}` : "—"}
                </span>
                <div className="tbc-details__text">
                  {activeRow.leftDataIndex === null ? (
                    <em className="tbc-muted">{t("（对齐占位行）", "(alignment placeholder)")}</em>
                  ) : (
                    inlineDiff?.leftParts.map((part, pIdx) => (
                      <span key={pIdx} className={`tbc-inline-${part.type}`}>
                        {part.text}
                      </span>
                    ))
                  )}
                </div>
              </div>
              <div className="tbc-details__side">
                <span className="tbc-details__side-label">
                  {t("右", "R")} {activeRow.rightPhysicalRow ? `#${activeRow.rightPhysicalRow}` : "—"}
                </span>
                <div className="tbc-details__text">
                  {activeRow.rightDataIndex === null ? (
                    <em className="tbc-muted">{t("（对齐占位行）", "(alignment placeholder)")}</em>
                  ) : (
                    inlineDiff?.rightParts.map((part, pIdx) => (
                      <span key={pIdx} className={`tbc-inline-${part.type}`}>
                        {part.text}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="tbc-details__row-list">
              {visibleColumns.map(({ col, idx }) => {
                const cObj = activeRow.cells[idx];
                return (
                  <div key={col.id} className={`tbc-details__row-item is-${cObj?.effectiveStatus}`}>
                    <span className="tbc-details__col-name">
                      {getColumnDisplayName(col, leftHeaders, rightHeaders)}
                    </span>
                    <span className="tbc-details__col-l">{cObj?.leftValue ?? ""}</span>
                    <span className="tbc-details__col-r">{cObj?.rightValue ?? ""}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
