import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  File,
  FileArchive,
  FileCode,
  Folder,
  FolderOpen,
  FolderPlus,
  Image as ImageIcon,
  Link2,
  MoreHorizontal,
  Trash2,
} from "lucide-react";
import { formatBytes, formatTimestamp } from "../lib/folder-compare-io.js";

const ROW_HEIGHT = 34;
const OVERSCAN = 10;
const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp"]);
const CODE_EXTS = new Set([
  "js",
  "jsx",
  "ts",
  "tsx",
  "json",
  "css",
  "scss",
  "html",
  "xml",
  "yaml",
  "yml",
  "md",
  "py",
  "go",
  "rs",
  "java",
  "php",
  "sql",
  "sh",
]);

function EntryIcon({ entry, isExpanded }) {
  if (!entry) return null;
  if (entry.kind === "dir") {
    if (entry.isArchive) {
      return <FileArchive size={15} className="fc-entry-icon fc-entry-icon--zip" />;
    }
    return isExpanded ? (
      <FolderOpen size={15} className="fc-entry-icon fc-entry-icon--dir" />
    ) : (
      <Folder size={15} className="fc-entry-icon fc-entry-icon--dir" />
    );
  }
  if (entry.isArchive) {
    return <FileArchive size={15} className="fc-entry-icon fc-entry-icon--zip" />;
  }
  if (IMAGE_EXTS.has(entry.ext)) {
    return <ImageIcon size={15} className="fc-entry-icon fc-entry-icon--img" />;
  }
  if (CODE_EXTS.has(entry.ext)) {
    return <FileCode size={15} className="fc-entry-icon fc-entry-icon--code" />;
  }
  return <File size={15} className="fc-entry-icon" />;
}

function StatusGlyph({ node, language }) {
  const isEn = language === "en";
  const titles = {
    same: isEn ? "Same" : "相同",
    minor: isEn ? "Minor difference" : "次要差异",
    different: isEn ? "Different" : "存在差异",
    "left-only": isEn ? "Left only" : "仅左侧",
    "right-only": isEn ? "Right only" : "仅右侧",
  };
  const symbols = {
    same: "=",
    minor: "≈",
    different: "≠",
    "left-only": "←",
    "right-only": "→",
  };
  return (
    <span
      className={`fc-axis-badge fc-axis-badge--${node.status}`}
      title={titles[node.status] || node.status}
    >
      {symbols[node.status] || "•"}
    </span>
  );
}

function FolderHintDots({ node }) {
  if (node.kind !== "dir") return null;
  const s = node.summary || {};
  return (
    <span className="fc-folder-dots" aria-hidden="true">
      {s.hasDiff ? <i className="is-diff" title="Modified inside" /> : null}
      {s.hasLeftOnly ? <i className="is-left" title="Left-only inside" /> : null}
      {s.hasRightOnly ? <i className="is-right" title="Right-only inside" /> : null}
      {!s.hasDiff && !s.hasLeftOnly && !s.hasRightOnly && s.hasMinor ? (
        <i className="is-minor" title="Minor inside" />
      ) : null}
    </span>
  );
}

