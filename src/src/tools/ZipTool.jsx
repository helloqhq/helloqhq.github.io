import { useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  Copy,
  Download,
  Eye,
  FileArchive,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  Image as ImageIcon,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { Button, Card, CardContent, Field, Input, Select, StatGrid } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  createZipArchive,
  formatZipBytes,
  inspectZipBuffer,
  readZipEntryPreview,
  sanitizeExtractFilename,
} from "../lib/zip-archive";
import "./local-tools.css";
import "./zip-tool.css";

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ZipTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("extract"); // "extract" | "pack"

  // Extract state
  const [archiveName, setArchiveName] = useState("");
  const [zipData, setZipData] = useState(null); // { zip, entries, stats }
  const [query, setQuery] = useState("");
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [preview, setPreview] = useState(null); // { type, text?, url?, size?, mime? }
  const [busy, setBusy] = useState(false);

  // Pack state
  const [packItems, setPackItems] = useState([]); // [{ id, path, size, data }]
  const [packName, setPackName] = useState("archive.zip");
  const [compressionLevel, setCompressionLevel] = useState(6);

  const [error, setError] = useState("");
  const previewUrlRef = useRef("");

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = "";
    }
  }

  useEffect(() => () => clearPreviewUrl(), []);

  async function openArchiveBuffer(buffer, name) {
    clearPreviewUrl();
    setSelectedEntry(null);
    setPreview(null);
    setError("");
    setBusy(true);
    try {
      const inspected = await inspectZipBuffer(buffer);
      setArchiveName(name);
      setZipData(inspected);
      setQuery("");
      toast(t(`已解析 ${inspected.stats.fileCount} 个文件`, `Loaded ${inspected.stats.fileCount} files`), "success");
    } catch (err) {
      setZipData(null);
      const msg =
        err?.message === "ARCHIVE_TOO_LARGE"
          ? t("压缩包超过 100 MB 上限。", "Archive exceeds the 100 MB limit.")
          : err?.message === "TOO_MANY_ENTRIES"
            ? t("压缩包条目超过 2,000 个上限。", "Archive exceeds the 2,000-entry limit.")
            : t("无法读取该 ZIP 文件，请确认格式有效且未损坏或加密。", "Cannot open this ZIP file. Ensure it is a valid, unencrypted archive.");
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleZipUpload(file) {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    await openArchiveBuffer(buffer, file.name);
  }

  async function loadSampleArchive() {
    const sampleBytes = await createZipArchive([
      {
        path: "README.md",
        data: "# UTool Sample Archive\n\nThis ZIP was generated locally in your browser.\n",
      },
      {
        path: "config/settings.json",
        data: JSON.stringify({ app: "UTool", version: 1, localOnly: true }, null, 2),
      },
      {
        path: "notes/todo.txt",
        data: "1. Inspect archive contents\n2. Preview UTF-8 files\n3. Extract single file locally\n",
      },
    ]);
    await openArchiveBuffer(sampleBytes, "sample-project.zip");
  }

  async function handleSelectEntry(entry) {
    if (!zipData || entry.dir) return;
    clearPreviewUrl();
    setSelectedEntry(entry);
    try {
      const res = await readZipEntryPreview(zipData.zip, entry);
      if (res.type === "image") {
        const blob = new Blob([res.bytes], { type: res.mime });
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreview({ type: "image", url, size: res.bytes.byteLength });
      } else {
        setPreview(res);
      }
    } catch {
      setPreview({ type: "error" });
    }
  }

  async function downloadSingleEntry(entry) {
    if (!zipData || entry.dir) return;
    try {
      const fileObj = zipData.zip.file(entry.path);
      if (!fileObj) return;
      const blob = await fileObj.async("blob");
      triggerDownload(blob, sanitizeExtractFilename(entry.path));
    } catch {
      toast(t("提取文件失败（可能使用了不支持的加密方式）。", "Failed to extract entry (possibly encrypted)."), "error");
    }
  }

  const filteredEntries = useMemo(() => {
    if (!zipData) return [];
    const q = query.trim().toLowerCase();
    if (!q) return zipData.entries;
    return zipData.entries.filter((entry) => entry.path.toLowerCase().includes(q));
  }, [zipData, query]);

  async function addFilesToPack(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setError("");
    const added = [];
    for (const f of files) {
      if (f.size > 50 * 1024 * 1024) continue;
      const buf = new Uint8Array(await f.arrayBuffer());
      added.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        path: f.webkitRelativePath || f.name,
        size: buf.byteLength,
        data: buf,
      });
    }
    if (!added.length) {
      setError(t("未能读取文件或单文件超过 50 MB。", "Could not read files (max 50 MB per file)."));
      return;
    }
    setPackItems((prev) => [...prev, ...added]);
  }

  function loadPackSample() {
    setError("");
    const enc = new TextEncoder();
    setPackItems([
      {
        id: "p1",
        path: "hello.txt",
        size: 32,
        data: enc.encode("Hello from UTool ZIP Packager!\n"),
      },
      {
        id: "p2",
        path: "data/sample.json",
        size: 31,
        data: enc.encode('{"tool":"zip","local":true}\n'),
      },
    ]);
  }

  async function buildAndDownloadZip() {
    if (!packItems.length) {
      setError(t("请先添加至少 1 个文件。", "Add at least 1 file first."));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const bytes = await createZipArchive(packItems, compressionLevel);
      const safeName = (packName.trim() || "archive").replace(/\.zip$/i, "") + ".zip";
      triggerDownload(new Blob([bytes], { type: "application/zip" }), safeName);
      toast(t("ZIP 已生成并开始下载", "ZIP archive generated"), "success");
    } catch {
      setError(t("生成 ZIP 失败。", "Failed to create ZIP archive."));
    } finally {
      setBusy(false);
    }
  }

  const ratioPercent = useMemo(() => {
    if (!zipData || !zipData.stats.totalUncompressed) return "0%";
    const saved = 1 - zipData.stats.totalCompressed / zipData.stats.totalUncompressed;
    return `${Math.max(0, saved * 100).toFixed(1)}%`;
  }, [zipData]);

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="zip-tool__tabs" role="tablist" aria-label={t("ZIP 模式", "ZIP modes")}>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "extract"}
            className={`zip-tool__tab ${mode === "extract" ? "zip-tool__tab--active" : ""}`.trim()}
            onClick={() => {
              setMode("extract");
              setError("");
            }}
          >
            <FolderOpen size={16} />
            {t("ZIP 解压与预览", "Explore & Extract ZIP")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "pack"}
            className={`zip-tool__tab ${mode === "pack" ? "zip-tool__tab--active" : ""}`.trim()}
            onClick={() => {
              setMode("pack");
              setError("");
            }}
          >
            <FileArchive size={16} />
            {t("多文件打包成 ZIP", "Create ZIP Archive")}
          </button>
        </div>

        {error ? (
          <p role="status" className="local-tool__error">
            {error}
          </p>
        ) : null}

        {mode === "extract" ? (
          <>
            <div
              className="local-tool__drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleZipUpload(e.dataTransfer.files?.[0]);
              }}
            >
              <Upload size={22} />
              <p className="local-tool__note">
                {t("拖拽 .zip 文件到这里，或点击选择（上限 100 MB，纯本地解压）", "Drop a .zip archive here or select a file (up to 100 MB, 100% local)")}
              </p>
              <input
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                aria-label={t("选择 ZIP 文件", "Choose ZIP file")}
                onChange={(e) => {
                  handleZipUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="button-row">
              <Button type="button" variant="outline" disabled={busy} onClick={loadSampleArchive}>
                <FlaskConical size={16} />
                {t("加载示例 ZIP", "Load sample ZIP")}
              </Button>
              {zipData ? (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    clearPreviewUrl();
                    setZipData(null);
                    setSelectedEntry(null);
                    setPreview(null);
                    setArchiveName("");
                    setError("");
                  }}
                >
                  <Trash2 size={16} />
                  {t("清空", "Clear")}
                </Button>
              ) : null}
            </div>

            {zipData ? (
              <>
                <StatGrid
                  compact
                  items={[
                    { label: t("归档文件", "Archive"), value: archiveName },
                    { label: t("文件 / 目录", "Files / Dirs"), value: `${zipData.stats.fileCount} / ${zipData.stats.dirCount}` },
                    { label: t("压缩包大小", "Archive size"), value: formatZipBytes(zipData.stats.archiveBytes) },
                    { label: t("平均压缩率", "Space saved"), value: ratioPercent },
                  ]}
                />

                <Field label={t("按路径筛选条目", "Filter entries by path")} htmlFor="zip-filter">
                  <div style={{ position: "relative" }}>
                    <Input
                      id="zip-filter"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t("输入文件名或扩展名，如 .json", "Type filename or extension, e.g. .json")}
                    />
                  </div>
                </Field>

                <div className="zip-tool__split">
                  <div className="zip-tool__list">
                    <div className="zip-tool__list-scroll">
                      {filteredEntries.length === 0 ? (
                        <p className="local-tool__note" style={{ padding: 14 }}>
                          {t("没有匹配的压缩包条目。", "No matching entries found.")}
                        </p>
                      ) : (
                        filteredEntries.map((entry) => {
                          const isSelected = selectedEntry?.path === entry.path;
                          return (
                            <div
                              key={entry.path}
                              className={`zip-tool__row ${isSelected ? "zip-tool__row--selected" : ""}`.trim()}
                            >
                              <button
                                type="button"
                                className="zip-tool__entry-btn"
                                disabled={entry.dir}
                                onClick={() => handleSelectEntry(entry)}
                                title={entry.path}
                              >
                                {entry.dir ? (
                                  <Folder size={15} />
                                ) : entry.kind === "image" ? (
                                  <ImageIcon size={15} />
                                ) : (
                                  <FileText size={15} />
                                )}
                                <span className="zip-tool__entry-name">{entry.path}</span>
                              </button>
                              <span className="zip-tool__entry-meta">
                                {!entry.dir ? (
                                  <>
                                    <span>{formatZipBytes(entry.uncompressedSize)}</span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleSelectEntry(entry)}
                                      aria-label={t("预览", "Preview")}
                                    >
                                      <Eye size={14} />
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => downloadSingleEntry(entry)}
                                      aria-label={t("下载文件", "Download entry")}
                                    >
                                      <Download size={14} />
                                    </Button>
                                  </>
                                ) : (
                                  <span>{t("目录", "DIR")}</span>
                                )}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  <div className="zip-tool__preview">
                    {selectedEntry ? (
                      <>
                        <div className="unit-converter__controls-row">
                          <strong style={{ fontSize: "0.85rem", fontFamily: "var(--font-mono)", overflowWrap: "anywhere" }}>
                            {selectedEntry.path}
                          </strong>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => downloadSingleEntry(selectedEntry)}
                          >
                            <Download size={14} />
                            {t("提取下载", "Extract")}
                          </Button>
                        </div>

                        {preview?.type === "text" ? (
                          <>
                            <pre className="zip-tool__preview-code">{preview.text}</pre>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                copyText(preview.text)
                                  .then(() => toast(t("已复制文本内容", "Copied text"), "success"))
                                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                              }
                            >
                              <Copy size={14} />
                              {t("复制文件内容", "Copy content")}
                            </Button>
                          </>
                        ) : preview?.type === "image" ? (
                          <img
                            className="zip-tool__preview-image"
                            src={preview.url}
                            alt={selectedEntry.name}
                          />
                        ) : preview?.type === "too-large" ? (
                          <p className="local-tool__note">
                            {t("文件体积较大，已跳过在线预览，请直接点击“提取下载”。", "File is too large for inline preview. Click Extract to download it.")}
                          </p>
                        ) : (
                          <p className="local-tool__note">
                            {t("该条目为二进制文件，可直接点击“提取下载”保存到本地。", "Binary entry detected. Click Extract to save it locally.")}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="local-tool__note">
                        {t("点击左侧任意文件即可预览文本/图片或单独提取下载。", "Select any file on the left to preview text/images or extract it.")}
                      </p>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </>
        ) : (
          <>
            <div
              className="local-tool__drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addFilesToPack(e.dataTransfer.files);
              }}
            >
              <Archive size={22} />
              <p className="local-tool__note">
                {t("拖拽多个文件到这里打包（单文件上限 50 MB）", "Drop files here to bundle into a ZIP archive (max 50 MB each)")}
              </p>
              <input
                type="file"
                multiple
                aria-label={t("选择待打包文件", "Select files to archive")}
                onChange={(e) => {
                  addFilesToPack(e.target.files);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="zip-tool__pack-controls">
              <Field label={t("输出文件名", "Archive filename")} htmlFor="zip-pack-name">
                <Input
                  id="zip-pack-name"
                  value={packName}
                  onChange={(e) => setPackName(e.target.value)}
                  placeholder="archive.zip"
                />
              </Field>
              <Field label={t("压缩级别", "Compression level")} htmlFor="zip-pack-level">
                <Select
                  id="zip-pack-level"
                  value={compressionLevel}
                  onChange={(e) => setCompressionLevel(Number(e.target.value))}
                >
                  <option value={0}>{t("0 - 仅打包不压缩 (最快)", "0 - Store only (fastest)")}</option>
                  <option value={3}>{t("3 - 快速压缩", "3 - Fast")}</option>
                  <option value={6}>{t("6 - 标准压缩 (推荐)", "6 - Standard (recommended)")}</option>
                  <option value={9}>{t("9 - 最高压缩率", "9 - Maximum")}</option>
                </Select>
              </Field>
            </div>

            <div className="button-row">
              <Button type="button" disabled={busy || packItems.length === 0} onClick={buildAndDownloadZip}>
                <Download size={16} />
                {busy ? t("正在生成 ZIP…", "Packing ZIP…") : t("生成并下载 ZIP", "Build & Download ZIP")}
              </Button>
              <Button type="button" variant="outline" onClick={loadPackSample}>
                <FlaskConical size={16} />
                {t("加载示例文件", "Load sample files")}
              </Button>
              <Button type="button" variant="ghost" disabled={packItems.length === 0} onClick={() => setPackItems([])}>
                <Trash2 size={16} />
                {t("清空列表", "Clear list")}
              </Button>
            </div>

            {packItems.length > 0 ? (
              <div className="zip-tool__list">
                {packItems.map((item, idx) => (
                  <div key={item.id} className="zip-tool__row">
                    <span className="zip-tool__entry-name">{item.path}</span>
                    <span className="zip-tool__entry-meta">
                      <span>{formatZipBytes(item.size)}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPackItems((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={t("移除", "Remove")}
                      >
                        <Trash2 size={14} />
                      </Button>
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </>
        )}

        <p className="local-tool__note">
          {t(
            "压缩与解压全部在浏览器本地内存中完成，绝不上传任何压缩包或文件；暂不支持解密带密码保护的 ZIP。",
            "All ZIP inspection, extraction, and creation happen locally in memory. Encrypted archives are not supported.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
