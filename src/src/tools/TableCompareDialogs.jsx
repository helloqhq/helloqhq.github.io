import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  buildComparisonColumns,
  DEFAULT_COLUMN_HANDLING,
  DEFAULT_REGIONAL_SETTINGS,
  getColumnDisplayName,
  getTableDataSlice,
  getTableHeaders,
} from "../lib/table-compare-model.js";
import {
  buildTableCompareReport,
  TABLE_ENCODINGS,
} from "../lib/table-compare-io.js";

export function TableDialog({ title, onClose, children, size = "md" }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`tbc-dialog tbc-dialog--${size}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header className="tbc-dialog__header">
        <h2>{title}</h2>
        <button
          type="button"
          className="tbc-dialog__close"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </header>
      <div className="tbc-dialog__body">{children}</div>
    </dialog>
  );
}

function ColumnHandlingEditor({
  title,
  handling,
  useDefault,
  allowUseDefault = true,
  columnName,
  onChangeColumnName,
  isKey,
  onChangeIsKey,
  keyDirection,
  onChangeKeyDirection,
  onChangeUseDefault,
  onChangeHandling,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const disabled = allowUseDefault && useDefault;
  const dateSeconds = Math.round((Number(handling.dateToleranceMs) || 0) / 1000);

  return (
    <div className="tbc-handling-card">
      <div className="tbc-handling-card__head">{title}</div>
      <div className="tbc-handling-grid">
        {onChangeColumnName ? (
          <label className="tbc-field">
            <span>{t("列显示名称（留空自动）", "Column Name (auto if blank)")}</span>
            <input
              type="text"
              value={columnName || ""}
              onChange={(e) => onChangeColumnName(e.target.value)}
            />
          </label>
        ) : null}

        {onChangeIsKey ? (
          <div className="tbc-field-row">
            <label className="tbc-check">
              <input
                type="checkbox"
                checked={Boolean(isKey)}
                onChange={(e) => onChangeIsKey(e.target.checked)}
              />
              <span>{t("作为对齐主键列", "Key column for row alignment")}</span>
            </label>
            {isKey ? (
              <select
                value={keyDirection || "asc"}
                onChange={(e) => onChangeKeyDirection(e.target.value)}
              >
                <option value="asc">{t("升序 (A→Z / 小→大)", "Ascending")}</option>
                <option value="desc">{t("降序 (Z→A / 大→小)", "Descending")}</option>
              </select>
            ) : null}
          </div>
        ) : null}

        {allowUseDefault ? (
          <label className="tbc-check">
            <input
              type="checkbox"
              checked={Boolean(useDefault)}
              onChange={(e) => onChangeUseDefault(e.target.checked)}
            />
            <span>{t("使用全局默认列规则", "Use session default column handling")}</span>
          </label>
        ) : null}

        <div className={`tbc-handling-fields ${disabled ? "is-disabled" : ""}`}>
          <label className="tbc-field">
            <span>{t("数据类型", "Data Type")}</span>
            <select
              disabled={disabled}
              value={handling.type || "detected"}
              onChange={(e) =>
                onChangeHandling({ ...handling, type: e.target.value })
              }
            >
              <option value="detected">{t("自动识别", "Auto-detect")}</option>
              <option value="text">{t("文本 (Text)", "Text")}</option>
              <option value="numeric">{t("数值 (Numeric)", "Numeric")}</option>
              <option value="date">{t("日期时间 (Date/Time)", "Date / Time")}</option>
              <option value="boolean">{t("布尔 (Boolean)", "Boolean")}</option>
            </select>
          </label>

          <label className="tbc-check">
            <input
              type="checkbox"
              disabled={disabled}
              checked={Boolean(handling.unimportant)}
              onChange={(e) =>
                onChangeHandling({ ...handling, unimportant: e.target.checked })
              }
            />
            <span>
              {t(
                "设为次要列（差异按次要处理，可一键忽略）",
                "Unimportant column (minor diff, toggleable)",
              )}
            </span>
          </label>

          <div className="tbc-field-two">
            <label className="tbc-field">
              <span>{t("数值容差（绝对差值 ≤）", "Numeric Tolerance (±)")}</span>
              <input
                type="number"
                min="0"
                step="any"
                disabled={disabled}
                value={handling.numericTolerance ?? 0}
                onChange={(e) =>
                  onChangeHandling({
                    ...handling,
                    numericTolerance: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </label>

            <label className="tbc-field">
              <span>{t("日期容差（秒）", "Date Tolerance (seconds)")}</span>
              <input
                type="number"
                min="0"
                step="1"
                disabled={disabled}
                value={dateSeconds}
                onChange={(e) =>
                  onChangeHandling({
                    ...handling,
                    dateToleranceMs: Math.max(0, Number(e.target.value) || 0) * 1000,
                  })
                }
              />
            </label>
          </div>

          <div className="tbc-field-two">
            <label className="tbc-check">
              <input
                type="checkbox"
                disabled={disabled}
                checked={Boolean(handling.ignoreCase)}
                onChange={(e) =>
                  onChangeHandling({ ...handling, ignoreCase: e.target.checked })
                }
              />
              <span>{t("文本忽略大小写 (ABC = abc)", "Ignore case")}</span>
            </label>
            <label className="tbc-check">
              <input
                type="checkbox"
                disabled={disabled}
                checked={Boolean(handling.ignoreWhitespace)}
                onChange={(e) =>
                  onChangeHandling({
                    ...handling,
                    ignoreWhitespace: e.target.checked,
                  })
                }
              />
              <span>{t("文本忽略首尾及多余空白", "Ignore extra whitespace")}</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ColumnRuleQuickDialog({
  column,
  columnIndex,
  leftHeaders,
  rightHeaders,
  defaultHandling,
  onSaveColumn,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [draft, setDraft] = useState(() => ({
    ...column,
    handling: {
      ...(column.useDefault !== false ? defaultHandling : column.handling),
    },
  }));

  const title = getColumnDisplayName(column, leftHeaders, rightHeaders);

  return (
    <TableDialog
      title={t(`列规则设置：${title}`, `Column Settings: ${title}`)}
      onClose={onClose}
      size="md"
    >
      <ColumnHandlingEditor
        title={t(`对比列 #${columnIndex + 1}`, `Comparison Column #${columnIndex + 1}`)}
        handling={draft.handling}
        useDefault={draft.useDefault !== false}
        columnName={draft.name}
        onChangeColumnName={(val) => setDraft((p) => ({ ...p, name: val }))}
        isKey={draft.isKey}
        onChangeIsKey={(val) => setDraft((p) => ({ ...p, isKey: val }))}
        keyDirection={draft.keyDirection}
        onChangeKeyDirection={(val) => setDraft((p) => ({ ...p, keyDirection: val }))}
        onChangeUseDefault={(val) =>
          setDraft((p) => ({
            ...p,
            useDefault: val,
            handling: val ? { ...defaultHandling } : { ...p.handling },
          }))
        }
        onChangeHandling={(h) => setDraft((p) => ({ ...p, handling: h }))}
        language={language}
      />

      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn" onClick={onClose}>
          {t("取消", "Cancel")}
        </button>
        <button
          type="button"
          className="tbc-btn tbc-btn--primary"
          onClick={() => {
            onSaveColumn(columnIndex, draft);
            onClose();
          }}
        >
          <Check size={14} /> {t("应用规则", "Apply")}
        </button>
      </footer>
    </TableDialog>
  );
}

