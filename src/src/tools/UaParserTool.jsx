import { useMemo, useState } from "react";
import { Copy, Eraser, MonitorSmartphone } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText } from "../lib/tool-utils";
import { parseUserAgent, parseUserAgentBatch } from "../lib/ua-parser";
import "./local-tools.css";
import "./ua-parser.css";

const UA_PRESETS = [
  {
    label: "Chrome macOS",
    ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36",
  },
  {
    label: "iPhone Safari",
    ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1",
  },
  {
    label: "WeChat Android",
    ua: "Mozilla/5.0 (Linux; Android 14; 23113RP14C Build/UKQ1.230804.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.6478.188 Mobile Safari/537.36 MicroMessenger/8.0.50.2701",
  },
  {
    label: "HarmonyOS",
    ua: "Mozilla/5.0 (Phone; OpenHarmony 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36 ArkWeb/4.1.6.1 Mobile HuaweiBrowser/5.0.1.300",
  },
  {
    label: "Googlebot",
    ua: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  },
];

export function UaParserTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const toast = useToast();

  const [mode, setMode] = useState("single");
  const [input, setInput] = useState(() =>
    typeof navigator !== "undefined" && navigator.userAgent ? navigator.userAgent : UA_PRESETS[0].ua,
  );

  const singleResult = useMemo(() => {
    if (mode !== "single" || !input.trim()) return { ok: false, data: null, error: "" };
    try {
      return { ok: true, data: parseUserAgent(input), error: "" };
    } catch (err) {
      return { ok: false, data: null, error: err.message };
    }
  }, [input, mode]);

  const batchResult = useMemo(() => {
    if (mode !== "batch" || !input.trim()) return { ok: false, rows: [], error: "" };
    try {
      return { ok: true, rows: parseUserAgentBatch(input), error: "" };
    } catch (err) {
      return { ok: false, rows: [], error: err.message };
    }
  }, [input, mode]);

  function useCurrentBrowserUa() {
    const current = typeof navigator !== "undefined" ? navigator.userAgent : UA_PRESETS[0].ua;
    setMode("single");
    setInput(current);
    toast(t("已填入当前浏览器 UA", "Loaded current browser UA"), "success");
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <div className="button-row" style={{ justifyContent: "space-between" }}>
          <div className="button-row">
            <Button
              variant={mode === "single" ? "primary" : "outline"}
              size="sm"
              onClick={() => setMode("single")}
            >
              {t("单条深度解析", "Single UA")}
            </Button>
            <Button
              variant={mode === "batch" ? "primary" : "outline"}
              size="sm"
              onClick={() => {
                setMode("batch");
                if (!input.includes("\n")) {
                  setInput(UA_PRESETS.map((p) => p.ua).join("\n"));
                }
              }}
            >
              {t("批量多行解析", "Batch (Multiline)")}
            </Button>
          </div>

          <div className="button-row">
            <Button variant="secondary" size="sm" onClick={useCurrentBrowserUa}>
              <MonitorSmartphone size={15} />
              {t("读取当前浏览器 UA", "Use my browser UA")}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setInput("")}>
              <Eraser size={15} />
              {t("清空", "Clear")}
            </Button>
          </div>
        </div>

        {mode === "single" ? (
          <div className="ua-parser__presets">
            {UA_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                onClick={() => setInput(preset.ua)}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        ) : null}

        <Field
          label={mode === "single" ? t("User-Agent 字符串", "User-Agent String") : t("批量 User-Agent（每行一条，最多 200 行）", "Batch User-Agents (one per line, max 200)")}
          htmlFor="ua-parser-input"
        >
          <Textarea
            id="ua-parser-input"
            mono
            rows={mode === "single" ? 4 : 7}
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t("粘贴需要分析的 User-Agent…", "Paste a User-Agent string…")}
          />
        </Field>

        {mode === "single" ? (
          singleResult.error ? (
            <p role="status" className="local-tool__error">{singleResult.error}</p>
          ) : singleResult.data ? (
            <>
              <div className="ua-parser__cards">
                <div className="ua-parser__card">
                  <span className="ua-parser__card-label">{t("浏览器", "Browser")}</span>
                  <span className="ua-parser__card-value">{singleResult.data.browser.name}</span>
                  <span className="ua-parser__card-sub">
                    {singleResult.data.browser.version || "—"}
                  </span>
                </div>
                <div className="ua-parser__card">
                  <span className="ua-parser__card-label">{t("渲染引擎", "Engine")}</span>
                  <span className="ua-parser__card-value">{singleResult.data.engine.name}</span>
                  <span className="ua-parser__card-sub">
                    {singleResult.data.engine.version || "—"}
                  </span>
                </div>
                <div className="ua-parser__card">
                  <span className="ua-parser__card-label">{t("操作系统", "OS")}</span>
                  <span className="ua-parser__card-value">{singleResult.data.os.name}</span>
                  <span className="ua-parser__card-sub">
                    {singleResult.data.os.version || "—"}
                  </span>
                </div>
                <div className="ua-parser__card">
                  <span className="ua-parser__card-label">{t("设备类型 / 架构", "Device / Arch")}</span>
                  <span className="ua-parser__card-value">{singleResult.data.device.type}</span>
                  <span className="ua-parser__card-sub">
                    {[singleResult.data.device.model, singleResult.data.architecture]
                      .filter((v) => v && v !== "Unknown")
                      .join(" · ") || "—"}
                  </span>
                </div>
              </div>

              <div className="local-tool__section">
                <h3>{t("产品标识 Token 拆解", "Detected UA Tokens")}</h3>
                <div className="ua-parser__tokens">
                  {singleResult.data.isBot ? <Badge tone="warning">Bot / Crawler</Badge> : null}
                  {singleResult.data.isMobile ? <Badge>Mobile / Tablet</Badge> : null}
                  {singleResult.data.tokens.map((tok, idx) => (
                    <Badge key={`${tok.product}-${idx}`}>{`${tok.product} / ${tok.version}`}</Badge>
                  ))}
                </div>
                <div className="button-row">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyText(JSON.stringify(singleResult.data, null, 2))
                        .then(() => toast(t("已复制 JSON 解析结果", "JSON copied"), "success"))
                        .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                    }
                  >
                    <Copy size={15} />
                    {t("复制 JSON 结构", "Copy JSON")}
                  </Button>
                </div>
              </div>
            </>
          ) : null
        ) : batchResult.error ? (
          <p role="status" className="local-tool__error">{batchResult.error}</p>
        ) : batchResult.rows.length > 0 ? (
          <>
            <div className="button-row">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  copyText(JSON.stringify(batchResult.rows, null, 2))
                    .then(() => toast(t("已复制批量 JSON 结果", "Batch JSON copied"), "success"))
                    .catch(() => toast(t("复制失败", "Copy failed"), "error"))
                }
              >
                <Copy size={15} />
                {t("复制全部 JSON", "Copy all as JSON")}
              </Button>
            </div>
            <div className="local-tool__table-scroll">
              <table className="local-tool__table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t("浏览器", "Browser")}</th>
                    <th>{t("引擎", "Engine")}</th>
                    <th>{t("操作系统", "OS")}</th>
                    <th>{t("设备", "Device")}</th>
                  </tr>
                </thead>
                <tbody>
                  {batchResult.rows.map((row) => (
                    <tr key={row.index}>
                      <td>{row.index}</td>
                      <td>{`${row.browser.name}${row.browser.version ? ` ${row.browser.version}` : ""}`}</td>
                      <td>{row.engine.name}</td>
                      <td>{`${row.os.name}${row.os.version ? ` ${row.os.version}` : ""}`}</td>
                      <td>{row.device.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