export function FolderCompareTree({
  rows,
  selectedKeys,
  focusedIndex,
  showCrcColumn,
  sortBy,
  sortDir,
  viewMode,
  pendingAlign,
  language,
  onToggleSort,
  onToggleExpand,
  onExpandZip,
  onSelectRow,
  onOpenRow,
  onQuickCopy,
  onSetBase,
  onStartAlign,
  onCompleteAlign,
  onRequestDelete,
  onRequestNewFolder,
  onCopyPath,
  onKeyNavigate,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const scrollerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const [menuState, setMenuState] = useState(null); // { x, y, row, side }
  const anchorIndexRef = useRef(-1);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    const measure = () => setViewportHeight(el.clientHeight || 480);
    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (focusedIndex < 0 || !scrollerRef.current) return;
    const el = scrollerRef.current;
    const top = focusedIndex * ROW_HEIGHT;
    const bottom = top + ROW_HEIGHT;
    if (top < el.scrollTop) {
      el.scrollTop = top;
    } else if (bottom > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(0, bottom - el.clientHeight);
    }
  }, [focusedIndex]);

  useEffect(() => {
    if (!menuState) return undefined;
    const close = () => setMenuState(null);
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menuState]);

  const totalHeight = rows.length * ROW_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIdx = Math.min(
    rows.length,
    Math.ceil((scrollTop + viewportHeight) / ROW_HEIGHT) + OVERSCAN,
  );
  const visibleSlice = useMemo(
    () => rows.slice(startIdx, endIdx),
    [endIdx, rows, startIdx],
  );

  function handleRowClick(e, row, idx, side) {
    if (pendingAlign) {
      if (side !== pendingAlign.side) {
        const entry = side === "left" ? row.node.left : row.node.right;
        if (entry && entry.kind === pendingAlign.entry.kind) {
          onCompleteAlign(entry, side);
          return;
        }
      }
    }

    const isMeta = e.ctrlKey || e.metaKey;
    const isShift = e.shiftKey;
    if (isShift && anchorIndexRef.current >= 0) {
      const from = Math.min(anchorIndexRef.current, idx);
      const to = Math.max(anchorIndexRef.current, idx);
      const keys = rows.slice(from, to + 1).map((r) => r.node.key);
      onSelectRow(keys, idx, "range");
    } else if (isMeta) {
      anchorIndexRef.current = idx;
      onSelectRow([row.node.key], idx, "toggle");
    } else {
      anchorIndexRef.current = idx;
      onSelectRow([row.node.key], idx, "single");
    }
  }

  function openContextMenu(e, row, side) {
    e.preventDefault();
    e.stopPropagation();
    const x = Math.min(e.clientX, window.innerWidth - 230);
    const y = Math.min(e.clientY, window.innerHeight - 280);
    if (!selectedKeys.has(row.node.key)) {
      onSelectRow([row.node.key], row.index, "single");
    }
    setMenuState({ x: Math.max(8, x), y: Math.max(8, y), row, side });
  }

  function renderSortHeader(colKey, label, alignRight = false) {
    const active = sortBy === colKey;
    return (
      <button
        type="button"
        className={`fc-col-sort ${alignRight ? "is-right" : ""} ${active ? "is-active" : ""}`}
        onClick={() => onToggleSort(colKey)}
      >
        <span>{label}</span>
        {active ? (
          sortDir === "asc" ? (
            <ArrowUp size={11} />
          ) : (
            <ArrowDown size={11} />
          )
        ) : null}
      </button>
    );
  }

  return (
    <div
      className="fc-tree-shell"
      tabIndex={0}
      onKeyDown={(e) => {
        if (
          e.key === "ArrowDown" ||
          e.key === "ArrowUp" ||
          e.key === "Enter" ||
          e.key === " "
        ) {
          if (e.target === e.currentTarget || e.target.closest(".fc-tree-row")) {
            onKeyNavigate(e);
          }
        }
      }}
    >
      <div className={`fc-tree-header ${showCrcColumn ? "has-crc" : ""}`}>
        <div className="fc-side-cols">
          {renderSortHeader("name", t("左侧名称", "Left Name"))}
          {renderSortHeader("size", t("大小", "Size"), true)}
          {renderSortHeader("date", t("修改时间", "Modified"), true)}
          {showCrcColumn ? <span className="fc-col-static">CRC32</span> : null}
        </div>
        <div className="fc-axis-col">
          {renderSortHeader("status", t("状态", "Stat"))}
        </div>
        <div className="fc-side-cols">
          {renderSortHeader("name", t("右侧名称", "Right Name"))}
          {renderSortHeader("size", t("大小", "Size"), true)}
          {renderSortHeader("date", t("修改时间", "Modified"), true)}
          {showCrcColumn ? <span className="fc-col-static">CRC32</span> : null}
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="fc-tree-scroller"
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        {rows.length === 0 ? (
          <div className="fc-tree-empty">
            <p>{t("当前过滤条件下没有可显示的条目。", "No items match the current display filters.")}</p>
          </div>
        ) : (
          <div
            className="fc-tree-spacer"
            style={{ height: `${totalHeight}px` }}
          >
            <div
              className="fc-tree-window"
              style={{ transform: `translateY(${startIdx * ROW_HEIGHT}px)` }}
            >
              {visibleSlice.map((row) => {
                const { node, depth, isExpanded, hasChildren, index } = row;
                const isSelected = selectedKeys.has(node.key);
                const isFocused = focusedIndex === index;
                const left = node.left;
                const right = node.right;
                const leftBold =
                  node.newerSide === "left" &&
                  (node.status === "different" || node.status === "minor");
                const rightBold =
                  node.newerSide === "right" &&
                  (node.status === "different" || node.status === "minor");

                const leftCrc =
                  node.contentResult?.leftCrc || left?.crc32 || "";
                const rightCrc =
                  node.contentResult?.rightCrc || right?.crc32 || "";

                const isAlignCandidate =
                  pendingAlign &&
                  pendingAlign.side !== "left" &&
                  left &&
                  left.kind === pendingAlign.entry.kind;
                const isAlignCandidateRight =
                  pendingAlign &&
                  pendingAlign.side !== "right" &&
                  right &&
                  right.kind === pendingAlign.entry.kind;

                return (
                  <div
                    key={node.key}
                    className={`fc-tree-row fc-row--${node.status} ${showCrcColumn ? "has-crc" : ""} ${isSelected ? "is-selected" : ""} ${isFocused ? "is-focused" : ""} ${node.suppressed ? "is-suppressed" : ""}`}
                    style={{ height: `${ROW_HEIGHT}px` }}
                  >
                    {/* Left side */}
                    <div
                      className={`fc-cell-group ${!left ? "is-missing" : ""} ${node.filteredSide === "left" ? "is-side-filtered" : ""} ${isAlignCandidate ? "is-align-target" : ""}`}
                      onClick={(e) => handleRowClick(e, row, index, "left")}
                      onDoubleClick={() => {
                        if (node.kind === "dir") {
                          onToggleExpand(node.key);
                        } else if (left?.isArchive && !left.archiveExpanded) {
                          onExpandZip("left", left.relPath);
                        } else {
                          onOpenRow(node);
                        }
                      }}
                      onContextMenu={(e) => openContextMenu(e, row, "left")}
                    >
                      <div
                        className="fc-name-cell"
                        style={{
                          paddingLeft: `${viewMode === "tree" ? 8 + depth * 18 : 10}px`,
                        }}
                      >
                        {viewMode === "tree" && left && (left.kind === "dir" || left.isArchive) ? (
                          <button
                            type="button"
                            className="fc-chevron-btn"
                            aria-label="Toggle folder"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (node.kind === "dir") {
                                onToggleExpand(node.key);
                              } else if (left.isArchive) {
                                onExpandZip("left", left.relPath);
                              }
                            }}
                          >
                            {hasChildren ? (
                              isExpanded ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )
                            ) : (
                              <span className="fc-chevron-pad" />
                            )}
                          </button>
                        ) : viewMode === "tree" ? (
                          <span className="fc-chevron-pad" />
                        ) : null}

                        {left ? (
                          <>
                            <span className={`fc-dot fc-dot--${node.status}`} />
                            <EntryIcon entry={left} isExpanded={isExpanded} />
                            <span
                              className={`fc-item-name ${leftBold ? "is-newer" : ""}`}
                              title={left.relPath}
                            >
                              {viewMode === "flatten" ? left.relPath : left.name}
                            </span>
                            {node.manualAligned ? (
                              <span
                                className="fc-align-tag"
                                title={t("手动对齐", "Manually aligned")}
                              >
                                <Link2 size={11} />
                              </span>
                            ) : null}
                            <FolderHintDots node={node} />
                          </>
                        ) : null}
                      </div>

                      <div className="fc-num-cell">
                        {left
                          ? left.kind === "file"
                            ? formatBytes(left.size)
                            : formatBytes(node.summary?.leftBytes || 0)
                          : ""}
                      </div>
                      <div className={`fc-date-cell ${leftBold ? "is-newer" : ""}`}>
                        {left?.lastModified
                          ? formatTimestamp(left.lastModified, language)
                          : ""}
                      </div>
                      {showCrcColumn ? (
                        <div className="fc-crc-cell">{leftCrc}</div>
                      ) : null}
                    </div>

                    {/* Center status axis */}
                    <div
                      className="fc-axis-cell"
                      onClick={(e) => handleRowClick(e, row, index, "both")}
                    >
                      {left && node.status !== "same" ? (
                        <button
                          type="button"
                          className="fc-axis-act fc-axis-act--r"
                          title={t("复制到右侧", "Copy to right")}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickCopy(node, "right");
                          }}
                        >
                          <ArrowRight size={11} />
                        </button>
                      ) : (
                        <span className="fc-axis-spacer" />
                      )}

                      <StatusGlyph node={node} language={language} />

                      {right && node.status !== "same" ? (
                        <button
                          type="button"
                          className="fc-axis-act fc-axis-act--l"
                          title={t("复制到左侧", "Copy to left")}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickCopy(node, "left");
                          }}
                        >
                          <ArrowLeft size={11} />
                        </button>
                      ) : (
                        <span className="fc-axis-spacer" />
                      )}
                    </div>

                    {/* Right side */}
                    <div
                      className={`fc-cell-group ${!right ? "is-missing" : ""} ${node.filteredSide === "right" ? "is-side-filtered" : ""} ${isAlignCandidateRight ? "is-align-target" : ""}`}
                      onClick={(e) => handleRowClick(e, row, index, "right")}
                      onDoubleClick={() => {
                        if (node.kind === "dir") {
                          onToggleExpand(node.key);
                        } else if (right?.isArchive && !right.archiveExpanded) {
                          onExpandZip("right", right.relPath);
                        } else {
                          onOpenRow(node);
                        }
                      }}
                      onContextMenu={(e) => openContextMenu(e, row, "right")}
                    >
                      <div
                        className="fc-name-cell"
                        style={{
                          paddingLeft: `${viewMode === "tree" ? 8 + depth * 18 : 10}px`,
                        }}
                      >
                        {viewMode === "tree" && right && (right.kind === "dir" || right.isArchive) ? (
                          <button
                            type="button"
                            className="fc-chevron-btn"
                            aria-label="Toggle folder"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (node.kind === "dir") {
                                onToggleExpand(node.key);
                              } else if (right.isArchive) {
                                onExpandZip("right", right.relPath);
                              }
                            }}
                          >
                            {hasChildren ? (
                              isExpanded ? (
                                <ChevronDown size={14} />
                              ) : (
                                <ChevronRight size={14} />
                              )
                            ) : (
                              <span className="fc-chevron-pad" />
                            )}
                          </button>
                        ) : viewMode === "tree" ? (
                          <span className="fc-chevron-pad" />
                        ) : null}

                        {right ? (
                          <>
                            <span className={`fc-dot fc-dot--${node.status}`} />
                            <EntryIcon entry={right} isExpanded={isExpanded} />
                            <span
                              className={`fc-item-name ${rightBold ? "is-newer" : ""}`}
                              title={right.relPath}
                            >
                              {viewMode === "flatten" ? right.relPath : right.name}
                            </span>
                            <FolderHintDots node={node} />
                          </>
                        ) : null}

                        <button
                          type="button"
                          className="fc-row-more-btn"
                          title={t("更多操作", "More actions")}
                          onClick={(e) => {
                            e.stopPropagation();
                            openContextMenu(e, row, right ? "right" : "left");
                          }}
                        >
                          <MoreHorizontal size={13} />
                        </button>
                      </div>

                      <div className="fc-num-cell">
                        {right
                          ? right.kind === "file"
                            ? formatBytes(right.size)
                            : formatBytes(node.summary?.rightBytes || 0)
                          : ""}
                      </div>
                      <div className={`fc-date-cell ${rightBold ? "is-newer" : ""}`}>
                        {right?.lastModified
                          ? formatTimestamp(right.lastModified, language)
                          : ""}
                      </div>
                      {showCrcColumn ? (
                        <div className="fc-crc-cell">{rightCrc}</div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {menuState ? (
        <div
          className="fc-context-menu"
          style={{ left: `${menuState.x}px`, top: `${menuState.y}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          {menuState.row.node.kind === "file" ? (
            <button
              type="button"
              onClick={() => {
                onOpenRow(menuState.row.node);
                setMenuState(null);
              }}
            >
              <Eye size={14} /> {t("查看文件差异", "Inspect File Diff")}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  onToggleExpand(menuState.row.node.key);
                  setMenuState(null);
                }}
              >
                <FolderOpen size={14} />
                {menuState.row.isExpanded
                  ? t("折叠文件夹", "Collapse Folder")
                  : t("展开文件夹", "Expand Folder")}
              </button>
              {menuState.row.node.left && menuState.row.node.right ? (
                <button
                  type="button"
                  onClick={() => {
                    onSetBase("both", menuState.row.node);
                    setMenuState(null);
                  }}
                >
                  <FolderOpen size={14} />{" "}
                  {t("将双侧此目录设为基准", "Set Both as Base Folders")}
                </button>
              ) : null}
              {menuState.side === "left" && menuState.row.node.left ? (
                <button
                  type="button"
                  onClick={() => {
                    onSetBase("left", menuState.row.node);
                    setMenuState(null);
                  }}
                >
                  <FolderOpen size={14} />{" "}
                  {t("将左侧此目录设为基准", "Set Left as Base Folder")}
                </button>
              ) : null}
              {menuState.side === "right" && menuState.row.node.right ? (
                <button
                  type="button"
                  onClick={() => {
                    onSetBase("right", menuState.row.node);
                    setMenuState(null);
                  }}
                >
                  <FolderOpen size={14} />{" "}
                  {t("将右侧此目录设为基准", "Set Right as Base Folder")}
                </button>
              ) : null}
            </>
          )}

          {((menuState.side === "left" && menuState.row.node.left?.isArchive) ||
            (menuState.side === "right" && menuState.row.node.right?.isArchive)) && (
            <button
              type="button"
              onClick={() => {
                const entry =
                  menuState.side === "left"
                    ? menuState.row.node.left
                    : menuState.row.node.right;
                onExpandZip(menuState.side, entry.relPath);
                setMenuState(null);
              }}
            >
              <FileArchive size={14} />{" "}
              {t("将 ZIP 展开为虚拟目录", "Expand ZIP as Folder")}
            </button>
          )}

          <div className="fc-menu-divider" />

          {menuState.row.node.left ? (
            <button
              type="button"
              onClick={() => {
                onQuickCopy(menuState.row.node, "right");
                setMenuState(null);
              }}
            >
              <ArrowRight size={14} /> {t("复制到右侧", "Copy to Right")}
            </button>
          ) : null}
          {menuState.row.node.right ? (
            <button
              type="button"
              onClick={() => {
                onQuickCopy(menuState.row.node, "left");
                setMenuState(null);
              }}
            >
              <ArrowLeft size={14} /> {t("复制到左侧", "Copy to Left")}
            </button>
          ) : null}

          {menuState.side === "left" && menuState.row.node.left ? (
            <button
              type="button"
              onClick={() => {
                onStartAlign(menuState.row.node.left, "left");
                setMenuState(null);
              }}
            >
              <Link2 size={14} /> {t("手动对齐到右侧某项…", "Align With Right Item…")}
            </button>
          ) : null}
          {menuState.side === "right" && menuState.row.node.right ? (
            <button
              type="button"
              onClick={() => {
                onStartAlign(menuState.row.node.right, "right");
                setMenuState(null);
              }}
            >
              <Link2 size={14} /> {t("手动对齐到左侧某项…", "Align With Left Item…")}
            </button>
          ) : null}

          <div className="fc-menu-divider" />

          <button
            type="button"
            onClick={() => {
              const targetSide =
                menuState.side === "left" && menuState.row.node.left
                  ? "left"
                  : menuState.row.node.right
                    ? "right"
                    : "left";
              const entry =
                targetSide === "left"
                  ? menuState.row.node.left
                  : menuState.row.node.right;
              const parentPath =
                entry?.kind === "dir" ? entry.relPath : entry?.parentPath || "";
              onRequestNewFolder(targetSide, parentPath);
              setMenuState(null);
            }}
          >
            <FolderPlus size={14} /> {t("在此新建文件夹…", "New Folder Here…")}
          </button>

          <button
            type="button"
            onClick={() => {
              onCopyPath(menuState.row.node.relPath);
              setMenuState(null);
            }}
          >
            <Copy size={14} /> {t("复制相对路径", "Copy Relative Path")}
          </button>

          {menuState.row.node.left ? (
            <button
              type="button"
              className="is-danger"
              onClick={() => {
                onRequestDelete("left", menuState.row.node);
                setMenuState(null);
              }}
            >
              <Trash2 size={14} /> {t("删除左侧项", "Delete Left Item")}
            </button>
          ) : null}
          {menuState.row.node.right ? (
            <button
              type="button"
              className="is-danger"
              onClick={() => {
                onRequestDelete("right", menuState.row.node);
                setMenuState(null);
              }}
            >
              <Trash2 size={14} /> {t("删除右侧项", "Delete Right Item")}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
