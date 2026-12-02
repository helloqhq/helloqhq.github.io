import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FolderPlus,
  Trash2,
  X,
} from "lucide-react";
import {
  COMMON_IGNORE_PRESET_TEXT,
  DEFAULT_COMPARE_SETTINGS,
} from "../lib/folder-compare-engine.js";
import {
  buildFolderCompareReport,
  formatBytes,
} from "../lib/folder-compare-io.js";

export function FolderDialog({
  title,
  onClose,
  children,
  size = "md",
}) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return undefined;
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`fc-dialog fc-dialog--${size}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <header className="fc-dialog__header">
        <h2>{title}</h2>
        <button
          type="button"
          className="fc-dialog__close"
          onClick={onClose}
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </header>
      <div className="fc-dialog__body">{children}</div>
    </dialog>
  );
}

function ToggleRow({ checked, onChange, label, hint }) {
  return (
    <label className="fc-check-row">
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="fc-check-row__text">
        <span>{label}</span>
        {hint ? <small>{hint}</small> : null}
      </span>
    </label>
  );
}

export function CompareSettingsDialog({
  settings,
  onApply,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [tab, setTab] = useState("comparison");
  const [draft, setDraft] = useState(() => ({
    ...settings,
    textRules: { ...settings.textRules },
    alignmentOverrides: [...(settings.alignmentOverrides || [])],
  }));

  const setField = (key, value) =>
    setDraft((prev) => ({ ...prev, [key]: value }));
  const setTextRule = (key, value) =>
    setDraft((prev) => ({
      ...prev,
      textRules: { ...prev.textRules, [key]: value },
    }));

  const tabs = [
    ["comparison", t("比对规则", "Comparison")],
    ["alignment", t("对齐规则", "Alignment")],
    ["handling", t("视图与显示", "Display & Handling")],
  ];

  return (
    <FolderDialog
      title={t("文件夹比对设置", "Folder Comparison Settings")}
      onClose={onClose}
      size="lg"
    >
      <div className="fc-tabs" role="tablist">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? "is-active" : ""}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "comparison" ? (
        <div className="fc-form-sections">
          <section className="fc-form-section">
            <h3>{t("快速元信息比对", "Quick Metadata Tests")}</h3>
            <ToggleRow
              checked={draft.compareSize}
              onChange={(v) => setField("compareSize", v)}
              label={t("比较文件大小", "Compare file size")}
            />
            <ToggleRow
              checked={draft.compareTimestamp}
              onChange={(v) => setField("compareTimestamp", v)}
              label={t("比较修改时间", "Compare last modified timestamp")}
            />
            <div className="fc-inline-field">
              <label htmlFor="fc-ts-tol">
                {t("时间戳容差（秒）", "Timestamp tolerance (sec)")}
              </label>
              <input
                id="fc-ts-tol"
                type="number"
                min={0}
                max={86400}
                value={draft.timestampToleranceSec}
                onChange={(e) =>
                  setField(
                    "timestampToleranceSec",
                    Math.max(0, Number(e.target.value) || 0),
                  )
                }
              />
            </div>
            <ToggleRow
              checked={draft.ignoreDst}
              onChange={(v) => setField("ignoreDst", v)}
              label={t(
                "忽略夏令时 1 小时偏差",
                "Ignore exact 1-hour daylight saving difference",
              )}
            />
            <ToggleRow
              checked={draft.ignoreTimezone}
              onChange={(v) => setField("ignoreTimezone", v)}
              label={t(
                "忽略整小时时区偏移",
                "Ignore exact whole-hour timezone differences",
              )}
            />
            <ToggleRow
              checked={draft.compareCase}
              onChange={(v) => setField("compareCase", v)}
              label={t(
                "将文件名大小写不同标记为差异",
                "Flag filename case differences",
              )}
            />
          </section>

          <section className="fc-form-section">
            <h3>{t("深度内容比对", "Content Comparison")}</h3>
            <div className="fc-inline-field">
              <label htmlFor="fc-content-method">
                {t("比对方式", "Content method")}
              </label>
              <select
                id="fc-content-method"
                value={draft.contentMethod}
                onChange={(e) => setField("contentMethod", e.target.value)}
              >
                <option value="none">
                  {t("仅快速元信息（不读文件内容）", "Quick tests only")}
                </option>
                <option value="crc32">
                  {t("CRC32 校验和比对", "CRC32 checksum comparison")}
                </option>
                <option value="binary">
                  {t("逐字节二进制比对", "Byte-by-byte binary comparison")}
                </option>
                <option value="rules">
                  {t("基于规则的文本内容比对", "Rule-based text comparison")}
                </option>
              </select>
            </div>

            <ToggleRow
              checked={draft.overrideQuickTests}
              onChange={(v) => setField("overrideQuickTests", v)}
              label={t(
                "内容一致时覆盖时间戳差异",
                "Override quick test differences when contents match",
              )}
              hint={t(
                "文件内容相同时，即使修改时间不同也判定为相同。",
                "Marks files as same when content matches despite timestamp drift.",
              )}
            />

            {draft.contentMethod === "rules" ? (
              <div className="fc-subpanel">
                <h4>{t("文本规则选项", "Text Rules Options")}</h4>
                <ToggleRow
                  checked={draft.textRules.ignoreWhitespace}
                  onChange={(v) => setTextRule("ignoreWhitespace", v)}
                  label={t(
                    "忽略空白差异（判为次要差异）",
                    "Ignore whitespace changes (minor diff)",
                  )}
                />
                <ToggleRow
                  checked={draft.textRules.ignoreLineEndings}
                  onChange={(v) => setTextRule("ignoreLineEndings", v)}
                  label={t(
                    "忽略换行符 LF / CRLF 差异",
                    "Ignore LF / CRLF line-ending differences",
                  )}
                />
                <ToggleRow
                  checked={draft.textRules.ignoreCase}
                  onChange={(v) => setTextRule("ignoreCase", v)}
                  label={t("忽略英文字母大小写", "Ignore character case")}
                />
                <ToggleRow
                  checked={draft.textRules.ignoreComments}
                  onChange={(v) => setTextRule("ignoreComments", v)}
                  label={t("忽略源码注释", "Ignore code comments")}
                />
              </div>
            ) : null}
          </section>
        </div>
      ) : null}

      {tab === "alignment" ? (
        <div className="fc-form-sections">
          <section className="fc-form-section">
            <h3>{t("文件名对齐策略", "Filename Alignment")}</h3>
            <ToggleRow
              checked={draft.caseSensitiveAlign}
              onChange={(v) => setField("caseSensitiveAlign", v)}
              label={t(
                "区分大小写对齐（如 README.md 与 readme.md 分列）",
                "Case-sensitive item alignment",
              )}
            />
            <ToggleRow
              checked={draft.ignoreExtensionAlign}
              onChange={(v) => setField("ignoreExtensionAlign", v)}
              label={t(
                "允许不同扩展名的同名文件对齐（如 logo.png 与 logo.webp）",
                "Align filenames with different extensions",
              )}
            />
            <ToggleRow
              checked={draft.unicodeNormalize}
              onChange={(v) => setField("unicodeNormalize", v)}
              label={t(
                "Unicode NFC/NFD 等价对齐（适配 macOS 与 Windows 中文路径）",
                "Align Unicode-equivalent filenames (NFC/NFD)",
              )}
            />
          </section>

          <section className="fc-form-section">
            <div className="fc-section-head">
              <h3>{t("手动对齐规则", "Manual Alignment Overrides")}</h3>
              {draft.alignmentOverrides.length > 0 ? (
                <button
                  type="button"
                  className="fc-btn-link"
                  onClick={() => setField("alignmentOverrides", [])}
                >
                  {t("全部清除", "Clear all")}
                </button>
              ) : null}
            </div>
            {draft.alignmentOverrides.length === 0 ? (
              <p className="fc-muted-note">
                {t(
                  "当前无手动对齐规则。可在目录树中右键某项并选择「与另一侧项手动对齐」。",
                  "No manual alignments yet. Right-click an item in the tree and choose Align With.",
                )}
              </p>
            ) : (
              <ul className="fc-override-list">
                {draft.alignmentOverrides.map((ov, index) => (
                  <li key={`${ov.leftPath}-${ov.rightPath}-${index}`}>
                    <code>{ov.leftPath}</code>
                    <span>↔</span>
                    <code>{ov.rightPath}</code>
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "alignmentOverrides",
                          draft.alignmentOverrides.filter((_, i) => i !== index),
                        )
                      }
                      aria-label="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}

      {tab === "handling" ? (
        <div className="fc-form-sections">
          <section className="fc-form-section">
            <h3>{t("文件夹显示与排序", "Folder Visibility & Sorting")}</h3>
            <div className="fc-inline-field">
              <label htmlFor="fc-folder-disp">
                {t("文件夹显示策略", "Folder display")}
              </label>
              <select
                id="fc-folder-disp"
                value={draft.folderDisplay}
                onChange={(e) => setField("folderDisplay", e.target.value)}
              >
                <option value="matching-only">
                  {t(
                    "仅显示含可见项或单侧独有的文件夹",
                    "Only folders with matching items or orphans",
                  )}
                </option>
                <option value="always">
                  {t("始终显示所有文件夹（含空目录）", "Always show all folders")}
                </option>
                <option value="hide-empty">
                  {t("隐藏所有空文件夹", "Hide empty folders")}
                </option>
              </select>
            </div>
            <div className="fc-inline-field">
              <label htmlFor="fc-flat-by">
                {t("平铺模式对齐依据", "Flatten alignment")}
              </label>
              <select
                id="fc-flat-by"
                value={draft.flattenMatchBy}
                onChange={(e) => setField("flattenMatchBy", e.target.value)}
              >
                <option value="path">
                  {t("按完整相对路径对齐", "Align by relative path")}
                </option>
                <option value="name">
                  {t("仅按文件名对齐（忽略目录层级）", "Align by filename only")}
                </option>
              </select>
            </div>
            <ToggleRow
              checked={draft.foldersFirst}
              onChange={(v) => setField("foldersFirst", v)}
              label={t("文件夹始终排在文件前面", "Keep folders before files")}
            />
          </section>
        </div>
      ) : null}

      <footer className="fc-dialog__footer">
        <button
          type="button"
          className="fc-btn fc-btn--ghost"
          onClick={() =>
            setDraft({
              ...DEFAULT_COMPARE_SETTINGS,
              viewMode: draft.viewMode,
              displayFilter: draft.displayFilter,
              nameFilterText: draft.nameFilterText,
            })
          }
        >
          {t("恢复默认规则", "Reset defaults")}
        </button>
        <div className="fc-dialog__actions">
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={onClose}
          >
            {t("取消", "Cancel")}
          </button>
          <button
            type="button"
            className="fc-btn fc-btn--primary"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {t("应用设置", "Apply")}
          </button>
        </div>
      </footer>
    </FolderDialog>
  );
}

export function FiltersDialog({ settings, onApply, onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [nameFilterText, setNameFilterText] = useState(
    settings.nameFilterText || "",
  );
  const [includeFiles, setIncludeFiles] = useState(
    (settings.includeFiles || []).join("\n"),
  );
  const [excludeFiles, setExcludeFiles] = useState(
    (settings.excludeFiles || []).join("\n"),
  );
  const [includeFolders, setIncludeFolders] = useState(
    (settings.includeFolders || []).join("\n"),
  );
  const [excludeFolders, setExcludeFolders] = useState(
    (settings.excludeFolders || []).join("\n"),
  );
  const [filterRegexMode, setFilterRegexMode] = useState(
    Boolean(settings.filterRegexMode),
  );
  const [excludeSystemFiles, setExcludeSystemFiles] = useState(
    Boolean(settings.excludeSystemFiles),
  );
  const [minKb, setMinKb] = useState(
    settings.minSizeBytes != null ? String(Math.round(settings.minSizeBytes / 1024)) : "",
  );
  const [maxKb, setMaxKb] = useState(
    settings.maxSizeBytes != null ? String(Math.round(settings.maxSizeBytes / 1024)) : "",
  );
  const [afterDate, setAfterDate] = useState(
    settings.modifiedAfter
      ? new Date(settings.modifiedAfter).toISOString().slice(0, 10)
      : "",
  );
  const [beforeDate, setBeforeDate] = useState(
    settings.modifiedBefore
      ? new Date(settings.modifiedBefore).toISOString().slice(0, 10)
      : "",
  );
  const [error, setError] = useState("");

  const splitLines = (raw) =>
    raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

  function handleSave() {
    const incF = splitLines(includeFiles);
    const excF = splitLines(excludeFiles);
    const incD = splitLines(includeFolders);
    const excD = splitLines(excludeFolders);

    if (filterRegexMode) {
      try {
        for (const pattern of [...incF, ...excF, ...incD, ...excD]) {
          new RegExp(pattern, "i");
        }
      } catch (err) {
        setError(
          t(
            `正则表达式无效：${err.message}`,
            `Invalid regular expression: ${err.message}`,
          ),
        );
        return;
      }
    }

    onApply({
      ...settings,
      nameFilterText: nameFilterText.trim(),
      includeFiles: incF,
      excludeFiles: excF,
      includeFolders: incD,
      excludeFolders: excD,
      filterRegexMode,
      excludeSystemFiles,
      minSizeBytes: minKb !== "" ? Math.max(0, Number(minKb) * 1024) : null,
      maxSizeBytes: maxKb !== "" ? Math.max(0, Number(maxKb) * 1024) : null,
      modifiedAfter: afterDate ? new Date(`${afterDate}T00:00:00`).getTime() : null,
      modifiedBefore: beforeDate ? new Date(`${beforeDate}T23:59:59.999`).getTime() : null,
    });
    onClose();
  }

  return (
    <FolderDialog
      title={t("文件名与属性过滤规则", "Name & Attribute Filters")}
      onClose={onClose}
      size="lg"
    >
      <div className="fc-form-sections">
        <section className="fc-form-section">
          <div className="fc-section-head">
            <h3>{t("快捷过滤表达式", "Quick Filter Expression")}</h3>
            <button
              type="button"
              className="fc-btn-link"
              onClick={() => setNameFilterText(COMMON_IGNORE_PRESET_TEXT)}
            >
              {t("填入常用忽略预设", "Insert common ignore preset")}
            </button>
          </div>
          <input
            type="text"
            className="fc-input-full"
            value={nameFilterText}
            onChange={(e) => setNameFilterText(e.target.value)}
            placeholder={t(
              "例如：*.ts;*.tsx;-*.test.ts;-node_modules/;-dist/",
              "e.g. *.ts;*.tsx;-*.test.ts;-node_modules/;-dist/",
            )}
          />
          <p className="fc-muted-note">
            {t(
              "支持分号/逗号分隔多个规则；前缀 - 表示排除，末尾 / 仅作用于文件夹。",
              "Separate masks with semicolons or commas. Prefix - to exclude; trailing / targets folders.",
            )}
          </p>
        </section>

        <section className="fc-form-section">
          <div className="fc-section-head">
            <h3>{t("分项过滤列表（每行一条）", "Structured Filters (One per line)")}</h3>
            <ToggleRow
              checked={filterRegexMode}
              onChange={setFilterRegexMode}
              label={t("使用正则表达式", "Use regular expressions")}
            />
          </div>
          <div className="fc-filter-grid">
            <label>
              <span>{t("仅包含文件", "Include files")}</span>
              <textarea
                rows={3}
                value={includeFiles}
                onChange={(e) => setIncludeFiles(e.target.value)}
                placeholder="*.js&#10;*.json"
              />
            </label>
            <label>
              <span>{t("排除文件", "Exclude files")}</span>
              <textarea
                rows={3}
                value={excludeFiles}
                onChange={(e) => setExcludeFiles(e.target.value)}
                placeholder="*.log&#10;*.tmp"
              />
            </label>
            <label>
              <span>{t("仅包含文件夹", "Include folders")}</span>
              <textarea
                rows={3}
                value={includeFolders}
                onChange={(e) => setIncludeFolders(e.target.value)}
                placeholder="src&#10;docs"
              />
            </label>
            <label>
              <span>{t("排除文件夹", "Exclude folders")}</span>
              <textarea
                rows={3}
                value={excludeFolders}
                onChange={(e) => setExcludeFolders(e.target.value)}
                placeholder="node_modules&#10;.git"
              />
            </label>
          </div>
        </section>

        <section className="fc-form-section">
          <h3>{t("大小、时间与系统文件过滤", "Size, Date & System Files")}</h3>
          <ToggleRow
            checked={excludeSystemFiles}
            onChange={setExcludeSystemFiles}
            label={t(
              "自动排除系统元数据文件（.DS_Store / Thumbs.db / desktop.ini / ._*）",
              "Exclude OS metadata files (.DS_Store / Thumbs.db / desktop.ini / ._*)",
            )}
          />
          <div className="fc-attr-grid">
            <label>
              <span>{t("最小体积 (KB)", "Min size (KB)")}</span>
              <input
                type="number"
                min={0}
                value={minKb}
                onChange={(e) => setMinKb(e.target.value)}
                placeholder="0"
              />
            </label>
            <label>
              <span>{t("最大体积 (KB)", "Max size (KB)")}</span>
              <input
                type="number"
                min={0}
                value={maxKb}
                onChange={(e) => setMaxKb(e.target.value)}
                placeholder="—"
              />
            </label>
            <label>
              <span>{t("修改晚于", "Modified after")}</span>
              <input
                type="date"
                value={afterDate}
                onChange={(e) => setAfterDate(e.target.value)}
              />
            </label>
            <label>
              <span>{t("修改早于", "Modified before")}</span>
              <input
                type="date"
                value={beforeDate}
                onChange={(e) => setBeforeDate(e.target.value)}
              />
            </label>
          </div>
        </section>

        {error ? <p className="fc-error-banner">{error}</p> : null}
      </div>

      <footer className="fc-dialog__footer">
        <button
          type="button"
          className="fc-btn fc-btn--ghost"
          onClick={() => {
            setNameFilterText("");
            setIncludeFiles("");
            setExcludeFiles("");
            setIncludeFolders("");
            setExcludeFolders("");
            setFilterRegexMode(false);
            setExcludeSystemFiles(false);
            setMinKb("");
            setMaxKb("");
            setAfterDate("");
            setBeforeDate("");
            setError("");
          }}
        >
          {t("清空所有过滤", "Clear all filters")}
        </button>
        <div className="fc-dialog__actions">
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={onClose}
          >
            {t("取消", "Cancel")}
          </button>
          <button
            type="button"
            className="fc-btn fc-btn--primary"
            onClick={handleSave}
          >
            {t("应用过滤", "Apply Filters")}
          </button>
        </div>
      </footer>
    </FolderDialog>
  );
}

const STRATEGY_TITLES = {
  zh: {
    "update-right": "更新右侧（仅复制左侧较新与左侧独有）",
    "update-left": "更新左侧（仅复制右侧较新与右侧独有）",
    "update-both": "双向更新（互相补全独有与更新较旧文件）",
    "mirror-right": "镜像到右侧（使右侧与左侧完全一致）",
    "mirror-left": "镜像到左侧（使左侧与右侧完全一致）",
    "copy-to-right": "复制选中项到右侧",
    "copy-to-left": "复制选中项到左侧",
    "delete-left": "删除左侧选中项",
    "delete-right": "删除右侧选中项",
    "delete-both": "删除双侧选中项",
  },
  en: {
    "update-right": "Update Right (Copy left newer & left orphans)",
    "update-left": "Update Left (Copy right newer & right orphans)",
    "update-both": "Update Both Sides",
    "mirror-right": "Mirror Left to Right (Exact copy, deletes right orphans)",
    "mirror-left": "Mirror Right to Left (Exact copy, deletes left orphans)",
    "copy-to-right": "Copy Selected to Right",
    "copy-to-left": "Copy Selected to Left",
    "delete-left": "Delete Selected on Left",
    "delete-right": "Delete Selected on Right",
    "delete-both": "Delete Selected on Both Sides",
  },
};

export function SyncPreviewDialog({
  plan,
  leftSource,
  rightSource,
  onConfirm,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [actions, setActions] = useState(() =>
    plan.actions.map((a) => ({ ...a })),
  );

  const summary = useMemo(() => {
    let copyCount = 0;
    let overwriteCount = 0;
    let deleteCount = 0;
    let mkdirCount = 0;
    let totalBytes = 0;
    let affectsLeft = false;
    let affectsRight = false;

    for (const a of actions) {
      if (!a.checked) continue;
      if (a.targetSide === "left") affectsLeft = true;
      if (a.targetSide === "right") affectsRight = true;
      if (a.op === "copy") {
        copyCount += 1;
        totalBytes += a.size || 0;
      } else if (a.op === "overwrite") {
        overwriteCount += 1;
        totalBytes += a.size || 0;
      } else if (a.op === "delete") {
        deleteCount += 1;
      } else if (a.op === "mkdir") {
        mkdirCount += 1;
      }
    }
    return {
      copyCount,
      overwriteCount,
      deleteCount,
      mkdirCount,
      totalBytes,
      affectsLeft,
      affectsRight,
      activeCount: copyCount + overwriteCount + deleteCount + mkdirCount,
    };
  }, [actions]);

  const title =
    STRATEGY_TITLES[isEn ? "en" : "zh"][plan.strategy] ||
    t("同步预览", "Sync Preview");

  const writeModeNotes = [];
  if (summary.affectsLeft) {
    writeModeNotes.push(
      leftSource?.writable
        ? t(
            "左侧为可读写本地目录，操作将直接写入磁盘。",
            "Left side is a writable local directory; changes write directly to disk.",
          )
        : t(
            "左侧为只读来源，操作将在浏览器内存虚拟层执行，之后可打包导出 ZIP。",
            "Left side is read-only; changes apply to a virtual layer exportable as ZIP.",
          ),
    );
  }
  if (summary.affectsRight) {
    writeModeNotes.push(
      rightSource?.writable
        ? t(
            "右侧为可读写本地目录，操作将直接写入磁盘。",
            "Right side is a writable local directory; changes write directly to disk.",
          )
        : t(
            "右侧为只读来源，操作将在浏览器内存虚拟层执行，之后可打包导出 ZIP。",
            "Right side is read-only; changes apply to a virtual layer exportable as ZIP.",
          ),
    );
  }

  return (
    <FolderDialog title={title} onClose={onClose} size="lg">
      {actions.length === 0 ? (
        <div className="fc-empty-dialog">
          <Check size={28} />
          <p>
            {t(
              "当前筛选范围内没有需要同步或变更的项目。",
              "No items require synchronization within the current scope.",
            )}
          </p>
        </div>
      ) : (
        <>
          <div className="fc-sync-summary">
            <span className="fc-pill fc-pill--blue">
              {t(`新增复制 ${summary.copyCount}`, `Copy ${summary.copyCount}`)}
            </span>
            <span className="fc-pill fc-pill--amber">
              {t(`覆盖 ${summary.overwriteCount}`, `Overwrite ${summary.overwriteCount}`)}
            </span>
            <span className="fc-pill fc-pill--red">
              {t(`删除 ${summary.deleteCount}`, `Delete ${summary.deleteCount}`)}
            </span>
            {summary.mkdirCount > 0 ? (
              <span className="fc-pill">
                {t(`新建目录 ${summary.mkdirCount}`, `Folders ${summary.mkdirCount}`)}
              </span>
            ) : null}
            <span className="fc-sync-bytes">
              {t("传输体积：", "Transfer: ")}
              {formatBytes(summary.totalBytes)}
            </span>
          </div>

          {summary.deleteCount > 0 || summary.overwriteCount > 0 ? (
            <div className="fc-warn-banner">
              <AlertTriangle size={16} />
              <span>
                {t(
                  "此操作包含文件覆盖或删除。若目标为本地授权文件夹，磁盘上的原文件将被永久修改。",
                  "This plan overwrites or deletes files. For authorized local folders, disk changes are permanent.",
                )}
              </span>
            </div>
          ) : null}

          {writeModeNotes.length > 0 ? (
            <div className="fc-info-banner">
              {writeModeNotes.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          ) : null}

          <div className="fc-sync-list-head">
            <span>
              {t(
                `待执行清单（已勾选 ${summary.activeCount} / ${actions.length} 项）`,
                `Action list (${summary.activeCount} / ${actions.length} selected)`,
              )}
            </span>
            <div className="fc-sync-bulk-btns">
              <button
                type="button"
                className="fc-btn-link"
                onClick={() =>
                  setActions((prev) => prev.map((a) => ({ ...a, checked: true })))
                }
              >
                {t("全选", "Select all")}
              </button>
              <button
                type="button"
                className="fc-btn-link"
                onClick={() =>
                  setActions((prev) => prev.map((a) => ({ ...a, checked: false })))
                }
              >
                {t("全不选", "Deselect all")}
              </button>
            </div>
          </div>

          <div className="fc-sync-table-wrap">
            <table className="fc-sync-table">
              <thead>
                <tr>
                  <th style={{ width: 32 }} />
                  <th style={{ width: 92 }}>{t("操作", "Action")}</th>
                  <th style={{ width: 76 }}>{t("目标侧", "Target")}</th>
                  <th>{t("相对路径", "Relative Path")}</th>
                  <th style={{ width: 88, textAlign: "right" }}>
                    {t("大小", "Size")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {actions.map((act, idx) => (
                  <tr
                    key={act.id}
                    className={act.checked ? "" : "is-unchecked"}
                  >
                    <td>
                      <input
                        type="checkbox"
                        checked={act.checked}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setActions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, checked } : item,
                            ),
                          );
                        }}
                      />
                    </td>
                    <td>
                      <span className={`fc-op-badge fc-op-badge--${act.op}`}>
                        {act.op === "copy"
                          ? t("复制", "Copy")
                          : act.op === "overwrite"
                            ? t("覆盖", "Overwrite")
                            : act.op === "delete"
                              ? t("删除", "Delete")
                              : t("新建目录", "Mkdir")}
                      </span>
                    </td>
                    <td>
                      <span className="fc-side-tag">
                        {act.targetSide === "left" ? (
                          <>
                            <ArrowLeft size={12} /> {t("左侧", "Left")}
                          </>
                        ) : (
                          <>
                            {t("右侧", "Right")} <ArrowRight size={12} />
                          </>
                        )}
                      </span>
                    </td>
                    <td className="fc-mono-cell" title={act.relPath}>
                      {act.relPath}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {act.op === "mkdir" ? "—" : formatBytes(act.size)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <footer className="fc-dialog__footer">
        <span />
        <div className="fc-dialog__actions">
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={onClose}
          >
            {t("取消", "Cancel")}
          </button>
          {actions.length > 0 ? (
            <button
              type="button"
              className="fc-btn fc-btn--primary"
              disabled={summary.activeCount === 0}
              onClick={() => {
                onConfirm({ ...plan, actions, ...summary });
                onClose();
              }}
            >
              {t(`确认执行 (${summary.activeCount})`, `Execute (${summary.activeCount})`)}
            </button>
          ) : null}
        </div>
      </footer>
    </FolderDialog>
  );
}

export function ReportDialog({
  rows,
  stats,
  leftTitle,
  rightTitle,
  onCopy,
  onDownload,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [format, setFormat] = useState("html");
  const [onlyFiles, setOnlyFiles] = useState(false);

  const reportContent = useMemo(
    () =>
      buildFolderCompareReport(rows, stats, {
        format,
        language,
        leftTitle,
        rightTitle,
        onlyFiles,
      }),
    [format, language, leftTitle, onlyFiles, rightTitle, rows, stats],
  );

  const extMap = {
    html: "html",
    csv: "csv",
    tsv: "tsv",
    text: "txt",
    json: "json",
  };

  return (
    <FolderDialog
      title={t("导出文件夹对比报告", "Export Folder Comparison Report")}
      onClose={onClose}
      size="lg"
    >
      <div className="fc-report-controls">
        <div className="fc-inline-field">
          <label htmlFor="fc-report-fmt">{t("报告格式", "Format")}</label>
          <select
            id="fc-report-fmt"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="html">HTML ({t("可视化表格", "Visual HTML")})</option>
            <option value="csv">CSV ({t("Excel 表格", "Spreadsheet CSV")})</option>
            <option value="tsv">TSV ({t("制表符分隔", "Tab-separated")})</option>
            <option value="text">{t("纯文本树状摘要", "Plain text tree")}</option>
            <option value="json">JSON ({t("结构化数据", "Structured JSON")})</option>
          </select>
        </div>
        <ToggleRow
          checked={onlyFiles}
          onChange={setOnlyFiles}
          label={t("仅包含文件条目（跳过目录汇总行）", "Files only (omit directory rows)")}
        />
      </div>

      <textarea
        className="fc-report-preview"
        readOnly
        rows={14}
        value={reportContent}
      />

      <footer className="fc-dialog__footer">
        <span className="fc-muted-note">
          {t(`当前可见条目：${rows.length} 行`, `Visible rows: ${rows.length}`)}
        </span>
        <div className="fc-dialog__actions">
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={() => onCopy(reportContent)}
          >
            <Copy size={14} /> {t("复制内容", "Copy")}
          </button>
          <button
            type="button"
            className="fc-btn fc-btn--primary"
            onClick={() =>
              onDownload(
                reportContent,
                `folder-compare-report.${extMap[format] || "txt"}`,
                format === "html"
                  ? "text/html;charset=utf-8"
                  : format === "csv"
                    ? "text/csv;charset=utf-8"
                    : "text/plain;charset=utf-8",
              )
            }
          >
            <Download size={14} /> {t("下载报告", "Download")}
          </button>
        </div>
      </footer>
    </FolderDialog>
  );
}

export function StatsDialog({ stats, leftSource, rightSource, onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const totalFiles =
    stats.sameCount +
    stats.diffCount +
    stats.minorCount +
    stats.leftOrphanCount +
    stats.rightOrphanCount;

  const rows = [
    [t("内容相同", "Same"), stats.sameCount, "same"],
    [t("存在差异", "Different"), stats.diffCount, "different"],
    [t("次要差异", "Minor Diff"), stats.minorCount, "minor"],
    [t("仅左侧存在", "Left Only"), stats.leftOrphanCount, "left-only"],
    [t("仅右侧存在", "Right Only"), stats.rightOrphanCount, "right-only"],
  ];

  return (
    <FolderDialog
      title={t("比对结果统计", "Comparison Statistics")}
      onClose={onClose}
      size="md"
    >
      <div className="fc-stats-cards">
        <div className="fc-stat-box">
          <div className="fc-stat-box__label">{t("左侧根目录", "Left Base")}</div>
          <div className="fc-stat-box__val">{leftSource?.label || "—"}</div>
          <div className="fc-stat-box__sub">
            {formatBytes(stats.leftBytes)}
          </div>
        </div>
        <div className="fc-stat-box">
          <div className="fc-stat-box__label">{t("右侧根目录", "Right Base")}</div>
          <div className="fc-stat-box__val">{rightSource?.label || "—"}</div>
          <div className="fc-stat-box__sub">
            {formatBytes(stats.rightBytes)}
          </div>
        </div>
      </div>

      <div className="fc-stats-bars">
        {rows.map(([label, count, tone]) => {
          const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0;
          return (
            <div className="fc-stat-bar-row" key={tone}>
              <div className="fc-stat-bar-row__top">
                <span className={`fc-dot fc-dot--${tone}`} />
                <span>{label}</span>
                <strong>
                  {count} ({pct}%)
                </strong>
              </div>
              <div className="fc-stat-track">
                <div
                  className={`fc-stat-fill fc-stat-fill--${tone}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </FolderDialog>
  );
}

