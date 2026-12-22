import { useMemo, useRef, useState } from "react";
import { Copy, FileSearch, Search, Upload } from "lucide-react";
import { Badge, Button, Card, CardContent, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  HEADER_GROUPS,
  HTTP_HEADERS,
  MIME_CATEGORIES,
  MIME_TYPES,
  detectMimeByFilename,
  filterHttpHeaders,
  filterMimeTypes,
} from "../lib/mime-type-lookup";
import "./local-tools.css";
import "./mime-type-lookup.css";

export function MimeTypeLookupTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [view, setView] = useState("mime");
  const [query, setQuery] = useState("");
  const [mimeCategory, setMimeCategory] = useState("all");
  const [headerGroup, setHeaderGroup] = useState("all");
  const [headerDirection, setHeaderDirection] = useState("all");

  const [probeInput, setProbeInput] = useState("report-2026.xlsx");
  const [localFileMeta, setLocalFileMeta] = useState(null);

  const mimeRows = useMemo(
    () => filterMimeTypes({ query, category: mimeCategory }),
    [query, mimeCategory],
  );

  const headerRows = useMemo(
    () => filterHttpHeaders({ query, group: headerGroup, direction: headerDirection }),
    [query, headerGroup, headerDirection],
  );

  const detection = useMemo(() => detectMimeByFilename(probeInput), [probeInput]);

  async function handleCopy(text, label) {
    if (!text) return;
    try {
      await copyText(text);
      toast(t(`已复制 ${label || text}`, `Copied ${label || text}`), "success");
    } catch {
      toast(t("复制失败，请手动复制。", "Copy failed. Please copy manually."), "error");
    }
  }

  function handleLocalFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setProbeInput(file.name);
    setLocalFileMeta({
      name: file.name,
      size: file.size,
      browserType: file.type || t("(浏览器未返回)", "(empty)"),
    });
    event.target.value = "";
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="mime-tool__tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={view === "mime"}
            className={`mime-tool__tab ${view === "mime" ? "mime-tool__tab--active" : ""}`}
            onClick={() => {
              setView("mime");
              setQuery("");
            }}
          >
            {t(`MIME Type / Content-Type 对照表 (${MIME_TYPES.length})`, `MIME / Content-Type Table (${MIME_TYPES.length})`)}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "headers"}
            className={`mime-tool__tab ${view === "headers" ? "mime-tool__tab--active" : ""}`}
            onClick={() => {
              setView("headers");
              setQuery("");
            }}
          >
            {t(`常用 HTTP 请求/响应头速查 (${HTTP_HEADERS.length})`, `HTTP Headers Reference (${HTTP_HEADERS.length})`)}
          </button>
        </div>

        {/* Filename / Local File MIME Probe */}
        <section className="mime-tool__probe">
          <div className="mime-tool__probe-head">
            <span className="mime-tool__probe-title">
              <FileSearch size={15} />
              {t("文件名 / 本地文件 Content-Type 智能识别", "Detect Content-Type from Filename or Local File")}
            </span>
            <div>
              <input ref={fileInputRef} type="file" className="mime-tool__hidden-input" onChange={handleLocalFile} />
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload size={14} />
                {t("选择本地文件检测", "Inspect Local File")}
              </Button>
            </div>
          </div>

          <div className="mime-tool__probe-row">
            <Input
              mono
              value={probeInput}
              onChange={(e) => {
                setProbeInput(e.target.value);
                setLocalFileMeta(null);
              }}
              placeholder={t("输入文件名或后缀，如 archive.tar.gz、module.wasm、.webp", "Enter filename or ext, e.g. module.wasm, .webp")}
            />
            {detection ? (
              <div className="mime-tool__probe-quick">
                <Button variant="secondary" size="sm" onClick={() => handleCopy(detection.mime, "MIME")}>
                  <Copy size={13} />
                  MIME
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleCopy(detection.contentTypeHeader, "Content-Type")}>
                  <Copy size={13} />
                  Header
                </Button>
                <Button variant="secondary" size="sm" onClick={() => handleCopy(detection.nginxLine, "Nginx types")}>
                  <Copy size={13} />
                  Nginx
                </Button>
              </div>
            ) : null}
          </div>

          {detection ? (
            <div className="mime-tool__probe-result">
              <div className="mime-tool__probe-item">
                <span>{t("推荐 Content-Type", "Recommended Content-Type")}</span>
                <code>{detection.contentTypeHeader}</code>
              </div>
              <div className="mime-tool__probe-item">
                <span>{t("下载附件头", "Download Header")}</span>
                <code>{detection.dispositionHeader}</code>
              </div>
              <div className="mime-tool__probe-item">
                <span>{t("匹配状态", "Match Status")}</span>
                <div>
                  <Badge tone={detection.matched ? "success" : "default"}>
                    {detection.matched
                      ? `${detection.ext} · ${language === "en" ? detection.entry.en : detection.entry.zh}`
                      : t("未知后缀，已回退 application/octet-stream", "Unknown ext, fallback to octet-stream")}
                  </Badge>
                  {localFileMeta ? (
                    <span className="mime-tool__browser-type">
                      {t(`浏览器检测 file.type: ${localFileMeta.browserType}`, `Browser file.type: ${localFileMeta.browserType}`)}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          ) : null}
        </section>

        {/* Search & Filter */}
        <div className="mime-tool__filters">
          <div className="mime-tool__search-wrap">
            <Search size={15} className="mime-tool__search-icon" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mime-tool__search-input"
              placeholder={
                view === "mime"
                  ? t("搜索扩展名（如 .xlsx / svg / wasm）、MIME Type 或中文说明...", "Search extension (.xlsx, svg, wasm), MIME type, or description...")
                  : t("搜索 Header 名称（如 Cache-Control / CORS / ETag）或用途...", "Search header name (Cache-Control, CORS, ETag) or usage...")
              }
            />
          </div>

          {view === "mime" ? (
            <div className="mime-tool__pills">
              {MIME_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`mime-tool__pill ${mimeCategory === cat.id ? "mime-tool__pill--active" : ""}`}
                  onClick={() => setMimeCategory(cat.id)}
                >
                  {language === "en" ? cat.en : cat.zh}
                </button>
              ))}
            </div>
          ) : (
            <div className="mime-tool__header-filters">
              <div className="mime-tool__pills">
                {HEADER_GROUPS.map((grp) => (
                  <button
                    key={grp.id}
                    type="button"
                    className={`mime-tool__pill ${headerGroup === grp.id ? "mime-tool__pill--active" : ""}`}
                    onClick={() => setHeaderGroup(grp.id)}
                  >
                    {language === "en" ? grp.en : grp.zh}
                  </button>
                ))}
              </div>
              <div className="mime-tool__pills">
                {[
                  { id: "all", zh: "全部方向", en: "All Directions" },
                  { id: "request", zh: "请求头", en: "Request" },
                  { id: "response", zh: "响应头", en: "Response" },
                ].map((dir) => (
                  <button
                    key={dir.id}
                    type="button"
                    className={`mime-tool__pill ${headerDirection === dir.id ? "mime-tool__pill--active" : ""}`}
                    onClick={() => setHeaderDirection(dir.id)}
                  >
                    {language === "en" ? dir.en : dir.zh}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {view === "mime" ? (
          <div className="local-tool__table-scroll">
            <table className="local-tool__table mime-tool__table">
              <thead>
                <tr>
                  <th>{t("扩展名", "Extension")}</th>
                  <th>MIME Type / Content-Type</th>
                  <th>{t("说明", "Description")}</th>
                  <th>{t("快捷复制", "Copy")}</th>
                </tr>
              </thead>
              <tbody>
                {mimeRows.map((row) => (
                  <tr key={`${row.ext}-${row.mime}`}>
                    <td>
                      <code className="mime-tool__ext">{row.ext}</code>
                      {row.aliases.length > 0 ? (
                        <div className="mime-tool__aliases">{row.aliases.join(" ")}</div>
                      ) : null}
                    </td>
                    <td>
                      <code>{row.mime}</code>
                    </td>
                    <td>{language === "en" ? row.en : row.zh}</td>
                    <td>
                      <div className="mime-tool__row-actions">
                        <button
                          type="button"
                          className="mime-tool__copy-btn"
                          onClick={() => handleCopy(row.mime, row.mime)}
                        >
                          <Copy size={12} />
                          MIME
                        </button>
                        <button
                          type="button"
                          className="mime-tool__copy-btn"
                          onClick={() => handleCopy(`Content-Type: ${row.mime}`, `Content-Type: ${row.mime}`)}
                        >
                          Header
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {mimeRows.length === 0 ? (
              <p className="local-tool__note">{t("未找到匹配的 MIME Type。", "No matching MIME types found.")}</p>
            ) : null}
          </div>
        ) : (
          <div className="local-tool__table-scroll">
            <table className="local-tool__table mime-tool__table">
              <thead>
                <tr>
                  <th>Header</th>
                  <th>{t("方向", "Direction")}</th>
                  <th>{t("作用说明与规范示例", "Description & Example")}</th>
                  <th>{t("复制", "Copy")}</th>
                </tr>
              </thead>
              <tbody>
                {headerRows.map((row) => (
                  <tr key={row.name}>
                    <td>
                      <code className="mime-tool__ext">{row.name}</code>
                    </td>
                    <td>
                      <Badge tone={row.direction === "request" ? "default" : row.direction === "response" ? "success" : "warning"}>
                        {row.direction === "request"
                          ? t("请求头", "Request")
                          : row.direction === "response"
                            ? t("响应头", "Response")
                            : t("请求/响应", "Both")}
                      </Badge>
                    </td>
                    <td>
                      <div>{language === "en" ? row.en : row.zh}</div>
                      <code className="mime-tool__header-example">{row.example}</code>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="mime-tool__copy-btn"
                        onClick={() => handleCopy(row.example, row.name)}
                      >
                        <Copy size={12} />
                        {t("示例", "Copy")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {headerRows.length === 0 ? (
              <p className="local-tool__note">{t("未找到匹配的 HTTP Header。", "No matching HTTP headers found.")}</p>
            ) : null}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
