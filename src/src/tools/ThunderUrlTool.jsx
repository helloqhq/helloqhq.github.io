import { useMemo, useState } from "react";
import { Copy, Link2 } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import {
  THUNDER_EXAMPLES,
  batchConvertDownloadUrls,
  convertAllDownloadUrls,
} from "../lib/thunder-url";
import { formatBytes } from "../lib/torrent-magnet";
import "./local-tools.css";
import "./bejson-batch8.css";

export function ThunderUrlTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [tab, setTab] = useState("single");
  const [input, setInput] = useState(THUNDER_EXAMPLES[1].value);
  const [charset, setCharset] = useState("auto");
  const [batchInput, setBatchInput] = useState(THUNDER_EXAMPLES.map((e) => e.value).join("\n"));
  const [batchTarget, setBatchTarget] = useState("raw");

  const singleRes = useMemo(() => {
    try {
      return { ok: true, data: convertAllDownloadUrls(input, charset) };
    } catch {
      return {
        ok: false,
        error: t("无法解码该链接，请检查 Base64 内容是否完整。", "Unable to decode this URL. Please check that the Base64 payload is complete."),
      };
    }
  }, [input, charset, language]);

  const batchRes = useMemo(
    () => batchConvertDownloadUrls(batchInput, batchTarget, charset),
    [batchInput, batchTarget, charset],
  );

  async function handleCopy(text, label) {
    try {
      await copyText(text);
      toast(t(`已复制 ${label}`, `Copied ${label}`), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  const schemeLabel = (s) => {
    const map = {
      thunder: t("迅雷链接 (thunder://)", "Thunder (thunder://)"),
      flashget: t("快车链接 (Flashget://)", "FlashGet (Flashget://)"),
      qqdl: t("QQ 旋风 (qqdl://)", "QQDownload (qqdl://)"),
      raw: t("普通直链 / 原始地址", "Standard Raw URL"),
    };
    return map[s] || s;
  };

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="b8-tabs">
          <button type="button" className={`b8-tab ${tab === "single" ? "b8-tab--active" : ""}`} onClick={() => setTab("single")}>
            {t("单条加解密互转", "Single URL Codec")}
          </button>
          <button type="button" className={`b8-tab ${tab === "batch" ? "b8-tab--active" : ""}`} onClick={() => setTab("batch")}>
            {t("批量转换", "Batch Converter")}
          </button>
        </div>

        <div className="b8-pills">
          {THUNDER_EXAMPLES.map((ex) => (
            <button
              key={ex.label}
              type="button"
              className="b8-pill"
              onClick={() => {
                setTab("single");
                setInput(ex.value);
              }}
            >
              {ex.label}
            </button>
          ))}
        </div>

        {tab === "single" ? (
          <>
            <div className="b8-grid-2 b8-grid-2--wide-left">
              <Field label={t("输入普通网址或迅雷 / 快车 / 旋风专用链接", "Enter Raw URL or Thunder / FlashGet / QQDL Link")}>
                <Textarea
                  mono
                  rows={3}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="thunder://... or https://..."
                />
              </Field>
              <Field label={t("解码字符集", "Decode Charset")}>
                <Select value={charset} onChange={(e) => setCharset(e.target.value)}>
                  <option value="auto">{t("自动 (UTF-8 优先，兼容 GBK)", "Auto (UTF-8 / GBK fallback)")}</option>
                  <option value="gbk">{t("强制 GBK / GB18030", "Force GBK / GB18030")}</option>
                </Select>
              </Field>
            </div>

            {!singleRes.ok ? (
              <p className="local-tool__error">{singleRes.error}</p>
            ) : singleRes.data.empty ? (
              <p className="local-tool__note">{t("输入任意下载链接即可自动解码并同步生成全部专用链格式。", "Paste any link to decode and generate all formats.")}</p>
            ) : (
              <>
                <div className="b8-banner">
                  <span>
                    <Link2 size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                    {t("自动识别输入协议", "Detected Scheme")}:{" "}
                    <strong>{schemeLabel(singleRes.data.detectedScheme)}</strong>
                  </span>
                  {singleRes.data.ed2kInfo && (
                    <Badge>
                      ed2k: {singleRes.data.ed2kInfo.filename} ({formatBytes(singleRes.data.ed2kInfo.sizeBytes)})
                    </Badge>
                  )}
                </div>

                {[
                  { id: "raw", label: t("真实下载地址 (原始链接)", "Decoded Raw URL"), value: singleRes.data.originalUrl },
                  { id: "thunder", label: t("迅雷专用链 (thunder://)", "Thunder URL (thunder://)"), value: singleRes.data.thunder },
                  { id: "flashget", label: t("快车专用链 (Flashget://)", "FlashGet URL (Flashget://)"), value: singleRes.data.flashget },
                  { id: "qqdl", label: t("QQ 旋风专用链 (qqdl://)", "QQDownload URL (qqdl://)"), value: singleRes.data.qqdl },
                ].map((item) => (
                  <div className="b8-panel" key={item.id}>
                    <div className="b8-panel__head">
                      <h3>{item.label}</h3>
                      <Button variant="secondary" size="sm" onClick={() => handleCopy(item.value, item.label)}>
                        <Copy size={14} />
                        {t("复制", "Copy")}
                      </Button>
                    </div>
                    <pre className="b8-code-box">{item.value}</pre>
                  </div>
                ))}
              </>
            )}
          </>
        ) : (
          <div className="b8-grid-2">
            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t("批量输入（每行一条链接）", "Input Links (One per Line)")}</h3>
                <Select value={batchTarget} onChange={(e) => setBatchTarget(e.target.value)} style={{ width: "auto" }}>
                  <option value="raw">{t("转为原始真实地址", "Convert to Raw URL")}</option>
                  <option value="thunder">{t("转为迅雷 thunder://", "Convert to thunder://")}</option>
                  <option value="flashget">{t("转为快车 Flashget://", "Convert to Flashget://")}</option>
                  <option value="qqdl">{t("转为旋风 qqdl://", "Convert to qqdl://")}</option>
                </Select>
              </div>
              <Textarea mono size="lg" value={batchInput} onChange={(e) => setBatchInput(e.target.value)} />
            </div>

            <div className="b8-panel">
              <div className="b8-panel__head">
                <h3>{t(`转换结果 (${batchRes.length} 条)`, `Output (${batchRes.length})`)}</h3>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    handleCopy(
                      batchRes.filter((r) => r.ok).map((r) => r.output).join("\n"),
                      t("全部结果", "all results"),
                    )
                  }
                >
                  <Copy size={14} />
                  {t("复制全部", "Copy All")}
                </Button>
              </div>
              <Textarea
                mono
                size="lg"
                readOnly
                value={batchRes.map((r) => (r.ok ? r.output : `# ERROR: ${r.input}`)).join("\n")}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