export function NewFolderDialog({ sideLabel, parentPath, onCreate, onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      await onCreate(name);
      onClose();
    } catch (err) {
      setError(err?.message || String(err));
    }
  }

  return (
    <FolderDialog
      title={t(`在${sideLabel}新建文件夹`, `New Folder (${sideLabel})`)}
      onClose={onClose}
      size="sm"
    >
      <form onSubmit={submit} className="fc-form-sections">
        <p className="fc-muted-note">
          {t("父级位置：", "Parent path: ")}
          <code>{parentPath || "/"}</code>
        </p>
        <input
          type="text"
          autoFocus
          className="fc-input-full"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("输入新文件夹名称", "Enter folder name")}
        />
        {error ? <p className="fc-error-banner">{error}</p> : null}
        <footer className="fc-dialog__footer">
          <span />
          <div className="fc-dialog__actions">
            <button
              type="button"
              className="fc-btn fc-btn--secondary"
              onClick={onClose}
            >
              {t("取消", "Cancel")}
            </button>
            <button type="submit" className="fc-btn fc-btn--primary">
              <FolderPlus size={14} /> {t("创建", "Create")}
            </button>
          </div>
        </footer>
      </form>
    </FolderDialog>
  );
}

export function HelpDialog({ onClose, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);

  return (
    <FolderDialog
      title={t("文件夹对比使用指南", "Folder Compare Guide")}
      onClose={onClose}
      size="lg"
    >
      <div className="fc-help-content">
        <section>
          <h3>{t("1. 状态颜色与符号说明", "1. Status Colors & Symbols")}</h3>
          <div className="fc-legend-grid">
            <div className="fc-legend-item">
              <span className="fc-dot fc-dot--same" />
              <strong>{t("中性灰 (=)", "Slate (=)")}</strong>
              <span>{t("两侧文件名、规则与内容一致", "Matching items")}</span>
            </div>
            <div className="fc-legend-item">
              <span className="fc-dot fc-dot--different" />
              <strong>{t("珊瑚红 (≠)", "Coral Red (≠)")}</strong>
              <span>
                {t(
                  "内容、体积或修改时间存在差异（加粗表示较新一侧）",
                  "Modified or different (bold marks newer side)",
                )}
              </span>
            </div>
            <div className="fc-legend-item">
              <span className="fc-dot fc-dot--minor" />
              <strong>{t("淡青 (≈)", "Cyan (≈)")}</strong>
              <span>
                {t(
                  "仅存在空白或换行符等次要差异",
                  "Minor differences only (whitespace / line endings)",
                )}
              </span>
            </div>
            <div className="fc-legend-item">
              <span className="fc-dot fc-dot--left-only" />
              <strong>{t("科技蓝 (←)", "Blue (←)")}</strong>
              <span>{t("仅存在于左侧目录", "Exists only on the left")}</span>
            </div>
            <div className="fc-legend-item">
              <span className="fc-dot fc-dot--right-only" />
              <strong>{t("琥珀橙 (→)", "Amber (→)")}</strong>
              <span>{t("仅存在于右侧目录", "Exists only on the right")}</span>
            </div>
          </div>
        </section>

        <details open>
          <summary>
            {t("2. 本地直写与只读虚拟同步模式", "2. Disk Write vs Virtual Sync Modes")}
          </summary>
          <p>
            {t(
              "在支持本地文件夹授权的桌面浏览器（Chrome / Edge / Opera）中，通过「选择目录」挂载后可执行真实磁盘同步、删除与新建文件夹；在 Safari、Firefox 或拖入 ZIP / 快照时，同步操作会在浏览器内存虚拟层即时生效，随后可一键将同步结果打包为 ZIP 下载。",
              "In browsers supporting directory handles (Chrome / Edge / Opera), picking a folder enables direct disk sync, deletion, and folder creation. For Safari, Firefox, ZIP archives, or snapshots, sync runs in an in-memory virtual layer that you can export as a ZIP archive.",
            )}
          </p>
        </details>

        <details>
          <summary>
            {t("3. 快捷过滤表达式语法", "3. Quick Filter Syntax")}
          </summary>
          <p>
            {t(
              "在过滤框中输入通配符，用分号或逗号分隔。例如：*.ts;*.tsx;-*.test.ts;-node_modules/。前缀 - 表示排除，结尾 / 表示仅匹配文件夹。",
              "Enter wildcards separated by semicolons or commas, e.g. *.ts;*.tsx;-*.test.ts;-node_modules/. Prefix - excludes items; trailing / targets folders.",
            )}
          </p>
        </details>

        <details>
          <summary>
            {t("4. 常用键盘快捷键", "4. Keyboard Shortcuts")}
          </summary>
          <ul>
            <li>
              <kbd>↑</kbd> / <kbd>↓</kbd>：
              {t("上下移动行焦点", "Move focus row")}
            </li>
            <li>
              <kbd>Enter</kbd> / {t("双击", "Double-click")}：
              {t("展开目录或打开内置文件差异查看器", "Toggle folder or open file inspector")}
            </li>
            <li>
              <kbd>Ctrl</kbd> / <kbd>Cmd</kbd> + <kbd>F</kbd>：
              {t("聚焦页内路径搜索", "Focus path search")}
            </li>
            <li>
              <kbd>Alt</kbd> + <kbd>↓</kbd> / <kbd>↑</kbd>：
              {t("跳转到下一个 / 上一个差异文件", "Jump to next / previous difference")}
            </li>
          </ul>
        </details>
      </div>
    </FolderDialog>
  );
}