export function SessionSettingsDialog({
  leftTable,
  rightTable,
  columns,
  settings,
  initialTab = "columns",
  onApplyAll,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [tab, setTab] = useState(initialTab);

  const [draftColumns, setDraftColumns] = useState(() =>
    columns.map((c) => ({ ...c, handling: { ...c.handling } })),
  );
  const [draftSettings, setDraftSettings] = useState(() => ({
    ...settings,
    defaultHandling: { ...settings.defaultHandling },
    regional: { ...settings.regional },
    view: { ...settings.view },
  }));
  const [draftFormats, setDraftFormats] = useState(() => ({
    left: {
      formatType: leftTable.formatType || "delimited",
      delimiter: leftTable.delimiter || "",
      quoteChar: leftTable.quoteChar || '"',
      mergeConsecutiveDelimiters: Boolean(leftTable.mergeConsecutiveDelimiters),
      trimDelimiterWhitespace: Boolean(leftTable.trimDelimiterWhitespace),
      fixedWidths: leftTable.fixedWidths || "",
      hasHeaderMode: leftTable.hasHeaderMode || "auto",
      encoding: leftTable.encoding || "utf-8",
    },
    right: {
      formatType: rightTable.formatType || "delimited",
      delimiter: rightTable.delimiter || "",
      quoteChar: rightTable.quoteChar || '"',
      mergeConsecutiveDelimiters: Boolean(rightTable.mergeConsecutiveDelimiters),
      trimDelimiterWhitespace: Boolean(rightTable.trimDelimiterWhitespace),
      fixedWidths: rightTable.fixedWidths || "",
      hasHeaderMode: rightTable.hasHeaderMode || "auto",
      encoding: rightTable.encoding || "utf-8",
    },
  }));

  const [selectedRowIdx, setSelectedRowIdx] = useState(0);
  const [moveTarget, setMoveTarget] = useState("all"); // "all" | "left" | "right"
  const [editingColIdx, setEditingColIdx] = useState(null); // number | "default" | null

  const leftHeaders = useMemo(() => getTableHeaders(leftTable), [leftTable]);
  const rightHeaders = useMemo(() => getTableHeaders(rightTable), [rightTable]);
  const leftSampleRow = useMemo(() => getTableDataSlice(leftTable).rows[0] || [], [leftTable]);
  const rightSampleRow = useMemo(() => getTableDataSlice(rightTable).rows[0] || [], [rightTable]);

  const unmappedLeft = useMemo(() => {
    const used = new Set(draftColumns.map((c) => c.leftColIndex).filter((v) => v !== null));
    return leftHeaders
      .map((h, idx) => ({ name: h, idx }))
      .filter((item) => !used.has(item.idx));
  }, [draftColumns, leftHeaders]);

  const unmappedRight = useMemo(() => {
    const used = new Set(draftColumns.map((c) => c.rightColIndex).filter((v) => v !== null));
    return rightHeaders
      .map((h, idx) => ({ name: h, idx }))
      .filter((item) => !used.has(item.idx));
  }, [draftColumns, rightHeaders]);

  const moveItem = (delta) => {
    const targetIdx = selectedRowIdx + delta;
    if (
      selectedRowIdx < 0 ||
      selectedRowIdx >= draftColumns.length ||
      targetIdx < 0 ||
      targetIdx >= draftColumns.length
    ) {
      return;
    }
    setDraftColumns((prev) => {
      const next = prev.map((c) => ({ ...c }));
      if (moveTarget === "all") {
        [next[selectedRowIdx], next[targetIdx]] = [next[targetIdx], next[selectedRowIdx]];
      } else if (moveTarget === "left") {
        const tmp = next[selectedRowIdx].leftColIndex;
        next[selectedRowIdx].leftColIndex = next[targetIdx].leftColIndex;
        next[targetIdx].leftColIndex = tmp;
      } else {
        const tmp = next[selectedRowIdx].rightColIndex;
        next[selectedRowIdx].rightColIndex = next[targetIdx].rightColIndex;
        next[targetIdx].rightColIndex = tmp;
      }
      return next;
    });
    setSelectedRowIdx(targetIdx);
  };

  const removeSelectedMapping = () => {
    if (selectedRowIdx < 0 || selectedRowIdx >= draftColumns.length) return;
    setDraftColumns((prev) => {
      const next = prev.map((c) => ({ ...c }));
      if (moveTarget === "left") {
        next[selectedRowIdx].leftColIndex = null;
      } else if (moveTarget === "right") {
        next[selectedRowIdx].rightColIndex = null;
      } else {
        next.splice(selectedRowIdx, 1);
      }
      return next;
    });
  };

  const tidyEmptyRows = () => {
    setDraftColumns((prev) =>
      prev.filter((c) => c.leftColIndex !== null || c.rightColIndex !== null),
    );
  };

  const tabs = [
    ["columns", t("列映射与规则", "Columns & Rules")],
    ["alignment", t("对齐方式", "Alignment")],
    ["formats", t("文件格式", "File Format")],
    ["regional", t("区域数字格式", "Regional")],
  ];

  const renderFormatPane = (side) => {
    const cfg = draftFormats[side];
    const tableObj = side === "left" ? leftTable : rightTable;
    const isSpreadsheet = tableObj.formatType === "spreadsheet";
    const updateCfg = (patch) =>
      setDraftFormats((prev) => ({ ...prev, [side]: { ...prev[side], ...patch } }));

    return (
      <div className="tbc-handling-card">
        <div className="tbc-handling-card__head">
          {side === "left" ? t("左侧文件格式", "Left File Format") : t("右侧文件格式", "Right File Format")}
          {tableObj.name ? ` · ${tableObj.name}` : ""}
        </div>
        <div className="tbc-handling-grid">
          <label className="tbc-field">
            <span>{t("首行处理", "First Line")}</span>
            <select
              value={cfg.hasHeaderMode}
              onChange={(e) => updateCfg({ hasHeaderMode: e.target.value })}
            >
              <option value="auto">{t("自动检测表头", "Auto-detect header")}</option>
              <option value="header">{t("首行为列名表头", "First row is column names")}</option>
              <option value="data">{t("首行即数据行（无表头）", "First row is data")}</option>
            </select>
          </label>

          {!isSpreadsheet ? (
            <>
              <label className="tbc-field">
                <span>{t("文本编码", "Character Encoding")}</span>
                <select
                  value={cfg.encoding}
                  onChange={(e) => updateCfg({ encoding: e.target.value })}
                >
                  {TABLE_ENCODINGS.map((enc) => (
                    <option key={enc.value} value={enc.value}>
                      {enc.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="tbc-field">
                <span>{t("解析结构", "Syntax Mode")}</span>
                <select
                  value={cfg.formatType}
                  onChange={(e) => updateCfg({ formatType: e.target.value })}
                >
                  <option value="delimited">{t("分隔符文本 (CSV/TSV)", "Delimited text")}</option>
                  <option value="fixed">{t("固定宽度列 (Fixed Width)", "Fixed width columns")}</option>
                </select>
              </label>

              {cfg.formatType === "delimited" ? (
                <>
                  <div className="tbc-field-two">
                    <label className="tbc-field">
                      <span>{t("字段分隔符", "Delimiter")}</span>
                      <select
                        value={
                          ["", ",", "\t", ";", "|", " "].includes(cfg.delimiter)
                            ? cfg.delimiter
                            : "custom"
                        }
                        onChange={(e) => {
                          const v = e.target.value;
                          updateCfg({ delimiter: v === "custom" ? ":" : v });
                        }}
                      >
                        <option value="">{t("自动检测", "Auto-detect")}</option>
                        <option value=",">{t("逗号 (,)", "Comma (,)")}</option>
                        <option value={"\t"}>{t("制表符 (Tab)", "Tab (\\t)")}</option>
                        <option value=";">{t("分号 (;)", "Semicolon (;)")}</option>
                        <option value="|">{t("竖线 (|)", "Pipe (|)")}</option>
                        <option value=" ">{t("空格 (Space)", "Space")}</option>
                        <option value="custom">{t("自定义字符", "Custom")}</option>
                      </select>
                    </label>
                    <label className="tbc-field">
                      <span>{t("文本限定符", "Text Qualifier")}</span>
                      <select
                        value={cfg.quoteChar}
                        onChange={(e) => updateCfg({ quoteChar: e.target.value })}
                      >
                        <option value='"'>{t('双引号 (")', 'Double quote (")')}</option>
                        <option value="'">{t("单引号 (')", "Single quote (')")}</option>
                        <option value="">{t("无限定符", "None")}</option>
                      </select>
                    </label>
                  </div>
                  {!["", ",", "\t", ";", "|", " "].includes(cfg.delimiter) ? (
                    <label className="tbc-field">
                      <span>{t("自定义分隔符字符", "Custom Delimiter")}</span>
                      <input
                        type="text"
                        maxLength={4}
                        value={cfg.delimiter}
                        onChange={(e) => updateCfg({ delimiter: e.target.value })}
                      />
                    </label>
                  ) : null}
                  <label className="tbc-check">
                    <input
                      type="checkbox"
                      checked={cfg.mergeConsecutiveDelimiters}
                      onChange={(e) =>
                        updateCfg({ mergeConsecutiveDelimiters: e.target.checked })
                      }
                    />
                    <span>
                      {t(
                        "将连续多个分隔符合并为一个（适用于空格对齐表格）",
                        "Treat consecutive delimiters as one",
                      )}
                    </span>
                  </label>
                  <label className="tbc-check">
                    <input
                      type="checkbox"
                      checked={cfg.trimDelimiterWhitespace}
                      onChange={(e) =>
                        updateCfg({ trimDelimiterWhitespace: e.target.checked })
                      }
                    />
                    <span>
                      {t("忽略分隔符周围空白", "Trim whitespace around delimiters")}
                    </span>
                  </label>
                </>
              ) : (
                <label className="tbc-field">
                  <span>{t("列宽列表（分号分隔，留空自动推测）", "Column widths (e.g. 10;15;8)")}</span>
                  <input
                    type="text"
                    placeholder="10;15;12;20"
                    value={cfg.fixedWidths}
                    onChange={(e) => updateCfg({ fixedWidths: e.target.value })}
                  />
                </label>
              )}
            </>
          ) : (
            <p className="tbc-muted-note">
              {t(
                "电子表格文件（XLSX/XLS/ODS）已直接读取工作表单元格，可在主界面工作表下拉框中切换 Sheet。",
                "Spreadsheet cells are extracted directly; switch worksheets from the file bar.",
              )}
            </p>
          )}
        </div>
      </div>
    );
  };

  return (
    <TableDialog
      title={t("比较会话与列规则设置", "Table Comparison Settings")}
      onClose={onClose}
      size="lg"
    >
      <div className="tbc-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`tbc-tab ${tab === id ? "is-active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "columns" ? (
        <div className="tbc-col-settings">
          <div className="tbc-col-settings__actions">
            <button
              type="button"
              className="tbc-btn"
              onClick={() =>
                setDraftColumns(
                  buildComparisonColumns(leftTable, rightTable, { matchByHeader: true }),
                )
              }
            >
              <Sparkles size={13} /> {t("按表头名自动匹配", "Match by Header")}
            </button>
            <button
              type="button"
              className="tbc-btn"
              onClick={() =>
                setDraftColumns(
                  buildComparisonColumns(leftTable, rightTable, { matchByHeader: false }),
                )
              }
            >
              <RotateCcw size={13} /> {t("按列序重置", "Reset by Position")}
            </button>
            <button type="button" className="tbc-btn" onClick={tidyEmptyRows}>
              {t("清理空行", "Tidy")}
            </button>
            <button
              type="button"
              className="tbc-btn"
              onClick={() =>
                setEditingColIdx(editingColIdx === "default" ? null : "default")
              }
            >
              <SlidersHorizontal size={13} /> {t("默认列规则", "Default Handling")}
            </button>
          </div>

          <div className="tbc-col-settings__movebar">
            <span>{t("调整对象：", "Target:")}</span>
            <select value={moveTarget} onChange={(e) => setMoveTarget(e.target.value)}>
              <option value="all">{t("整条对比列", "Comparison Column")}</option>
              <option value="left">{t("仅左侧映射列", "Left Column Only")}</option>
              <option value="right">{t("仅右侧映射列", "Right Column Only")}</option>
            </select>
            <button
              type="button"
              className="tbc-btn"
              onClick={() => moveItem(-1)}
              disabled={selectedRowIdx <= 0}
            >
              <ArrowUp size={13} /> {t("上移", "Move Up")}
            </button>
            <button
              type="button"
              className="tbc-btn"
              onClick={() => moveItem(1)}
              disabled={selectedRowIdx >= draftColumns.length - 1}
            >
              <ArrowDown size={13} /> {t("下移", "Move Down")}
            </button>
            <button
              type="button"
              className="tbc-btn"
              onClick={removeSelectedMapping}
              disabled={selectedRowIdx < 0 || selectedRowIdx >= draftColumns.length}
            >
              <Trash2 size={13} /> {t("移除映射", "Remove")}
            </button>
          </div>

          <div className="tbc-col-map-table-wrap">
            <table className="tbc-col-map-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>{t("主键", "Key")}</th>
                  <th>{t("显隐", "Show")}</th>
                  <th>{t("对比列名", "Column")}</th>
                  <th>{t("左表列 (样本)", "Left (Sample)")}</th>
                  <th>{t("右表列 (样本)", "Right (Sample)")}</th>
                  <th>{t("规则", "Handling")}</th>
                </tr>
              </thead>
              <tbody>
                {draftColumns.map((col, idx) => {
                  const dispName = getColumnDisplayName(col, leftHeaders, rightHeaders);
                  const eff = col.useDefault !== false ? draftSettings.defaultHandling : col.handling;
                  return (
                    <tr
                      key={col.id}
                      className={selectedRowIdx === idx ? "is-selected" : ""}
                      onClick={() => setSelectedRowIdx(idx)}
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <button
                          type="button"
                          className={`tbc-mini-toggle ${col.isKey ? "is-on" : ""}`}
                          title={t("切换主键", "Toggle key")}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDraftColumns((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, isKey: !c.isKey } : c,
                              ),
                            );
                          }}
                        >
                          <KeyRound size={12} />
                        </button>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`tbc-mini-toggle ${col.visible !== false ? "is-on" : ""}`}
                          title={t("显示/隐藏列", "Show/Hide column")}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDraftColumns((prev) =>
                              prev.map((c, i) =>
                                i === idx ? { ...c, visible: c.visible === false } : c,
                              ),
                            );
                          }}
                        >
                          {col.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                        </button>
                      </td>
                      <td className="tbc-col-map-name">{dispName}</td>
                      <td>
                        {col.leftColIndex !== null ? (
                          <span>
                            L{col.leftColIndex + 1}: {leftHeaders[col.leftColIndex] || ""}
                            {leftSampleRow[col.leftColIndex] !== undefined ? (
                              <small> ({String(leftSampleRow[col.leftColIndex]).slice(0, 18)})</small>
                            ) : null}
                          </span>
                        ) : (
                          <em className="tbc-muted">{t("未映射", "Unmapped")}</em>
                        )}
                      </td>
                      <td>
                        {col.rightColIndex !== null ? (
                          <span>
                            R{col.rightColIndex + 1}: {rightHeaders[col.rightColIndex] || ""}
                            {rightSampleRow[col.rightColIndex] !== undefined ? (
                              <small> ({String(rightSampleRow[col.rightColIndex]).slice(0, 18)})</small>
                            ) : null}
                          </span>
                        ) : (
                          <em className="tbc-muted">{t("未映射", "Unmapped")}</em>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="tbc-btn tbc-btn--xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingColIdx(editingColIdx === idx ? null : idx);
                          }}
                        >
                          {col.useDefault !== false
                            ? t("默认", "Default")
                            : `${eff.type}${eff.unimportant ? "·次要" : ""}`}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {unmappedLeft.length > 0 || unmappedRight.length > 0 ? (
            <div className="tbc-unmapped-bar">
              {unmappedLeft.length > 0 ? (
                <div className="tbc-unmapped-group">
                  <span>{t("未映射左列：", "Unmapped Left:")}</span>
                  {unmappedLeft.map((item) => (
                    <button
                      key={`ul_${item.idx}`}
                      type="button"
                      className="tbc-btn tbc-btn--xs"
                      onClick={() =>
                        setDraftColumns((prev) => [
                          ...prev,
                          {
                            id: `col_${Date.now()}_${item.idx}`,
                            name: "",
                            leftColIndex: item.idx,
                            rightColIndex: null,
                            isKey: false,
                            keyDirection: "asc",
                            visible: true,
                            width: 148,
                            useDefault: true,
                            handling: { ...DEFAULT_COLUMN_HANDLING },
                          },
                        ])
                      }
                    >
                      <Plus size={11} /> L{item.idx + 1}: {item.name}
                    </button>
                  ))}
                </div>
              ) : null}
              {unmappedRight.length > 0 ? (
                <div className="tbc-unmapped-group">
                  <span>{t("未映射右列：", "Unmapped Right:")}</span>
                  {unmappedRight.map((item) => (
                    <button
                      key={`ur_${item.idx}`}
                      type="button"
                      className="tbc-btn tbc-btn--xs"
                      onClick={() =>
                        setDraftColumns((prev) => [
                          ...prev,
                          {
                            id: `col_${Date.now()}_${item.idx}`,
                            name: "",
                            leftColIndex: null,
                            rightColIndex: item.idx,
                            isKey: false,
                            keyDirection: "asc",
                            visible: true,
                            width: 148,
                            useDefault: true,
                            handling: { ...DEFAULT_COLUMN_HANDLING },
                          },
                        ])
                      }
                    >
                      <Plus size={11} /> R{item.idx + 1}: {item.name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {editingColIdx === "default" ? (
            <ColumnHandlingEditor
              title={t("全局默认列比较规则", "Default Column Handling")}
              handling={draftSettings.defaultHandling}
              useDefault={false}
              allowUseDefault={false}
              onChangeHandling={(h) =>
                setDraftSettings((prev) => ({ ...prev, defaultHandling: h }))
              }
              language={language}
            />
          ) : typeof editingColIdx === "number" && draftColumns[editingColIdx] ? (
            <ColumnHandlingEditor
              title={t(
                `编辑第 ${editingColIdx + 1} 列规则：${getColumnDisplayName(
                  draftColumns[editingColIdx],
                  leftHeaders,
                  rightHeaders,
                )}`,
                `Edit Column #${editingColIdx + 1}: ${getColumnDisplayName(
                  draftColumns[editingColIdx],
                  leftHeaders,
                  rightHeaders,
                )}`,
              )}
              handling={
                draftColumns[editingColIdx].useDefault !== false
                  ? draftSettings.defaultHandling
                  : draftColumns[editingColIdx].handling
              }
              useDefault={draftColumns[editingColIdx].useDefault !== false}
              columnName={draftColumns[editingColIdx].name}
              onChangeColumnName={(val) =>
                setDraftColumns((prev) =>
                  prev.map((c, i) => (i === editingColIdx ? { ...c, name: val } : c)),
                )
              }
              isKey={draftColumns[editingColIdx].isKey}
              onChangeIsKey={(val) =>
                setDraftColumns((prev) =>
                  prev.map((c, i) => (i === editingColIdx ? { ...c, isKey: val } : c)),
                )
              }
              keyDirection={draftColumns[editingColIdx].keyDirection}
              onChangeKeyDirection={(val) =>
                setDraftColumns((prev) =>
                  prev.map((c, i) => (i === editingColIdx ? { ...c, keyDirection: val } : c)),
                )
              }
              onChangeUseDefault={(val) =>
                setDraftColumns((prev) =>
                  prev.map((c, i) =>
                    i === editingColIdx
                      ? {
                          ...c,
                          useDefault: val,
                          handling: val
                            ? { ...draftSettings.defaultHandling }
                            : { ...c.handling },
                        }
                      : c,
                  ),
                )
              }
              onChangeHandling={(h) =>
                setDraftColumns((prev) =>
                  prev.map((c, i) =>
                    i === editingColIdx ? { ...c, handling: h } : c,
                  ),
                )
              }
              language={language}
            />
          ) : null}
        </div>
      ) : null}

      {tab === "alignment" ? (
        <div className="tbc-tab-pane">
          <div className="tbc-radio-list">
            {[
              [
                "sorted",
                t("按主键排序归并对齐（默认）", "Sorted key alignment (Default)"),
                t("先根据主键列类型与升降序分别排序，再归并对齐同主键行；忽略原始行序差异。", "Sorts rows by key columns before aligning matching keys."),
              ],
              [
                "standard",
                t("保持原顺序：标准前瞻对齐 (Standard)", "Unsorted: Standard lookahead alignment"),
                t("保留原始行序，在局部前瞻窗口内寻找匹配主键锚点。", "Preserves original order using bounded lookahead."),
              ],
              [
                "myers",
                t("保持原顺序：Myers O(ND) 最短编辑对齐", "Unsorted: Myers O(ND) alignment"),
                t("使用 LCS 算法求全局最小插入/删除序列，适合含重复主键的行序列。", "Global LCS alignment via Myers algorithm."),
              ],
              [
                "patience",
                t("保持原顺序：Patience Diff 唯一锚点对齐", "Unsorted: Patience Diff alignment"),
                t("优先锁定双侧唯一主键的递增锚点再对齐区间，减少大段错位。", "Locks unique key anchors via LIS before aligning gaps."),
              ],
              [
                "unaligned",
                t("不对齐（按行号 1 对 1 逐行比较）", "Unaligned (Row-by-row positional)"),
                t("直接按第 1 行对第 1 行、第 2 行对第 2 行对比。", "Compares row N directly against row N."),
              ],
            ].map(([val, label, hint]) => (
              <label key={val} className="tbc-radio-card">
                <input
                  type="radio"
                  name="alignmentMode"
                  checked={draftSettings.alignmentMode === val}
                  onChange={() =>
                    setDraftSettings((prev) => ({ ...prev, alignmentMode: val }))
                  }
                />
                <span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </div>

          {draftSettings.alignmentMode !== "sorted" &&
          draftSettings.alignmentMode !== "unaligned" ? (
            <label className="tbc-check" style={{ marginTop: 12 }}>
              <input
                type="checkbox"
                checked={Boolean(draftSettings.closenessMatching)}
                onChange={(e) =>
                  setDraftSettings((prev) => ({
                    ...prev,
                    closenessMatching: e.target.checked,
                  }))
                }
              />
              <span>
                {t(
                  "启用相近行配对（在未匹配区块内按其余列相似度尝试配对修改行）",
                  "Use closeness matching for remaining mismatched blocks",
                )}
              </span>
            </label>
          ) : null}
        </div>
      ) : null}

      {tab === "formats" ? (
        <div className="tbc-tab-pane tbc-formats-two-col">
          {renderFormatPane("left")}
          {renderFormatPane("right")}
        </div>
      ) : null}

      {tab === "regional" ? (
        <div className="tbc-tab-pane">
          <div className="tbc-handling-card">
            <div className="tbc-handling-card__head">
              {t("数值解析区域符号", "Regional Numeric Separators")}
            </div>
            <div className="tbc-field-two">
              <label className="tbc-field">
                <span>{t("小数点符号", "Decimal Separator")}</span>
                <select
                  value={draftSettings.regional?.decimalSeparator || "."}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      regional: {
                        ...(prev.regional || DEFAULT_REGIONAL_SETTINGS),
                        decimalSeparator: e.target.value,
                      },
                    }))
                  }
                >
                  <option value=".">{t("点号 (.) — 如 1,234.56", "Period (.) — 1,234.56")}</option>
                  <option value=",">{t("逗号 (,) — 如 1.234,56", "Comma (,) — 1.234,56")}</option>
                </select>
              </label>

              <label className="tbc-field">
                <span>{t("千位分隔符", "Thousands Separator")}</span>
                <select
                  value={draftSettings.regional?.thousandsSeparator ?? ","}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      regional: {
                        ...(prev.regional || DEFAULT_REGIONAL_SETTINGS),
                        thousandsSeparator: e.target.value,
                      },
                    }))
                  }
                >
                  <option value=",">{t("逗号 (,)", "Comma (,)")}</option>
                  <option value=".">{t("点号 (.)", "Period (.)")}</option>
                  <option value=" ">{t("空格 ( )", "Space ( )")}</option>
                  <option value="">{t("无千位分隔符", "None")}</option>
                </select>
              </label>
            </div>
          </div>
        </div>
      ) : null}

      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn" onClick={onClose}>
          {t("取消", "Cancel")}
        </button>
        <button
          type="button"
          className="tbc-btn tbc-btn--primary"
          onClick={() => {
            onApplyAll({
              columns: draftColumns,
              settings: draftSettings,
              formats: draftFormats,
            });
            onClose();
          }}
        >
          <Check size={14} /> {t("应用设置并重新比较", "Apply & Recompare")}
        </button>
      </footer>
    </TableDialog>
  );
}

export function PasteDataDialog({ side, onImport, onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [text, setText] = useState("");
  const [delimiter, setDelimiter] = useState("");
  const [formatType, setFormatType] = useState("delimited");
  const [fixedWidths, setFixedWidths] = useState("");

  return (
    <TableDialog
      title={
        side === "left"
          ? t("粘贴左侧表格数据", "Paste Left Table Data")
          : t("粘贴右侧表格数据", "Paste Right Table Data")
      }
      onClose={onClose}
      size="md"
    >
      <div className="tbc-handling-grid">
        <div className="tbc-field-two">
          <label className="tbc-field">
            <span>{t("格式类型", "Format")}</span>
            <select value={formatType} onChange={(e) => setFormatType(e.target.value)}>
              <option value="delimited">{t("CSV / TSV / 表格文本", "CSV / TSV / Delimited")}</option>
              <option value="fixed">{t("固定宽度列", "Fixed Width")}</option>
            </select>
          </label>
          {formatType === "delimited" ? (
            <label className="tbc-field">
              <span>{t("分隔符", "Delimiter")}</span>
              <select value={delimiter} onChange={(e) => setDelimiter(e.target.value)}>
                <option value="">{t("自动检测", "Auto-detect")}</option>
                <option value=",">{t("逗号 (,)", "Comma (,)")}</option>
                <option value={"\t"}>{t("制表符 (Tab / Excel 复制)", "Tab (Excel copy)")}</option>
                <option value=";">{t("分号 (;)", "Semicolon (;)")}</option>
                <option value="|">{t("竖线 (|)", "Pipe (|)")}</option>
              </select>
            </label>
          ) : (
            <label className="tbc-field">
              <span>{t("列宽（分号分隔，留空自动推断）", "Widths (optional)")}</span>
              <input
                type="text"
                placeholder="10;15;8"
                value={fixedWidths}
                onChange={(e) => setFixedWidths(e.target.value)}
              />
            </label>
          )}
        </div>

        <label className="tbc-field">
          <span>{t("粘贴 CSV、TSV、Excel 选区或 HTML <table> 内容：", "Paste CSV, TSV, Excel range or HTML <table>:")}</span>
          <textarea
            rows={10}
            className="tbc-paste-textarea"
            placeholder={t(
              "例如：\nSKU,商品名称,库存,单价\nA-1001,鼠标,120,29.9",
              "e.g.\nSKU,Product,Stock,Price\nA-1001,Mouse,120,29.9",
            )}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>

      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn" onClick={onClose}>
          {t("取消", "Cancel")}
        </button>
        <button
          type="button"
          className="tbc-btn tbc-btn--primary"
          disabled={!text.trim()}
          onClick={() => {
            onImport(side, text, { formatType, delimiter, fixedWidths });
            onClose();
          }}
        >
          <Check size={14} /> {t("导入并比较", "Import")}
        </button>
      </footer>
    </TableDialog>
  );
}

export function FindGoToDialog({
  initialTab = "find",
  totalVisibleRows,
  columnsCount,
  onFindStep,
  onGoTo,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [findResultMsg, setFindResultMsg] = useState("");

  const [rowMode, setRowMode] = useState("aligned"); // "aligned" | "left" | "right"
  const [rowNumber, setRowNumber] = useState("1");
  const [colNumber, setColNumber] = useState("1");

  return (
    <TableDialog title={t("查找与转到", "Find & Go To")} onClose={onClose} size="sm">
      <div className="tbc-tabs">
        <button
          type="button"
          className={`tbc-tab ${tab === "find" ? "is-active" : ""}`}
          onClick={() => setTab("find")}
        >
          {t("查找文本", "Find")}
        </button>
        <button
          type="button"
          className={`tbc-tab ${tab === "goto" ? "is-active" : ""}`}
          onClick={() => setTab("goto")}
        >
          {t("转到行列", "Go To")}
        </button>
      </div>

      {tab === "find" ? (
        <div className="tbc-handling-grid">
          <label className="tbc-field">
            <span>{t("查找内容", "Search text")}</span>
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query) {
                  const res = onFindStep(query, {
                    direction: e.shiftKey ? -1 : 1,
                    matchCase,
                    useRegex,
                  });
                  setFindResultMsg(res);
                }
              }}
            />
          </label>
          <div className="tbc-field-two">
            <label className="tbc-check">
              <input
                type="checkbox"
                checked={matchCase}
                onChange={(e) => setMatchCase(e.target.checked)}
              />
              <span>{t("区分大小写", "Match case")}</span>
            </label>
            <label className="tbc-check">
              <input
                type="checkbox"
                checked={useRegex}
                onChange={(e) => setUseRegex(e.target.checked)}
              />
              <span>{t("正则表达式", "Regular expression")}</span>
            </label>
          </div>
          {findResultMsg ? <div className="tbc-muted-note">{findResultMsg}</div> : null}
          <footer className="tbc-dialog__footer">
            <button
              type="button"
              className="tbc-btn"
              disabled={!query}
              onClick={() =>
                setFindResultMsg(onFindStep(query, { direction: -1, matchCase, useRegex }))
              }
            >
              {t("上一个", "Find Previous")}
            </button>
            <button
              type="button"
              className="tbc-btn tbc-btn--primary"
              disabled={!query}
              onClick={() =>
                setFindResultMsg(onFindStep(query, { direction: 1, matchCase, useRegex }))
              }
            >
              {t("下一个", "Find Next")}
            </button>
          </footer>
        </div>
      ) : (
        <div className="tbc-handling-grid">
          <label className="tbc-field">
            <span>{t("行号基准", "Row reference")}</span>
            <select value={rowMode} onChange={(e) => setRowMode(e.target.value)}>
              <option value="aligned">
                {t(`当前可见对齐行 (1–${totalVisibleRows})`, `Visible aligned row (1–${totalVisibleRows})`)}
              </option>
              <option value="left">{t("左侧原始文件行号", "Left physical row #")}</option>
              <option value="right">{t("右侧原始文件行号", "Right physical row #")}</option>
            </select>
          </label>
          <div className="tbc-field-two">
            <label className="tbc-field">
              <span>{t("目标行号", "Row #")}</span>
              <input
                type="number"
                min="1"
                value={rowNumber}
                onChange={(e) => setRowNumber(e.target.value)}
              />
            </label>
            <label className="tbc-field">
              <span>{t(`目标列 (1–${columnsCount})`, `Column (1–${columnsCount})`)}</span>
              <input
                type="number"
                min="1"
                max={Math.max(1, columnsCount)}
                value={colNumber}
                onChange={(e) => setColNumber(e.target.value)}
              />
            </label>
          </div>
          <footer className="tbc-dialog__footer">
            <button type="button" className="tbc-btn" onClick={onClose}>
              {t("取消", "Cancel")}
            </button>
            <button
              type="button"
              className="tbc-btn tbc-btn--primary"
              onClick={() => {
                onGoTo({
                  rowMode,
                  rowNumber: Math.max(1, parseInt(rowNumber, 10) || 1),
                  colNumber: Math.max(1, parseInt(colNumber, 10) || 1),
                });
                onClose();
              }}
            >
              {t("跳转", "Go To")}
            </button>
          </footer>
        </div>
      )}
    </TableDialog>
  );
}

export function StatsDialog({
  stats,
  columns,
  leftTable,
  rightTable,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const leftHeaders = getTableHeaders(leftTable);
  const rightHeaders = getTableHeaders(rightTable);
  const total = Math.max(1, stats.totalRows);

  return (
    <TableDialog title={t("表格对比统计信息", "Table Comparison Statistics")} onClose={onClose} size="md">
      <div className="tbc-stats-cards">
        <div className="tbc-stat-card">
          <span>{t("对齐总行数", "Aligned Rows")}</span>
          <strong>{stats.totalRows}</strong>
        </div>
        <div className="tbc-stat-card is-diff">
          <span>{t("重要差异行", "Different")}</span>
          <strong>{stats.diffCount}</strong>
        </div>
        <div className="tbc-stat-card is-minor">
          <span>{t("次要差异行", "Minor")}</span>
          <strong>{stats.minorCount}</strong>
        </div>
        <div className="tbc-stat-card is-left">
          <span>{t("仅左侧行", "Left Only")}</span>
          <strong>{stats.leftOnlyCount}</strong>
        </div>
        <div className="tbc-stat-card is-right">
          <span>{t("仅右侧行", "Right Only")}</span>
          <strong>{stats.rightOnlyCount}</strong>
        </div>
        <div className="tbc-stat-card is-same">
          <span>{t("完全/规则相同", "Same")}</span>
          <strong>{stats.sameCount}</strong>
        </div>
      </div>

      <h3 className="tbc-subhead">{t("逐列差异分布", "Per-Column Breakdown")}</h3>
      <div className="tbc-col-stats-list">
        {columns.map((col, idx) => {
          const name = getColumnDisplayName(col, leftHeaders, rightHeaders);
          const d = stats.columnDiffCounts?.[idx] || 0;
          const m = stats.columnMinorCounts?.[idx] || 0;
          const pct = Math.min(100, Math.round(((d + m) / total) * 100));
          return (
            <div key={col.id} className="tbc-col-stat-row">
              <div className="tbc-col-stat-row__name">
                {name}
                <small> ({stats.resolvedTypes?.[idx] || "text"})</small>
              </div>
              <div className="tbc-col-stat-bar">
                <div className="tbc-col-stat-bar__fill" style={{ width: `${pct}%` }} />
              </div>
              <div className="tbc-col-stat-nums">
                {t(`差异 ${d} / 次要 ${m}`, `Diff ${d} / Minor ${m}`)}
              </div>
            </div>
          );
        })}
      </div>

      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn tbc-btn--primary" onClick={onClose}>
          {t("关闭", "Close")}
        </button>
      </footer>
    </TableDialog>
  );
}

export function ReportDialog({
  leftTable,
  rightTable,
  columns,
  rows,
  stats,
  onCopy,
  onDownload,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [format, setFormat] = useState("html");
  const [scope, setScope] = useState("diff");

  const content = useMemo(
    () =>
      buildTableCompareReport({
        leftTable,
        rightTable,
        columns,
        rows,
        stats,
        format,
        scope,
        language,
      }),
    [leftTable, rightTable, columns, rows, stats, format, scope, language],
  );

  const ext = format === "html" ? "html" : format === "csv" ? "csv" : "json";
  const mime =
    format === "html"
      ? "text/html;charset=utf-8"
      : format === "csv"
        ? "text/csv;charset=utf-8"
        : "application/json;charset=utf-8";

  return (
    <TableDialog title={t("导出表格对比报告", "Export Comparison Report")} onClose={onClose} size="lg">
      <div className="tbc-field-two">
        <label className="tbc-field">
          <span>{t("报告格式", "Format")}</span>
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            <option value="html">{t("HTML 网页报告（带语义配色）", "HTML Report (Styled)")}</option>
            <option value="csv">{t("CSV 结构化差异表", "CSV Side-by-Side")}</option>
            <option value="json">{t("JSON 数据报告", "JSON Report")}</option>
          </select>
        </label>
        <label className="tbc-field">
          <span>{t("包含行范围", "Row Scope")}</span>
          <select value={scope} onChange={(e) => setScope(e.target.value)}>
            <option value="diff">{t("仅差异与单侧行", "Differences only")}</option>
            <option value="all">{t("全部对齐行", "All aligned rows")}</option>
            <option value="same">{t("仅相同行", "Same rows only")}</option>
          </select>
        </label>
      </div>

      <pre className="tbc-report-preview">{content.slice(0, 12000)}</pre>

      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn" onClick={() => onCopy(content)}>
          <Copy size={14} /> {t("复制内容", "Copy")}
        </button>
        <button
          type="button"
          className="tbc-btn tbc-btn--primary"
          onClick={() => onDownload(content, `table-compare-report.${ext}`, mime)}
        >
          <Download size={14} /> {t(`下载 .${ext}`, `Download .${ext}`)}
        </button>
      </footer>
    </TableDialog>
  );
}

export function SessionsDialog({
  sessions,
  defaultTitle,
  canSaveCurrent,
  onSaveSession,
  onRestoreSession,
  onDeleteSession,
  onExportCurrentSession,
  onImportSessionFile,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [title, setTitle] = useState(defaultTitle);
  const importRef = useRef(null);

  return (
    <TableDialog title={t("比较记录管理", "Comparison Records")} onClose={onClose} size="md">
      <div className="tbc-session-save-box">
        <input
          type="text"
          value={title}
          placeholder={t("输入记录名称…", "Record name...")}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          type="button"
          className="tbc-btn tbc-btn--primary"
          disabled={!canSaveCurrent}
          onClick={() => onSaveSession(title)}
        >
          {t("保存当前比较到浏览器", "Save to Browser")}
        </button>
      </div>
      <p className="tbc-muted-note">
        {t(
          "仅在您主动点击保存时才会存储表格数据与列规则；刷新页面不会自动保留未保存的表格。",
          "Tables and rules are only stored in this browser when you explicitly save a record.",
        )}
      </p>

      <div className="tbc-session-actions-row">
        <button
          type="button"
          className="tbc-btn"
          disabled={!canSaveCurrent}
          onClick={onExportCurrentSession}
        >
          <Download size={13} /> {t("导出记录 (.uttbl.json)", "Export (.uttbl.json)")}
        </button>
        <button
          type="button"
          className="tbc-btn"
          onClick={() => importRef.current?.click()}
        >
          <Upload size={13} /> {t("导入记录文件", "Import File")}
        </button>
        <input
          ref={importRef}
          type="file"
          accept=".json,.uttbl.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportSessionFile(file);
            e.target.value = "";
          }}
        />
      </div>

      <div className="tbc-session-list">
        {sessions.length === 0 ? (
          <div className="tbc-empty-list">
            {t("暂无已保存的比较记录。", "No saved comparison records yet.")}
          </div>
        ) : (
          sessions.map((item) => (
            <div key={item.id} className="tbc-session-item">
              <div>
                <strong>{item.title}</strong>
                <small>
                  {new Date(item.savedAt).toLocaleString()} · {item.leftName} ↔ {item.rightName}
                </small>
              </div>
              <div className="tbc-session-item__btns">
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs tbc-btn--primary"
                  onClick={() => {
                    onRestoreSession(item.id);
                    onClose();
                  }}
                >
                  {t("恢复", "Restore")}
                </button>
                <button
                  type="button"
                  className="tbc-btn tbc-btn--xs"
                  onClick={() => onDeleteSession(item.id)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </TableDialog>
  );
}

export function HelpDialog({ onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);

  return (
    <TableDialog title={t("使用帮助", "Table Compare Help")} onClose={onClose} size="md">
      <div className="tbc-help">
        <details open>
          <summary>{t("1. 开始对比与导入文件", "1. Loading & Importing Tables")}</summary>
          <ul>
            <li>
              {t(
                "支持拖放或点击打开 CSV、TSV、TXT（定宽/分隔符）、Excel（.xlsx/.xls/.ods）与 HTML 表格文件，也可直接从 Excel/网页粘贴数据。",
                "Open or drop CSV, TSV, TXT (delimited or fixed-width), Excel (.xlsx/.xls/.ods), or HTML tables, or paste directly from Excel.",
              )}
            </li>
            <li>
              {t(
                "Excel/ODS 多工作表文件可在两侧文件栏下拉切换任意 Sheet；旧版 GBK/GB18030/Big5 CSV 可切换编码实时重解码。",
                "Switch worksheets on multi-sheet workbooks directly from the file bar; choose legacy encodings (GBK/GB18030/Big5) when needed.",
              )}
            </li>
          </ul>
        </details>

        <details>
          <summary>{t("2. 主键对齐、列映射与容差规则", "2. Key Alignment, Column Mapping & Tolerances")}</summary>
          <ul>
            <li>
              {t(
                "默认以第 1 列为主键按类型排序后归并对齐（相同主键自动配对）。点击「列与规则」或双击任意表头，可组合多个主键列、按表头名自动匹配列顺序、调整数值/日期容差、忽略大小写与空白，或将备注列标为次要列。",
                "Rows are sorted and aligned by key column(s) by default. Click Columns & Rules or double-click any header to set composite keys, match columns by header name, set numeric/date tolerances, or mark unimportant columns.",
              )}
            </li>
            <li>
              {t(
                "红色表示重要差异，蓝色表示次要差异（容差内、大小写/空白规则等价或次要列），蓝底/琥珀底表示仅左/仅右独有行。",
                "Red highlights important differences, blue indicates minor differences (tolerances, case/whitespace rules, or unimportant columns), and blue/amber marks single-side rows.",
              )}
            </li>
          </ul>
        </details>

        <details>
          <summary>{t("3. 编辑、双向协调与导出", "3. Editing, Syncing & Exporting")}</summary>
          <ul>
            <li>
              {t(
                "双击任意单元格可原地修改，支持完整的撤销/重做（Ctrl/Cmd+Z）；点击行右侧箭头或工具栏按钮可将差异行或单侧新增行复制到另一侧。",
                "Double-click any cell to edit in place with full Undo/Redo. Use row arrows or toolbar buttons to copy rows to the opposite side.",
              )}
            </li>
            <li>
              {t(
                "支持保存为 CSV/TSV 或 .xlsx，也可导出带颜色高亮的 HTML、CSV、JSON 对比报告。所有运算均在本地浏览器完成。",
                "Save edited tables back to CSV/TSV or .xlsx, or export styled HTML/CSV/JSON reports. All processing stays locally in your browser.",
              )}
            </li>
          </ul>
        </details>
      </div>
      <footer className="tbc-dialog__footer">
        <button type="button" className="tbc-btn tbc-btn--primary" onClick={onClose}>
          {t("知道了", "Got it")}
        </button>
      </footer>
    </TableDialog>
  );
}
