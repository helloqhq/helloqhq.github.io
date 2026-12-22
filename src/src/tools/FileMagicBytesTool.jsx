import { useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, FileSearch, FileUp } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  MAGIC_CATEGORIES,
  detectFileSignature,
  filterMagicBytes,
  parseHexInput,
} from "../lib/file-magic-bytes";
import "./local-tools.css";
import "./bejson-batch8.css";

export function FileMagicBytesTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();
  const fileRef = useRef(null);

  const [tab, setTab] = useState("detect");
  const [dragActive, setDragActive] = useState(false);
  const [hexInput, setHexInput] = useState("89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52");
  const [detection, setDetection] = useState(() =>
    detectFileSignature(parseHexInput("89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52"), "sample.png"),
  );
  const [hexError, setHexError] = useState("");

  // Reference table state
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const filteredTable = useMemo(() => filterMagicBytes({ query, category }), [query, category]);

  async function inspectFile(file) {
    if (!file) return;
    setHexError("");
    // Read only first 1024 bytes (enough for all magic bytes including TAR at offset 257)
    const slice = file.slice(0, 1024);
    const buf = await slice.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const res = detectFileSignature(bytes, file.name);
    setDetection({ ...res, fullSize: file.size });
    toast(t(`已检测文件：${file.name}`, `Inspected ${file.name}`), "success");
  }

  function handleInspectHex() {
    setHexError("");
    try {
      const bytes = parseHexInput(hexInput);
      setDetection(detectFileSignature(bytes, ""));
    } catch {
      setHexError(t("请输入有效的偶数位十六进制字节序列（如 89 50 4E 47）。", "Enter a valid even-length hex byte string (e.g. 89 50 4E 47)."));
    }
  }

  async function handleCopy(text, label) {
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button type="button" className={`b8-tab ${tab === "detect" ? "b8-tab--active" : ""}`} onClick={() => setTab("detect")}>
            {t("本地文件与 Hex 魔数识别", "File & Hex Signature Detector")}
          </button>
          <button type="button" className={`b8-tab ${tab === "table" ? "b8-tab--active" : ""}`} onClick={() => setTab("table")}>
            {t("常见 Magic Bytes 魔数对照表", "Magic Bytes Reference Table")}
          </button>
        </div>

        {tab === "detect" ? (
          <>
            <div
              className={`local-tool__drop ${dragActive ? "local-tool__drop--active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                inspectFile(e.dataTransfer.files?.[0]);
              }}
            >
              <FileUp size={28} />
              <div>
                <strong>{t("拖拽或选择任意本地文件检测真实格式（即使后缀被修改或缺失）", "Drop any local file to identify its real format by binary header")}</strong>
                <p className="local-tool__note" style={{ marginTop: 4 }}>
                  {t("仅在浏览器本地读取文件前 1 KB 字节头，秒速识别超大文件，绝不上传。", "Reads only the first 1 KB locally in your browser. Instant even for multi-GB files.")}
                </p>
              </div>
              <Button onClick={() => fileRef.current?.click()}>
                <FileSearch size={15} />
                {t("选择文件检测", "Choose File")}
              </Button>
              <input
                ref={fileRef}
                type="file"
                style={{ display: "none" }}
                onChange={(e) => {
                  inspectFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </div>

            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t("或直接粘贴文件头十六进制字节 (Hex)", "Or Paste File Header Hex Bytes")}</h3>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
                <Input
                  mono
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  placeholder="25 50 44 46 2D (PDF) / 50 4B 03 04 (ZIP)"
                />
                <Button variant="secondary" onClick={handleInspectHex}>
                  {t("识别 Hex", "Detect Hex")}
                </Button>
              </div>
              {hexError && <p className="local-tool__error">{hexError}</p>}
            </div>

            {detection && (
              <div className="b8-panel">
                <div className="b8-panel__head">
                  <h3>{t("识别结果", "Detection Result")}</h3>
                  {detection.filename && <Badge>{detection.filename}</Badge>}
                </div>

                {detection.matched && detection.primary ? (
                  <>
                    <div className={`b8-banner ${detection.extensionMismatch ? "b8-banner--warning" : "b8-banner--success"}`}>
                      <span>
                        {detection.extensionMismatch ? (
                          <AlertTriangle size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                        ) : (
                          <CheckCircle2 size={16} style={{ verticalAlign: "-3px", marginRight: 6 }} />
                        )}
                        <strong>{detection.primary.name}</strong> —{" "}
                        {language === "en" ? detection.primary.en : detection.primary.zh}
                      </span>
                      {detection.extensionMismatch && (
                        <Badge tone="warning">
                          {t(`后缀不匹配 (.${detection.extension})`, `Extension mismatch (.${detection.extension})`)}
                        </Badge>
                      )}
                    </div>

                    <div className="b8-kv-grid">
                      <div className="b8-kv-card">
                        <span className="b8-kv-card__label">MIME Type</span>
                        <div className="b8-kv-card__value">{detection.primary.mime}</div>
                      </div>
                      <div className="b8-kv-card">
                        <span className="b8-kv-card__label">{t("标准扩展名", "Common Extensions")}</span>
                        <div className="b8-kv-card__value">
                          {detection.primary.extensions.map((e) => `.${e}`).join(", ")}
                        </div>
                      </div>
                      {detection.primary.hex && (
                        <div className="b8-kv-card">
                          <span className="b8-kv-card__label">{t("匹配魔数 (Magic Bytes)", "Matched Signature")}</span>
                          <div className="b8-kv-card__value">{detection.primary.hex}</div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="b8-banner b8-banner--warning">
                    {t("未命中已知二进制魔数特征（可能是自定义二进制协议、加密文件或冷门格式）。", "No known binary signature matched (may be encrypted, raw or proprietary data).")}
                  </div>
                )}

                <div>
                  <h4 style={{ margin: "4px 0 8px", fontSize: "0.85rem" }}>
                    {t("文件头前 64 字节 Hex Dump", "First 64 Bytes Hex Dump")}
                  </h4>
                  <pre className="b8-code-box">
                    {detection.hexDump.map((r) => `${r.offset}  ${r.hex}  |${r.ascii}|`).join("\n")}
                  </pre>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="b8-grid-2">
              <Field label={t("搜索格式、扩展名、MIME 或十六进制魔数", "Search Format, Extension, MIME or Hex")}>
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("例如：png、pdf、50 4B、wasm、sqlite...", "e.g. png, pdf, 50 4B, wasm, sqlite...")}
                />
              </Field>
              <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}>
                <Badge>{t(`共 ${filteredTable.length} 条特征`, `${filteredTable.length} signatures`)}</Badge>
              </div>
            </div>

            <div className="b8-tabs">
              {MAGIC_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`b8-tab ${category === cat.id ? "b8-tab--active" : ""}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {language === "en" ? cat.en : cat.zh}
                </button>
              ))}
            </div>

            <div className="local-tool__table-scroll">
              <table className="local-tool__table" style={{ minWidth: 680 }}>
                <thead>
                  <tr>
                    <th>{t("格式", "Format")}</th>
                    <th>{t("偏移", "Offset")}</th>
                    <th>Magic Bytes (Hex)</th>
                    <th>{t("扩展名", "Ext")}</th>
                    <th>{t("说明", "Description")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredTable.map((sig) => (
                    <tr key={sig.id}>
                      <td><strong>{sig.name}</strong></td>
                      <td><code>{sig.offset}</code></td>
                      <td><code>{sig.hex}</code></td>
                      <td><code>{sig.extensions.map((e) => `.${e}`).join(" ")}</code></td>
                      <td>{language === "en" ? sig.en : sig.zh}</td>
                      <td>
                        <Button variant="ghost" size="sm" onClick={() => handleCopy(sig.hex, sig.name)}>
                          <Copy size={13} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
