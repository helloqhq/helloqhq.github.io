import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  FileCode,
  Image as ImageIcon,
  Layers,
  Loader2,
  SlidersHorizontal,
} from "lucide-react";
import { compareTexts, DEFAULT_RULES, getVisibleRows } from "../lib/text-compare.js";
import { ENCODINGS, readCompareFile } from "../lib/text-compare-files.js";
import { formatBytes, triggerBlobDownload } from "../lib/folder-compare-io.js";
import { FolderDialog } from "./FolderCompareDialogs.jsx";
import { TextCompareEditor } from "./TextCompareEditor.jsx";
import "./text-compare.css";

const IMAGE_EXTS = new Set(["png", "jpg", "jpeg", "gif", "webp", "svg", "ico", "bmp"]);
const BINARY_EXTS = new Set([
  "bin",
  "exe",
  "dll",
  "so",
  "dylib",
  "wasm",
  "pdf",
  "zip",
  "gz",
  "tar",
  "7z",
  "rar",
  "mp3",
  "mp4",
  "wav",
  "ogg",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "eot",
  "class",
  "pyc",
]);
const HEX_PAGE_SIZE = 2048;

function detectKind(leftEntry, rightEntry) {
  const ext = (leftEntry?.ext || rightEntry?.ext || "").toLowerCase();
  if (IMAGE_EXTS.has(ext)) return "image";
  if (BINARY_EXTS.has(ext)) return "binary";
  return "text";
}

