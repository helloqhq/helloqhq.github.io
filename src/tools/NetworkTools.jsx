import { useEffect, useMemo, useState } from "react";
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
  formatHeaderInput,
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
const HEADER_SAMPLE = `POST /api/session HTTP/1.1
host: utool.top
content-type: application/json
x-request-id: req_01HXYZ89ABCDE
x-forwarded-for: 203.0.113.8, 10.0.0.5
location: https://utool.top/tools/json/?from=%E6%A0%87%E5%A4%B4
set-cookie: session_id=abc123; Path=/; HttpOnly
set-cookie: theme=dark; Path=/; Max-Age=86400`;

function getInitialInput(toolId) {
  if (toolId === "cookie-formatter") {
    return COOKIE_SAMPLE;
  }
  if (toolId === "header-formatter") {
    return HEADER_SAMPLE;
  }
  return DEFAULT_URL_INPUT;
}

export function NetworkTools({ tool, language }) {
  const toast = useToast();
  const t = (zh, en) => (language === "en" ? en : zh);
  const isCookieTool = tool.id === "cookie-formatter";
  const isHeaderTool = tool.id === "header-formatter";
  const isFormatterTool = isCookieTool || isHeaderTool;
  const [input, setInput] = useState(() => getInitialInput(tool.id));
  const [output, setOutput] = useState("");
  const [cookieSummary, setCookieSummary] = useState(null);
  const [headerSummary, setHeaderSummary] = useState(null);
  const [cookieOutputMode, setCookieOutputMode] = useState("pretty");
  const browser = useMemo(() => browserInfo(), []);

  useEffect(() => {
    setInput(getInitialInput(tool.id));
    setOutput("");
    setCookieSummary(null);
    setHeaderSummary(null);
    setCookieOutputMode("pretty");
  }, [tool.id]);

  function clearAll() {
    setInput("");
    setOutput("");
    setCookieSummary(null);
    setHeaderSummary(null);
    setCookieOutputMode("pretty");
  }

  function loadExample() {
    setInput(getInitialInput(tool.id));
    setOutput("");
    setCookieSummary(null);
    setHeaderSummary(null);
    setCookieOutputMode("pretty");
  }

  function run(mode = "pretty") {
    try {
      if (tool.id === "ip-generator") {
        setCookieSummary(null);
        setHeaderSummary(null);
        setOutput(JSON.stringify({ ipv4: randomIPv4(), ipv6: randomIPv6() }, null, 2));
      } else if (tool.id === "ua-generator") {
        setCookieSummary(null);
        setHeaderSummary(null);
        setOutput(USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)]);
      } else if (tool.id === "mac-generator") {
        setCookieSummary(null);
        setHeaderSummary(null);
        setOutput(randomMacAddress());
      } else if (tool.id === "url-parser") {
        setCookieSummary(null);
        setHeaderSummary(null);
        setOutput(JSON.stringify(parseUrlDetails(input), null, 2));
      } else if (tool.id === "cookie-formatter") {
        const result = formatCookieInput(input);
        setCookieSummary(result);
        setHeaderSummary(null);
        setCookieOutputMode(mode === "compact" ? "compact" : "pretty");
        setOutput(mode === "compact" ? result.compact : result.pretty);
      } else if (tool.id === "header-formatter") {
        const result = formatHeaderInput(input);
        setCookieSummary(null);
        setHeaderSummary(result);
        setCookieOutputMode("pretty");
        setOutput(result.compact);
      } else if (tool.id === "ip-info") {
        setCookieSummary(null);
        setHeaderSummary(null);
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
            : isHeaderTool
              ? t(
                  "支持格式化原始 HTTP 请求头、响应头和包含首行的报文片段，便于排查重复字段、大小写和编码值。",
                  "Format raw HTTP request headers, response headers, and header blocks with start lines to inspect duplicates, casing, and encoded values.",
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

        {tool.id === "header-formatter" ? (
          <Field
            label={t("Header 输入", "Header input")}
            hint={t(
              "支持原始请求头、响应头，以及带请求行或状态行的完整 Header 块。重复字段会被保留。",
              "Supports raw request headers, response headers, and full blocks with request/status lines. Duplicate fields are preserved.",
            )}
          >
            <Textarea
              mono
              size="lg"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t("请输入 HTTP Header 内容", "Paste HTTP headers")}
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

        {headerSummary ? (
          <StatGrid
            items={[
              {
                label: t("首行类型", "Start line"),
                value:
                  headerSummary.startLineType === "request"
                    ? t("请求", "Request")
                    : headerSummary.startLineType === "response"
                      ? t("响应", "Response")
                      : t("无", "None"),
              },
              { label: t("Header 数量", "Header count"), value: String(headerSummary.count) },
              { label: t("字段种类", "Unique names"), value: String(headerSummary.uniqueCount) },
              { label: t("重复项", "Duplicates"), value: String(headerSummary.duplicateCount) },
            ]}
          />
        ) : null}

        {isCookieTool && cookieSummary ? (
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
              : isFormatterTool
                ? t("格式化", "Format")
                : t("解析 / 查看", "Analyze")}
          </Button>
          {isCookieTool ? (
            <Button variant="outline" onClick={() => run("compact")}>
              {t("压缩输出", "Compact")}
            </Button>
          ) : null}
          {isFormatterTool ? (
            <Button variant="outline" onClick={loadExample}>
              {t("示例", "Example")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={clearAll}>
            {t("清空", "Clear")}
          </Button>
          {output || headerSummary ? (
            <Button
              variant="secondary"
              onClick={() =>
                copyText(isHeaderTool ? headerSummary?.compact || output : output)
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

        {tool.id === "header-formatter" ? (
          <div className="subtle-note">
            {t(
              "Header 结果会规范化常见字段名大小写，保留重复 Header，并在检测到百分号编码时补充 decodedValue 字段。",
              "Header output normalizes common field-name casing, preserves duplicate headers, and adds decodedValue when percent-encoded content is detected.",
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
                            ? cookie.attributeList
                                .map((attribute) =>
                                  attribute.value === true
                                    ? attribute.name
                                    : `${attribute.name}=${attribute.value}`,
                                )
                                .join("; ")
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
        ) : null}

        {tool.id === "header-formatter" ? (
          <Field
            label={t("结果", "Result")}
            hint={t(
              "表格会按输入顺序展示每个 Header，并额外显示可解码值。",
              "The table preserves header order and shows decoded values when available.",
            )}
          >
            <div className="header-formatter__result">
              {headerSummary?.startLine ? (
                <div className="header-formatter__start-line">
                  <div className="header-formatter__start-line-label">
                    {headerSummary.startLineType === "request"
                      ? t("请求首行", "Request line")
                      : t("响应首行", "Status line")}
                  </div>
                  <div className="header-formatter__start-line-value" title={headerSummary.startLine}>
                    {headerSummary.startLine}
                  </div>
                </div>
              ) : null}
              <div className="json-diff__table-shell header-formatter__table-shell">
                <div className="json-diff__table-scroll">
                  {headerSummary?.headers?.length ? (
                    <table className="json-diff__table header-formatter__table">
                      <thead>
                        <tr>
                          <th>{t("#", "#")}</th>
                          <th>{t("字段", "Header")}</th>
                          <th>{t("值", "Value")}</th>
                          <th>{t("解码值", "Decoded")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {headerSummary.headers.map((item, index) => (
                          <tr key={`${item.name}-${index}`}>
                            <td className="header-formatter__index-cell">{index + 1}</td>
                            <td className="header-formatter__name-cell" title={item.name}>
                              {item.name}
                            </td>
                            <td className="header-formatter__value-cell" title={item.value}>
                              {item.value || <span className="header-formatter__empty-value">""</span>}
                            </td>
                            <td
                              className={`header-formatter__value-cell ${item.decodedValue ? "" : "header-formatter__value-cell--empty"}`.trim()}
                              title={item.decodedValue || ""}
                            >
                              {item.decodedValue || t("无", "None")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <div className="json-diff__empty">
                      {t("粘贴 Header 后点击“格式化”开始查看表格。", "Paste headers and click Format to view the table.")}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Field>
        ) : null}

        {!isFormatterTool ? (
          <Field label={t("结果", "Result")}>
            <Textarea mono size="lg" value={output} readOnly placeholder={t("等待处理结果", "Waiting for output")} />
          </Field>
        ) : null}
      </CardContent>
    </Card>
  );
}
