import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  Input,
  StatGrid,
  Textarea,
} from "../components/ui";
import { useToast } from "../components/toast";
import {
  browserInfo,
  copyText,
  formatCookieInput,
  parseUrlDetails,
  randomIPv4,
  randomIPv6,
  randomMacAddress,
} from "../lib/tool-utils";

const USER_AGENTS = [
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.0.0 Safari/537.36",
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/132.0.0.0 Safari/537.36",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
];

const DEFAULT_URL_INPUT = "https://utool.top/tools/json/?mode=pretty#result";
const COOKIE_SAMPLE = `Set-Cookie: session_id=abc123; Path=/; HttpOnly; Secure; SameSite=Lax
Set-Cookie: redirect=https%3A%2F%2Futool.top%2Ftools%2Fjson%2F; Max-Age=1200; Path=/`;

export function NetworkTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const isCookieTool = tool.id === "cookie-formatter";
  const [input, setInput] = useState(isCookieTool ? COOKIE_SAMPLE : DEFAULT_URL_INPUT);
  const [output, setOutput] = useState("");
  const [cookieSummary, setCookieSummary] = useState(null);
  const [cookieOutputMode, setCookieOutputMode] = useState("pretty");
  const browser = useMemo(() => browserInfo(), []);

  function clearAll() {
    setInput("");
    setOutput("");
    setCookieSummary(null);
    setCookieOutputMode("pretty");
  }

  function loadExample() {
    setInput(COOKIE_SAMPLE);
    setOutput("");
    setCookieSummary(null);
    setCookieOutputMode("pretty");
  }

  function run(mode = "pretty") {
    try {
      if (tool.id === "ip-generator") {
        setCookieSummary(null);
        setOutput(JSON.stringify({ ipv4: randomIPv4(), ipv6: randomIPv6() }, null, 2));
      }
      if (tool.id === "ua-generator") {
        setCookieSummary(null);
        setOutput(USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]);
      }
      if (tool.id === "mac-generator") {
        setCookieSummary(null);
        setOutput(randomMacAddress());
      }
      if (tool.id === "url-parser") {
        setCookieSummary(null);
        setOutput(JSON.stringify(parseUrlDetails(input), null, 2));
      }
      if (tool.id === "cookie-formatter") {
        const result = formatCookieInput(input);
        setCookieSummary(result);
        setCookieOutputMode(mode === "compact" ? "compact" : "pretty");
        setOutput(mode === "compact" ? result.compact : result.pretty);
      }
      if (tool.id === "ip-info") {
        setCookieSummary(null);
        setOutput(JSON.stringify(browser, null, 2));
      }
      toast(t("处理成功", "Completed"), "success");
    } catch (error) {
      toast(error.message || t("处理失败", "Action failed"), "error");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tool.name[language]}</CardTitle>
        <CardDescription>
          {isCookieTool
            ? t(
                "支持格式化 Cookie 请求头、document.cookie 与 Set-Cookie 响应头，便于排查登录态、属性和编码值。",
                "Format Cookie headers, document.cookie strings, and Set-Cookie responses to inspect sessions, attributes, and encoded values.",
              )
            : t(
                "网络工具涵盖地址生成、URL 解析与当前浏览器环境识别。",
                "Network pages cover address generation, URL parsing and current browser environment inspection.",
              )}
        </CardDescription>
      </CardHeader>
      <CardContent className="tool-seo">
        {tool.id === "url-parser" ? (
          <Field label="URL">
            <Input mono value={input} onChange={(event) => setInput(event.target.value)} />
          </Field>
        ) : null}
        {tool.id === "cookie-formatter" ? (
          <Field
            label={t("Cookie 输入", "Cookie input")}
            hint={t(
              "支持原始 Cookie 请求头、document.cookie 字符串，以及多行 Set-Cookie 响应头。",
              "Supports raw Cookie headers, document.cookie strings, and multi-line Set-Cookie response headers.",
            )}
          >
            <Textarea
              mono
              size="lg"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("请输入 Cookie 或 Set-Cookie 内容", "Paste Cookie or Set-Cookie content")}
            />
          </Field>
        ) : null}
        {tool.id === "ip-info" ? (
          <StatGrid
            items={[
              { label: t("浏览器语言", "Language"), value: browser.language },
              { label: t("时区", "Timezone"), value: browser.timezone },
              { label: t("视口", "Viewport"), value: browser.viewport },
            ]}
          />
        ) : null}
        {cookieSummary ? (
          <StatGrid
            items={[
              {
                label: t("识别模式", "Detected mode"),
                value:
                  cookieSummary.mode === "set-cookie"
                    ? t("Set-Cookie 响应头", "Set-Cookie response")
                    : t("Cookie 请求头", "Cookie request"),
              },
              { label: t("Cookie 数量", "Cookie count"), value: String(cookieSummary.count) },
              {
                label:
                  cookieSummary.mode === "set-cookie"
                    ? t("属性数量", "Attribute count")
                    : t("可解码值", "Decoded values"),
                value: String(
                  cookieSummary.mode === "set-cookie"
                    ? cookieSummary.attributeCount
                    : cookieSummary.decodedCount,
                ),
              },
              { label: t("输入行数", "Input lines"), value: String(cookieSummary.lineCount) },
            ]}
          />
        ) : null}
        {tool.id === "cookie-formatter" && cookieSummary ? (
          <div className="subtle-note">
            {cookieOutputMode === "compact"
              ? t(
                  "当前结果以表格展示，复制按钮输出紧凑 Header 文本。",
                  "Results are shown as a table. The copy button currently exports the compact header text.",
                )
              : t(
                  "当前结果以表格展示，复制按钮输出结构化 JSON。",
                  "Results are shown as a table. The copy button currently exports structured JSON.",
                )}
          </div>
        ) : null}
        <div className="button-row">
          <Button onClick={() => run()}>
            {tool.id === "ua-generator" || tool.id === "ip-generator" || tool.id === "mac-generator"
              ? t("生成", "Generate")
              : tool.id === "cookie-formatter"
                ? t("格式化", "Format")
              : t("解析 / 查看", "Analyze")}
          </Button>
          {tool.id === "cookie-formatter" ? (
            <Button variant="outline" onClick={() => run("compact")}>
              {t("压缩输出", "Compact")}
            </Button>
          ) : null}
          {tool.id === "cookie-formatter" ? (
            <Button variant="outline" onClick={loadExample}>
              {t("示例", "Example")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output ? (
            <Button
              variant="secondary"
              onClick={() =>
                copyText(output)
                  .then(() => toast(t("已复制", "Copied"), "success"))
                  .catch(() => toast(t("复制失败", "Copy failed"), "error"))
              }
            >
              {t("复制结果", "Copy result")}
            </Button>
          ) : null}
        </div>
        {tool.id === "ip-info" ? (
          <div className="subtle-note">
            {t(
              "浏览器环境信息来自当前设备与窗口上下文，不会查询外部 IP 数据库。",
              "Browser environment info comes from the current device and window context without querying an external IP database.",
            )}
          </div>
        ) : null}
        {tool.id === "cookie-formatter" ? (
          <div className="subtle-note">
            {t(
              "格式化结果会尽量保留原始键值，并在检测到百分号编码时补充 decodedValue 字段，方便排查跳转地址和会话值。",
              "Formatted output preserves raw pairs and adds decodedValue when percent-encoded content is detected, which helps inspect redirects and session values.",
            )}
          </div>
        ) : null}
        {tool.id === "cookie-formatter" ? (
          <Field label={t("结果", "Result")}>
            {cookieSummary ? (
              <div className="cookie-format__table-shell">
                <table className="table-like cookie-format__table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t("名称", "Name")}</th>
                      <th>{t("原始值", "Raw value")}</th>
                      <th>{t("解码值", "Decoded value")}</th>
                      <th>{t("属性", "Attributes")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cookieSummary.cookies.map((cookie, index) => (
                      <tr key={`${cookie.name}-${index}`}>
                        <td>{index + 1}</td>
                        <td className="cookie-format__mono">{cookie.name}</td>
                        <td className="cookie-format__mono">{cookie.value || "-"}</td>
                        <td className="cookie-format__mono">{cookie.decodedValue || "-"}</td>
                        <td className="cookie-format__attrs">
                          {cookie.attributeList?.length
                            ? cookie.attributeList.map((attribute) =>
                                attribute.value === true
                                  ? attribute.name
                                  : `${attribute.name}=${attribute.value}`,
                              ).join("; ")
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="subtle-note">
                {t(
                  "格式化后会在这里按表格展示 Cookie 名称、值、解码值和属性。",
                  "Formatted cookies will appear here as a table with names, values, decoded values, and attributes.",
                )}
              </div>
            )}
          </Field>
        ) : (
          <Field label={t("结果", "Result")}>
            <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
          </Field>
        )}
      </CardContent>
    </Card>
  );
}