function ImageComparePane({ leftEntry, rightEntry, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [mode, setMode] = useState("side"); // "side" | "curtain" | "diff"
  const [curtainPos, setCurtainPos] = useState(50);
  const [urls, setUrls] = useState({ left: "", right: "" });
  const [dims, setDims] = useState({ left: null, right: null });
  const [diffPct, setDiffPct] = useState(null);
  const diffCanvasRef = useRef(null);

  useEffect(() => {
    let active = true;
    const created = [];
    async function load() {
      const next = { left: "", right: "" };
      if (leftEntry) {
        const bytes = await leftEntry.getBytes();
        if (bytes) {
          const mime =
            leftEntry.ext === "svg"
              ? "image/svg+xml"
              : `image/${leftEntry.ext === "jpg" ? "jpeg" : leftEntry.ext || "png"}`;
          const u = URL.createObjectURL(new Blob([bytes], { type: mime }));
          created.push(u);
          next.left = u;
        }
      }
      if (rightEntry) {
        const bytes = await rightEntry.getBytes();
        if (bytes) {
          const mime =
            rightEntry.ext === "svg"
              ? "image/svg+xml"
              : `image/${rightEntry.ext === "jpg" ? "jpeg" : rightEntry.ext || "png"}`;
          const u = URL.createObjectURL(new Blob([bytes], { type: mime }));
          created.push(u);
          next.right = u;
        }
      }
      if (active) setUrls(next);
    }
    load();
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [leftEntry, rightEntry]);

  useEffect(() => {
    if (mode !== "diff" || !urls.left || !urls.right) return;
    let active = true;
    const imgL = new Image();
    const imgR = new Image();
    let loaded = 0;

    function onLoad() {
      loaded += 1;
      if (loaded < 2 || !active || !diffCanvasRef.current) return;
      const w = Math.max(imgL.naturalWidth || 1, imgR.naturalWidth || 1);
      const h = Math.max(imgL.naturalHeight || 1, imgR.naturalHeight || 1);
      const canvas = diffCanvasRef.current;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");

      const c1 = document.createElement("canvas");
      c1.width = w;
      c1.height = h;
      c1.getContext("2d").drawImage(imgL, 0, 0);

      const c2 = document.createElement("canvas");
      c2.width = w;
      c2.height = h;
      c2.getContext("2d").drawImage(imgR, 0, 0);

      const d1 = c1.getContext("2d").getImageData(0, 0, w, h).data;
      const d2 = c2.getContext("2d").getImageData(0, 0, w, h).data;
      const out = ctx.createImageData(w, h);
      let changedPixels = 0;
      const total = w * h;

      for (let i = 0; i < d1.length; i += 4) {
        const dr = Math.abs(d1[i] - d2[i]);
        const dg = Math.abs(d1[i + 1] - d2[i + 1]);
        const db = Math.abs(d1[i + 2] - d2[i + 2]);
        const da = Math.abs(d1[i + 3] - d2[i + 3]);
        if (dr + dg + db + da > 8) {
          changedPixels += 1;
          out.data[i] = 239;
          out.data[i + 1] = 68;
          out.data[i + 2] = 68;
          out.data[i + 3] = 235;
        } else {
          const gray = Math.round((d1[i] + d1[i + 1] + d1[i + 2]) / 3);
          out.data[i] = gray;
          out.data[i + 1] = gray;
          out.data[i + 2] = gray;
          out.data[i + 3] = 65;
        }
      }
      ctx.putImageData(out, 0, 0);
      setDiffPct(((changedPixels / Math.max(1, total)) * 100).toFixed(2));
    }

    imgL.onload = onLoad;
    imgR.onload = onLoad;
    imgL.src = urls.left;
    imgR.src = urls.right;

    return () => {
      active = false;
    };
  }, [mode, urls.left, urls.right]);

  return (
    <div className="fc-img-inspector">
      <div className="fc-inspector-bar">
        <div className="fc-seg-group">
          <button
            type="button"
            className={mode === "side" ? "is-active" : ""}
            onClick={() => setMode("side")}
          >
            <Columns2 size={14} /> {t("并排对比", "Side by side")}
          </button>
          <button
            type="button"
            className={mode === "curtain" ? "is-active" : ""}
            disabled={!urls.left || !urls.right}
            onClick={() => setMode("curtain")}
          >
            <SlidersHorizontal size={14} /> {t("卷帘对比", "Curtain slider")}
          </button>
          <button
            type="button"
            className={mode === "diff" ? "is-active" : ""}
            disabled={!urls.left || !urls.right}
            onClick={() => setMode("diff")}
          >
            <Layers size={14} /> {t("像素差异", "Pixel diff")}
          </button>
        </div>
        {mode === "diff" && diffPct !== null ? (
          <span className="fc-pill fc-pill--red">
            {t(`差异像素占比：${diffPct}%`, `Changed pixels: ${diffPct}%`)}
          </span>
        ) : null}
      </div>

      {mode === "side" ? (
        <div className="fc-img-side-grid">
          <div className="fc-img-card">
            <div className="fc-img-card__meta">
              <strong>{t("左侧", "Left")}</strong>
              <span>
                {dims.left ? `${dims.left.w} × ${dims.left.h}` : "—"} ·{" "}
                {leftEntry ? formatBytes(leftEntry.size) : "—"}
              </span>
            </div>
            <div className="fc-img-stage">
              {urls.left ? (
                <img
                  src={urls.left}
                  alt={leftEntry?.name || "left"}
                  onLoad={(e) => {
                    const w = e.currentTarget.naturalWidth;
                    const h = e.currentTarget.naturalHeight;
                    setDims((d) => ({
                      ...d,
                      left: { w, h },
                    }));
                  }}
                />
              ) : (
                <span className="fc-muted-note">{t("左侧无此文件", "Missing on left")}</span>
              )}
            </div>
          </div>

          <div className="fc-img-card">
            <div className="fc-img-card__meta">
              <strong>{t("右侧", "Right")}</strong>
              <span>
                {dims.right ? `${dims.right.w} × ${dims.right.h}` : "—"} ·{" "}
                {rightEntry ? formatBytes(rightEntry.size) : "—"}
              </span>
            </div>
            <div className="fc-img-stage">
              {urls.right ? (
                <img
                  src={urls.right}
                  alt={rightEntry?.name || "right"}
                  onLoad={(e) => {
                    const w = e.currentTarget.naturalWidth;
                    const h = e.currentTarget.naturalHeight;
                    setDims((d) => ({
                      ...d,
                      right: { w, h },
                    }));
                  }}
                />
              ) : (
                <span className="fc-muted-note">{t("右侧无此文件", "Missing on right")}</span>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {mode === "curtain" ? (
        <div className="fc-img-curtain-wrap">
          <div className="fc-img-curtain-stage">
            <img src={urls.right} alt="right" className="fc-img-curtain-base" />
            <div
              className="fc-img-curtain-overlay"
              style={{ width: `${curtainPos}%` }}
            >
              <img src={urls.left} alt="left" />
            </div>
            <div
              className="fc-img-curtain-line"
              style={{ left: `${curtainPos}%` }}
            />
          </div>
          <div className="fc-curtain-slider-row">
            <span>{t("左侧", "Left")}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={curtainPos}
              onChange={(e) => setCurtainPos(Number(e.target.value))}
            />
            <span>{t("右侧", "Right")}</span>
          </div>
        </div>
      ) : null}

      {mode === "diff" ? (
        <div className="fc-img-stage fc-img-stage--diff">
          <canvas ref={diffCanvasRef} />
        </div>
      ) : null}
    </div>
  );
}

function HexComparePane({ leftBytes, rightBytes, language }) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const [page, setPage] = useState(0);
  const maxLen = Math.max(leftBytes?.length || 0, rightBytes?.length || 0);
  const totalPages = Math.max(1, Math.ceil(maxLen / HEX_PAGE_SIZE));

  const firstDiffOffset = useMemo(() => {
    for (let i = 0; i < maxLen; i += 1) {
      const a = leftBytes && i < leftBytes.length ? leftBytes[i] : -1;
      const b = rightBytes && i < rightBytes.length ? rightBytes[i] : -1;
      if (a !== b) return i;
    }
    return -1;
  }, [leftBytes, rightBytes, maxLen]);

  const rows = useMemo(() => {
    const start = page * HEX_PAGE_SIZE;
    const end = Math.min(maxLen, start + HEX_PAGE_SIZE);
    const list = [];
    for (let offset = start; offset < end; offset += 16) {
      const len = Math.min(16, end - offset);
      const cells = [];
      for (let i = 0; i < 16; i += 1) {
        const idx = offset + i;
        const lv = leftBytes && idx < leftBytes.length ? leftBytes[idx] : null;
        const rv = rightBytes && idx < rightBytes.length ? rightBytes[idx] : null;
        cells.push({
          lv,
          rv,
          diff: idx < end && lv !== rv,
          inRange: i < len,
        });
      }
      list.push({ offset, cells });
    }
    return list;
  }, [leftBytes, rightBytes, maxLen, page]);

  const toHex = (b) =>
    b === null ? "  " : b.toString(16).toUpperCase().padStart(2, "0");
  const toAscii = (b) =>
    b === null ? " " : b >= 32 && b <= 126 ? String.fromCharCode(b) : ".";

  return (
    <div className="fc-hex-inspector">
      <div className="fc-inspector-bar">
        <div className="fc-hex-pager">
          <button
            type="button"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            <ChevronLeft size={14} />
          </button>
          <span>
            {t(
              `第 ${page + 1} / ${totalPages} 页（共 ${formatBytes(maxLen)}）`,
              `Page ${page + 1} / ${totalPages} (${formatBytes(maxLen)})`,
            )}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          >
            <ChevronRight size={14} />
          </button>
        </div>
        {firstDiffOffset >= 0 ? (
          <button
            type="button"
            className="fc-btn fc-btn--secondary"
            onClick={() => setPage(Math.floor(firstDiffOffset / HEX_PAGE_SIZE))}
          >
            {t(
              `跳转到首个差异 (0x${firstDiffOffset.toString(16).toUpperCase()})`,
              `Jump to first diff (0x${firstDiffOffset.toString(16).toUpperCase()})`,
            )}
          </button>
        ) : (
          <span className="fc-pill">{t("字节完全一致", "Identical bytes")}</span>
        )}
      </div>

      <div className="fc-hex-scroll">
        <table className="fc-hex-table">
          <thead>
            <tr>
              <th>{t("偏移", "Offset")}</th>
              <th>{t("左侧 Hex", "Left Hex")}</th>
              <th>{t("左侧 ASCII", "ASCII")}</th>
              <th>{t("右侧 Hex", "Right Hex")}</th>
              <th>{t("右侧 ASCII", "ASCII")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.offset}>
                <td className="fc-hex-off">
                  {r.offset.toString(16).toUpperCase().padStart(8, "0")}
                </td>
                <td className="fc-hex-bytes">
                  {r.cells.map((c, idx) => (
                    <span
                      key={idx}
                      className={c.diff ? "is-diff" : ""}
                    >
                      {toHex(c.lv)}
                    </span>
                  ))}
                </td>
                <td className="fc-hex-ascii">
                  {r.cells.map((c, idx) => (
                    <span key={idx} className={c.diff ? "is-diff" : ""}>
                      {toAscii(c.lv)}
                    </span>
                  ))}
                </td>
                <td className="fc-hex-bytes">
                  {r.cells.map((c, idx) => (
                    <span
                      key={idx}
                      className={c.diff ? "is-diff" : ""}
                    >
                      {toHex(c.rv)}
                    </span>
                  ))}
                </td>
                <td className="fc-hex-ascii">
                  {r.cells.map((c, idx) => (
                    <span key={idx} className={c.diff ? "is-diff" : ""}>
                      {toAscii(c.rv)}
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FolderCompareInspector({
  pair,
  onCopyPairSide,
  onClose,
  language,
}) {
  const isEn = language === "en";
  const t = (zh, en) => (isEn ? en : zh);
  const leftEntry = pair.left;
  const rightEntry = pair.right;

  const defaultTab = useMemo(
    () => detectKind(leftEntry, rightEntry),
    [leftEntry, rightEntry],
  );
  const [viewType, setViewType] = useState(defaultTab);
  const [encoding, setEncoding] = useState("auto");
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [onlyDiffs, setOnlyDiffs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bytesPair, setBytesPair] = useState({ left: null, right: null });
  const [textPair, setTextPair] = useState({ left: "", right: "" });
  const [hunkIndex, setHunkIndex] = useState(-1);

  const leftEditorRef = useRef(null);
  const rightEditorRef = useRef(null);
  const syncGroupId = useMemo(
    () => `fc-inspector-${Math.random().toString(36).slice(2, 8)}`,
    [],
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [lBytes, rBytes] = await Promise.all([
          leftEntry ? leftEntry.getBytes() : Promise.resolve(null),
          rightEntry ? rightEntry.getBytes() : Promise.resolve(null),
        ]);
        if (!active) return;
        setBytesPair({ left: lBytes, right: rBytes });

        if (defaultTab === "text") {
          const readTextSide = async (entry, bytes) => {
            if (!entry || !bytes) return "";
            const file = new File([bytes], entry.name, {
              lastModified: entry.lastModified || Date.now(),
            });
            try {
              const doc = await readCompareFile(file, encoding);
              return doc.text;
            } catch {
              return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
            }
          };
          const [lt, rt] = await Promise.all([
            readTextSide(leftEntry, lBytes),
            readTextSide(rightEntry, rBytes),
          ]);
          if (!active) return;
          setTextPair({ left: lt, right: rt });
        }
      } catch (err) {
        if (active) setError(err?.message || String(err));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [defaultTab, encoding, leftEntry, rightEntry]);

  const comparison = useMemo(() => {
    if (viewType !== "text") return null;
    return compareTexts(textPair.left, textPair.right, {
      ...DEFAULT_RULES,
      leadingWhitespace: !ignoreWhitespace,
      embeddedWhitespace: !ignoreWhitespace,
      trailingWhitespace: !ignoreWhitespace,
      caseSensitive: !ignoreCase,
      compareEndings: false,
    });
  }, [ignoreCase, ignoreWhitespace, textPair.left, textPair.right, viewType]);

  const visibleRows = useMemo(() => {
    if (!comparison) return [];
    if (!onlyDiffs) {
      return comparison.rows
        .map((row, idx) => (row.hiddenTerminal ? -1 : idx))
        .filter((idx) => idx >= 0);
    }
    const visSet = new Set(
      getVisibleRows(comparison, {
        filter: "diffs",
        context: 2,
        ignoreMinor: ignoreWhitespace,
      }),
    );
    return comparison.rows
      .map((row, idx) => (visSet.has(row) ? idx : -1))
      .filter((idx) => idx >= 0);
  }, [comparison, ignoreWhitespace, onlyDiffs]);

  const hunks = useMemo(() => {
    if (!comparison?.rows) return [];
    const list = [];
    let current = null;
    for (let i = 0; i < comparison.rows.length; i += 1) {
      const row = comparison.rows[i];
      if (row.status && row.status !== "same") {
        if (!current) {
          current = { start: i, row };
          list.push(current);
        }
      } else {
        current = null;
      }
    }
    return list;
  }, [comparison]);

  function jumpHunk(delta) {
    if (!hunks.length) return;
    const next =
      hunkIndex < 0
        ? delta > 0
          ? 0
          : hunks.length - 1
        : (hunkIndex + delta + hunks.length) % hunks.length;
    setHunkIndex(next);
    const targetRow = hunks[next].row;
    if (targetRow.left !== null) {
      leftEditorRef.current?.goToLine?.(targetRow.left);
    }
    if (targetRow.right !== null) {
      rightEditorRef.current?.goToLine?.(targetRow.right);
    }
  }

  const fileName = leftEntry?.relPath || rightEntry?.relPath || "";

  return (
    <FolderDialog
      title={t(`文件差异预览：${fileName}`, `File Inspector: ${fileName}`)}
      onClose={onClose}
      size="xl"
    >
      <div className="fc-inspector-top">
        <div className="fc-seg-group">
          <button
            type="button"
            className={viewType === "text" ? "is-active" : ""}
            onClick={() => setViewType("text")}
          >
            <FileCode size={14} /> {t("文本对比", "Text Diff")}
          </button>
          {defaultTab === "image" ? (
            <button
              type="button"
              className={viewType === "image" ? "is-active" : ""}
              onClick={() => setViewType("image")}
            >
              <ImageIcon size={14} /> {t("图片对比", "Image Diff")}
            </button>
          ) : null}
          <button
            type="button"
            className={viewType === "binary" ? "is-active" : ""}
            onClick={() => setViewType("binary")}
          >
            {t("十六进制", "Hex")}
          </button>
        </div>

        <div className="fc-inspector-actions">
          {leftEntry && onCopyPairSide ? (
            <button
              type="button"
              className="fc-btn fc-btn--secondary"
              onClick={() => onCopyPairSide(pair, "right")}
            >
              {t("复制左 → 右", "Copy L → R")} <ArrowRight size={13} />
            </button>
          ) : null}
          {rightEntry && onCopyPairSide ? (
            <button
              type="button"
              className="fc-btn fc-btn--secondary"
              onClick={() => onCopyPairSide(pair, "left")}
            >
              <ArrowLeft size={13} /> {t("复制右 → 左", "Copy R → L")}
            </button>
          ) : null}
          {bytesPair.left ? (
            <button
              type="button"
              className="fc-btn fc-btn--ghost"
              onClick={() =>
                triggerBlobDownload(
                  new Blob([bytesPair.left]),
                  leftEntry?.name || "left-file",
                )
              }
            >
              <Download size={13} /> {t("下载左", "Left")}
            </button>
          ) : null}
          {bytesPair.right ? (
            <button
              type="button"
              className="fc-btn fc-btn--ghost"
              onClick={() =>
                triggerBlobDownload(
                  new Blob([bytesPair.right]),
                  rightEntry?.name || "right-file",
                )
              }
            >
              <Download size={13} /> {t("下载右", "Right")}
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="fc-loading-box">
          <Loader2 size={20} className="fc-spin" />
          <span>{t("正在加载文件内容…", "Loading file contents…")}</span>
        </div>
      ) : error ? (
        <div className="fc-error-banner">{error}</div>
      ) : null}

      {!loading && !error && viewType === "image" ? (
        <ImageComparePane
          leftEntry={leftEntry}
          rightEntry={rightEntry}
          language={language}
        />
      ) : null}

      {!loading && !error && viewType === "binary" ? (
        <HexComparePane
          leftBytes={bytesPair.left}
          rightBytes={bytesPair.right}
          language={language}
        />
      ) : null}

      {!loading && !error && viewType === "text" && comparison ? (
        <div className="fc-text-inspector">
          <div className="fc-inspector-bar">
            <div className="fc-text-controls">
              <select
                value={encoding}
                onChange={(e) => setEncoding(e.target.value)}
                aria-label="Encoding"
              >
                <option value="auto">{t("自动编码", "Auto encoding")}</option>
                {ENCODINGS.map((enc) => (
                  <option key={enc.id} value={enc.id}>
                    {enc.label}
                  </option>
                ))}
              </select>
              <label className="fc-mini-check">
                <input
                  type="checkbox"
                  checked={ignoreWhitespace}
                  onChange={(e) => setIgnoreWhitespace(e.target.checked)}
                />
                <span>{t("忽略空白", "Ignore whitespace")}</span>
              </label>
              <label className="fc-mini-check">
                <input
                  type="checkbox"
                  checked={ignoreCase}
                  onChange={(e) => setIgnoreCase(e.target.checked)}
                />
                <span>{t("忽略大小写", "Ignore case")}</span>
              </label>
              <label className="fc-mini-check">
                <input
                  type="checkbox"
                  checked={onlyDiffs}
                  onChange={(e) => setOnlyDiffs(e.target.checked)}
                />
                <span>{t("仅看差异", "Diffs only")}</span>
              </label>
            </div>
            <div className="fc-text-nav">
              <span className="fc-pill">
                {t(`差异区段 ${hunks.length}`, `Hunks: ${hunks.length}`)}
              </span>
              <button
                type="button"
                className="fc-btn fc-btn--ghost"
                disabled={!hunks.length}
                onClick={() => jumpHunk(-1)}
              >
                <ArrowUp size={13} /> {t("上一区段", "Prev")}
              </button>
              <button
                type="button"
                className="fc-btn fc-btn--ghost"
                disabled={!hunks.length}
                onClick={() => jumpHunk(1)}
              >
                <ArrowDown size={13} /> {t("下一区段", "Next")}
              </button>
            </div>
          </div>

          <div className="fc-text-panes">
            <div className="fc-text-pane">
              <div className="fc-text-pane__head">
                <strong>{t("左侧", "Left")}</strong>
                <span>{leftEntry ? formatBytes(leftEntry.size) : t("（不存在）", "(Missing)")}</span>
              </div>
              <div className="fc-text-pane__editor">
                <TextCompareEditor
                  ref={leftEditorRef}
                  documentId={`left-${leftEntry?.relPath || "empty"}`}
                  side="left"
                  text={textPair.left}
                  result={comparison}
                  visibleRows={visibleRows}
                  selectedRow={hunkIndex >= 0 ? hunks[hunkIndex]?.start : -1}
                  settings={{
                    lineNumbers: true,
                    whitespace: false,
                    syntax: true,
                    wrap: false,
                    fontSize: 12,
                    tabSize: 4,
                    spaces: false,
                    ruler: false,
                    sync: true,
                    syncGroup: syncGroupId,
                  }}
                  readOnly
                  language={language}
                  onChange={() => {}}
                />
              </div>
            </div>

            <div className="fc-text-pane">
              <div className="fc-text-pane__head">
                <strong>{t("右侧", "Right")}</strong>
                <span>{rightEntry ? formatBytes(rightEntry.size) : t("（不存在）", "(Missing)")}</span>
              </div>
              <div className="fc-text-pane__editor">
                <TextCompareEditor
                  ref={rightEditorRef}
                  documentId={`right-${rightEntry?.relPath || "empty"}`}
                  side="right"
                  text={textPair.right}
                  result={comparison}
                  visibleRows={visibleRows}
                  selectedRow={hunkIndex >= 0 ? hunks[hunkIndex]?.start : -1}
                  settings={{
                    lineNumbers: true,
                    whitespace: false,
                    syntax: true,
                    wrap: false,
                    fontSize: 12,
                    tabSize: 4,
                    spaces: false,
                    ruler: false,
                    sync: true,
                    syncGroup: syncGroupId,
                  }}
                  readOnly
                  language={language}
                  onChange={() => {}}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </FolderDialog>
  );
}
