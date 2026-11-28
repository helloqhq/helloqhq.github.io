import { useEffect, useRef, useState } from "react";
import { X, Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { comparisonError } from "../lib/text-compare-messages";
import {
  createTextDocument,
  serializeCompareSession,
} from "../lib/text-compare-files";

export function CompareDialog({ title, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`tc-dialog ${wide ? "tc-dialog--wide" : ""}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close / 关闭">
          <X size={18} />
        </button>
      </header>
      <div className="tc-dialog__body">{children}</div>
    </dialog>
  );
}

export function Check({ checked, onChange, children }) {
  return (
    <label className="tc-check">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

export function RulesDialog({
  rules,
  onApply,
  onClose,
  language,
  formats,
  onFormats,
}) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const [draft, setDraft] = useState(() => structuredClone(rules));
  const [tab, setTab] = useState("importance");
  const [error, setError] = useState("");
  const set = (key, value) => setDraft((old) => ({ ...old, [key]: value }));
  const [formatList, setFormatList] = useState(() => structuredClone(formats));
  const tabs = [
    ["importance", t("重要性", "Importance")],
    ["alignment", t("对齐", "Alignment")],
    ["replacements", t("替换", "Replacements")],
    ["grammar", t("语法与格式", "Grammar & formats")],
  ];
  function apply() {
    try {
      for (const item of [
        ...(draft.grammar || []),
        ...(draft.unimportant || []),
      ])
        new RegExp(item.pattern, item.flags || "g");
      for (const item of draft.replacements || [])
        if (item.regex) {
          new RegExp(item.left, item.flags || "g");
          new RegExp(item.right, item.flags || "g");
        }
      for (const item of draft.columns || [])
        if (item.from < 1 || item.to < item.from)
          throw Error(
            t(
              "列范围应从 1 开始，结束列不能小于开始列。",
              "Column ranges start at 1; end must follow start.",
            ),
          );
      serializeCompareSession({
        left: createTextDocument(),
        right: createTextDocument(),
        rules: draft,
        formats: formatList,
      });
      onFormats(formatList);
      onApply(draft);
      onClose();
    } catch (e) {
      setError(comparisonError(e, language));
    }
  }
  function updateItem(key, index, field, value) {
    set(
      key,
      (draft[key] || []).map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  }
  return (
    <CompareDialog
      wide
      title={t("比较规则与格式", "Comparison rules & formats")}
      onClose={onClose}
    >
      <div className="tc-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            role="tab"
            aria-selected={tab === id}
            key={id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "importance" && (
        <div className="tc-settings-grid">
          <fieldset>
            <legend>{t("重要的文本元素", "Important text elements")}</legend>
            {[
              ["leadingWhitespace", "行首空白", "Leading whitespace"],
              ["embeddedWhitespace", "行内空白", "Embedded whitespace"],
              ["trailingWhitespace", "行尾空白", "Trailing whitespace"],
              ["caseSensitive", "区分大小写", "Character case"],
              [
                "orphanImportant",
                "孤立行始终重要",
                "Orphan lines are always important",
              ],
              ["compareEndings", "比较换行符", "Compare line endings"],
            ].map(([key, zh, en]) => (
              <Check
                key={key}
                checked={draft[key]}
                onChange={(v) => set(key, v)}
              >
                {t(zh, en)}
              </Check>
            ))}
          </fieldset>
          <fieldset>
            <legend>{t("次要内容", "Unimportant content")}</legend>
            <Check
              checked={draft.ignoreComments}
              onChange={(v) => set("ignoreComments", v)}
            >
              {t("注释", "Comments")}
            </Check>
            <Check
              checked={draft.ignoreStrings}
              onChange={(v) => set("ignoreStrings", v)}
            >
              {t("字符串", "Strings")}
            </Check>
            <label>
              {t("注释语法", "Comment syntax")}
              <select
                value={draft.commentStyle || "auto"}
                onChange={(e) => set("commentStyle", e.target.value)}
              >
                {["auto", "c", "sql", "hash", "html", "none"].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            <p className="tc-hint">
              {t(
                "规则只影响差异判定，不改写原文。红色为重要差异，蓝色为次要差异。",
                "Rules classify differences without changing text. Red means important; blue means unimportant.",
              )}
            </p>
            {(draft.unimportant || []).map((item, i) => (
              <div className="tc-rule-row" key={i}>
                <input
                  aria-label={t("次要内容正则", "Unimportant pattern")}
                  value={item.pattern}
                  onChange={(e) =>
                    updateItem("unimportant", i, "pattern", e.target.value)
                  }
                />
                <button
                  aria-label={t("删除规则", "Delete rule")}
                  onClick={() =>
                    set(
                      "unimportant",
                      draft.unimportant.filter((_, j) => i !== j),
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button
              className="tc-small-action"
              onClick={() =>
                set("unimportant", [
                  ...(draft.unimportant || []),
                  { pattern: "", flags: "g" },
                ])
              }
            >
              <Plus size={14} />
              {t("添加次要内容正则", "Add unimportant pattern")}
            </button>
          </fieldset>
        </div>
      )}
      {tab === "alignment" && (
        <div className="tc-form-stack">
          <label>
            {t("对齐算法", "Alignment algorithm")}
            <select
              value={draft.algorithm}
              onChange={(e) => set("algorithm", e.target.value)}
            >
              <option value="standard">
                {t(
                  "标准对齐（含相似行匹配）",
                  "Standard (similarity matching)",
                )}
              </option>
              <option value="myers">Myers O(ND)</option>
              <option value="patience">Patience Diff</option>
              <option value="none">
                {t("不对齐（按行位置比较）", "Unaligned (by line position)")}
              </option>
            </select>
          </label>
          <Check
            checked={draft.neverAlign}
            onChange={(v) => set("neverAlign", v)}
          >
            {t("不对齐不同的行", "Never align differences")}
          </Check>
          <Check
            checked={draft.independentLines}
            onChange={(v) => set("independentLines", v)}
          >
            {t("每行是独立记录", "Lines are independent records")}
          </Check>
          <label>
            {t("错位容差（行）", "Skew tolerance (lines)")}
            <input
              type="number"
              min="1"
              max="100000"
              value={draft.skewTolerance}
              onChange={(e) =>
                set("skewTolerance", Math.max(1, Number(e.target.value)))
              }
            />
          </label>
          <label>
            {t("相似度阈值（0–1）", "Similarity threshold (0–1)")}
            <input
              type="number"
              min="0"
              max="1"
              step="0.05"
              value={draft.closeness}
              onChange={(e) =>
                set(
                  "closeness",
                  Math.max(0, Math.min(1, Number(e.target.value))),
                )
              }
            />
          </label>
          <Check
            checked={Boolean(draft.columns)}
            onChange={(v) =>
              set("columns", v ? [{ from: 1, to: 80, important: true }] : null)
            }
          >
            {t("按列比较", "Column-based comparison")}
          </Check>
          {(draft.columns || []).map((column, i) => (
            <div className="tc-rule-row" key={i}>
              <label>
                {t("开始列", "First column")}
                <input
                  type="number"
                  min="1"
                  value={column.from}
                  onChange={(e) =>
                    updateItem("columns", i, "from", Number(e.target.value))
                  }
                />
              </label>
              <label>
                {t("结束列", "Last column")}
                <input
                  type="number"
                  min="1"
                  value={column.to}
                  onChange={(e) =>
                    updateItem("columns", i, "to", Number(e.target.value))
                  }
                />
              </label>
              <Check
                checked={column.important}
                onChange={(v) => updateItem("columns", i, "important", v)}
              >
                {t("重要", "Important")}
              </Check>
              <button
                onClick={() =>
                  set(
                    "columns",
                    draft.columns.filter((_, j) => i !== j),
                  )
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {draft.columns && (
            <button
              className="tc-small-action"
              onClick={() =>
                set("columns", [
                  ...draft.columns,
                  { from: 1, to: 80, important: true },
                ])
              }
            >
              <Plus size={14} />
              {t("添加列范围", "Add column range")}
            </button>
          )}
        </div>
      )}
      {tab === "replacements" && (
        <div className="tc-form-stack">
          <p className="tc-hint">
            {t(
              "将左右对应文本的变化判定为次要差异；不会执行查找替换。",
              "Treat matching left/right substitutions as unimportant. This does not edit either file.",
            )}
          </p>
          {(draft.replacements || []).map((item, i) => (
            <fieldset key={i}>
              <legend>
                {t("替换规则", "Replacement")} {i + 1}
              </legend>
              <div className="tc-rule-row">
                <input
                  aria-label={t("左侧匹配", "Left match")}
                  placeholder={t("左侧文本", "Left text")}
                  value={item.left}
                  onChange={(e) =>
                    updateItem("replacements", i, "left", e.target.value)
                  }
                />
                <span>→</span>
                <input
                  aria-label={t("右侧匹配", "Right match")}
                  placeholder={t("右侧文本", "Right text")}
                  value={item.right}
                  onChange={(e) =>
                    updateItem("replacements", i, "right", e.target.value)
                  }
                />
                <button
                  aria-label={t("删除替换规则", "Delete replacement")}
                  onClick={() =>
                    set(
                      "replacements",
                      draft.replacements.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <Check
                checked={item.regex}
                onChange={(v) => updateItem("replacements", i, "regex", v)}
              >
                {t("正则表达式", "Regular expression")}
              </Check>
            </fieldset>
          ))}
          <button
            className="tc-small-action"
            onClick={() =>
              set("replacements", [
                ...(draft.replacements || []),
                { left: "", right: "", regex: false, flags: "g" },
              ])
            }
          >
            <Plus size={14} />
            {t("添加替换规则", "Add replacement")}
          </button>
        </div>
      )}
      {tab === "grammar" && (
        <div className="tc-form-stack">
          <p className="tc-hint">
            {t(
              "按优先级定义语法元素；勾选的重要元素参与比较。文件格式按扩展名匹配，控制语法高亮和 Tab。",
              "Grammar items are ordered by priority. Important elements participate in comparison. File masks select syntax and tab settings.",
            )}
          </p>
          {(draft.grammar || []).map((item, i) => (
            <div className="tc-rule-row" key={i}>
              <input
                aria-label={t("语法名称", "Grammar name")}
                value={item.name || ""}
                onChange={(e) =>
                  updateItem("grammar", i, "name", e.target.value)
                }
              />
              <input
                aria-label={t("语法正则", "Grammar pattern")}
                value={item.pattern}
                onChange={(e) =>
                  updateItem("grammar", i, "pattern", e.target.value)
                }
              />
              <input
                aria-label={t("语法正则标记", "Grammar regex flags")}
                className="tc-flags"
                placeholder="gims"
                value={item.flags || ""}
                onChange={(e) =>
                  updateItem("grammar", i, "flags", e.target.value)
                }
              />
              <button
                aria-label={t("提高语法优先级", "Move grammar up")}
                disabled={i === 0}
                onClick={() => {
                  const next = [...draft.grammar];
                  [next[i - 1], next[i]] = [next[i], next[i - 1]];
                  set("grammar", next);
                }}
              >
                <ArrowUp size={13} />
              </button>
              <button
                aria-label={t("降低语法优先级", "Move grammar down")}
                disabled={i === draft.grammar.length - 1}
                onClick={() => {
                  const next = [...draft.grammar];
                  [next[i], next[i + 1]] = [next[i + 1], next[i]];
                  set("grammar", next);
                }}
              >
                <ArrowDown size={13} />
              </button>
              <Check
                checked={item.important}
                onChange={(v) => updateItem("grammar", i, "important", v)}
              >
                {t("重要", "Important")}
              </Check>
              <button
                onClick={() =>
                  set(
                    "grammar",
                    draft.grammar.filter((_, j) => j !== i),
                  )
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            className="tc-small-action"
            onClick={() =>
              set("grammar", [
                ...(draft.grammar || []),
                { name: "", pattern: "", flags: "g", important: false },
              ])
            }
          >
            <Plus size={14} />
            {t("添加语法元素", "Add grammar element")}
          </button>
          <hr />
          {formatList.map((item, i) => (
            <div className="tc-rule-row" key={i}>
              <input
                aria-label={t("格式名称", "Format name")}
                value={item.name || ""}
                onChange={(e) =>
                  setFormatList((old) =>
                    old.map((v, j) =>
                      j === i ? { ...v, name: e.target.value } : v,
                    ),
                  )
                }
              />
              <input
                aria-label={t("扩展名匹配", "File masks")}
                value={item.mask}
                onChange={(e) =>
                  setFormatList((old) =>
                    old.map((v, j) =>
                      j === i ? { ...v, mask: e.target.value } : v,
                    ),
                  )
                }
              />
              <select
                aria-label={t("格式语法", "Format syntax")}
                value={item.syntax}
                onChange={(e) =>
                  setFormatList((old) =>
                    old.map((v, j) =>
                      j === i ? { ...v, syntax: e.target.value } : v,
                    ),
                  )
                }
              >
                {[
                  "text",
                  "javascript",
                  "typescript",
                  "python",
                  "json",
                  "html",
                  "css",
                  "xml",
                  "sql",
                  "php",
                  "markdown",
                  "yaml",
                  "cpp",
                  "java",
                  "go",
                  "rust",
                  "shell",
                ].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
              <input
                aria-label={t("格式 Tab 宽度", "Format tab size")}
                type="number"
                min="1"
                max="16"
                value={item.tabSize}
                onChange={(e) =>
                  setFormatList((old) =>
                    old.map((v, j) =>
                      j === i
                        ? {
                            ...v,
                            tabSize: Math.max(
                              1,
                              Math.min(16, Number(e.target.value)),
                            ),
                          }
                        : v,
                    ),
                  )
                }
              />
              <button
                aria-label={t("删除格式", "Delete format")}
                onClick={() =>
                  setFormatList(formatList.filter((_, j) => i !== j))
                }
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            className="tc-small-action"
            onClick={() =>
              setFormatList([
                ...formatList,
                {
                  name: t("自定义格式", "Custom format"),
                  mask: "*.txt",
                  syntax: "text",
                  tabSize: 4,
                },
              ])
            }
          >
            <Plus size={14} />
            {t("添加文件格式", "Add file format")}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="tc-error">
          {error}
        </p>
      )}
      <footer>
        <button onClick={onClose}>{t("取消", "Cancel")}</button>
        <button className="tc-primary" onClick={apply}>
          {t("应用设置", "Apply settings")}
        </button>
      </footer>
    </CompareDialog>
  );
}
