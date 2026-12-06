import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, Download, Eraser, PlugZap, Send, ShieldCheck, Unplug } from "lucide-react";
import { Badge, Button, Card, CardContent, Field, Input, Select, Textarea } from "../components/ui";
import { useToast } from "../components/toast";
import { copyText, downloadTextFile } from "../lib/tool-utils";
import {
  WebSocketTesterError,
  createWebSocketClient,
  describeCloseCode,
  describeState,
  formatByteSize,
  normalizeWebSocketUrl,
  readBlobPayload,
} from "../lib/websocket-tester";
import "./local-tools.css";
import "./websocket-tester.css";

const LOG_LIMIT = 500;
const SAMPLE_URL = "wss://echo.websocket.org/";
const HEARTBEAT_OPTIONS = [
  { value: 0, zh: "关闭", en: "Off" },
  { value: 5000, zh: "每 5 秒", en: "Every 5 s" },
  { value: 15000, zh: "每 15 秒", en: "Every 15 s" },
  { value: 30000, zh: "每 30 秒", en: "Every 30 s" },
];

const KIND_LABELS = {
  sent: { zh: "发送", en: "Sent" },
  received: { zh: "接收", en: "Received" },
  event: { zh: "事件", en: "Event" },
  error: { zh: "错误", en: "Error" },
};

const EVENT_LABELS = {
  open: { zh: "连接已建立", en: "Connection established" },
  close: { zh: "连接已关闭", en: "Connection closed" },
  reconnectScheduled: { zh: "将自动重连", en: "Reconnecting" },
};

const ERROR_LABELS = {
  socketError: { zh: "连接出错，浏览器未提供具体原因，请等待关闭事件中的状态码", en: "Connection error. The browser gives no detail; see the close code below" },
  connectTimeout: { zh: "连接超时（15 秒内未完成握手）", en: "Connection timed out (no handshake within 15 s)" },
  notOpen: { zh: "尚未连接，消息未发送", en: "Not connected; the message was not sent" },
  sendFailed: { zh: "发送失败", en: "Send failed" },
  connectFailed: { zh: "连接创建失败", en: "Failed to create the connection" },
};

const URL_ERROR_TEXT = {
  emptyUrl: ["请输入 WebSocket 地址。", "Enter a WebSocket URL."],
  invalidUrl: ["地址格式不正确。", "The URL is not valid."],
  invalidScheme: ["地址必须以 ws:// 或 wss:// 开头。", "The URL must start with ws:// or wss://."],
  unsupported: ["当前浏览器不支持 WebSocket。", "This browser does not support WebSocket."],
};

function formatTime(timestamp) {
  const date = new Date(timestamp);
  const pad = (value, length = 2) => String(value).padStart(length, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

function entryTitle(entry, language) {
  const english = language === "en";
  if (entry.kind === "event" && entry.label === "open") {
    return english ? EVENT_LABELS.open.en : EVENT_LABELS.open.zh;
  }
  if (entry.kind === "event" && entry.label === "reconnectScheduled") {
    return `${english ? "Reconnecting" : "将自动重连"} · ${english ? "attempt" : "第"} ${entry.attempt}${english ? "" : " 次"} · ${entry.delay} ms`;
  }
  if (entry.kind === "event" && entry.label === "close") {
    return `${english ? "Connection closed" : "连接已关闭"} · ${entry.code} ${describeCloseCode(entry.code, language)}${entry.reason ? ` · ${entry.reason}` : ""}`;
  }
  return "";
}

function buildLogText(entries, language) {
  return entries
    .map((entry) => {
      const kind = (KIND_LABELS[entry.kind] || {})[language === "en" ? "en" : "zh"];
      const meta = [entry.label && entry.kind === "event" ? entryTitle(entry, language) : "", entry.label && entry.kind === "error" ? (ERROR_LABELS[entry.label] || {})[language === "en" ? "en" : "zh"] || entry.text : "", entry.size ? formatByteSize(entry.size) : "", entry.binary ? "binary" : ""]
        .filter(Boolean)
        .join(" · ");
      return `[${formatTime(entry.time)}] ${kind}${meta ? ` · ${meta}` : ""}${entry.text ? `\n${entry.text}` : ""}`;
    })
    .join("\n\n");
}

export function WebSocketTesterTool({ language }) {
  const t = (zh, en) => (language === "en" ? en : zh);
  const english = language === "en";
  const toast = useToast();
  const clientRef = useRef(null);
  const logRef = useRef(null);
  const idCounter = useRef(0);

  const [url, setUrl] = useState(SAMPLE_URL);
  const [protocolsText, setProtocolsText] = useState("");
  const [autoReconnect, setAutoReconnect] = useState(false);
  const [heartbeatMs, setHeartbeatMs] = useState(0);
  const [urlError, setUrlError] = useState("");
  const [urlWarning, setUrlWarning] = useState("");
  const [connState, setConnState] = useState("idle");
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState('{"type":"ping"}');
  const [filter, setFilter] = useState("all");
  const [autoScroll, setAutoScroll] = useState(true);

  const isConnected = connState === "open";
  const isBusy = connState === "connecting" || connState === "closing";

  useEffect(() => () => clientRef.current?.destroy(), []);

  useEffect(() => {
    if (autoScroll && logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs, autoScroll, filter]);

  const visibleLogs = useMemo(
    () => (filter === "all" ? logs : logs.filter((entry) => (filter === "traffic" ? entry.kind === "sent" || entry.kind === "received" : entry.kind === "event" || entry.kind === "error"))),
    [logs, filter],
  );

  function appendEntry(entry) {
    idCounter.current += 1;
    setLogs((current) => [...current, { ...entry, seq: idCounter.current }].slice(-LOG_LIMIT));
  }

  function handleEvent(event) {
    if (event.type === "state") {
      setConnState(event.state);
      return;
    }
    const { entry } = event;
    appendEntry(entry);
    if (entry.isBlob) {
      readBlobPayload(entry.raw)
        .then((payload) => {
          setLogs((current) =>
            current.map((item) =>
              item.id === entry.id
                ? { ...item, text: payload.text === null ? null : payload.text.slice(0, 65536), hex: payload.hex, binary: payload.binary, isBlob: false }
                : item,
            ),
          );
        })
        .catch(() => {
          setLogs((current) => current.map((item) => (item.id === entry.id ? { ...item, isBlob: false, hex: "", text: null, readFailed: true } : item)));
        });
    }
  }

  function parseProtocols(text) {
    return text
      .split(/[\s,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function connect() {
    let normalized;
    try {
      normalized = normalizeWebSocketUrl(url);
    } catch (error) {
      const code = error instanceof WebSocketTesterError ? error.code : "invalidUrl";
      setUrlError(t(...URL_ERROR_TEXT[code]));
      setUrlWarning("");
      return;
    }
    setUrlError("");
    setUrlWarning(
      normalized.warnings.includes("insecureBlocked")
        ? t("当前页面为 HTTPS，浏览器会拦截非本机的 ws:// 连接，请改用 wss://。", "This page is served over HTTPS, so the browser blocks ws:// connections to other hosts. Use wss:// instead.")
        : "",
    );
    setUrl(normalized.url);
    clientRef.current?.destroy();
    try {
      clientRef.current = createWebSocketClient({
        url: normalized.url,
        protocols: parseProtocols(protocolsText),
        autoReconnect,
        heartbeatIntervalMs: heartbeatMs,
        onEvent: handleEvent,
      });
    } catch (error) {
      setUrlError(t(...URL_ERROR_TEXT[error instanceof WebSocketTesterError ? error.code : "unsupported"]));
      return;
    }
    clientRef.current.connect();
  }

  function disconnect() {
    clientRef.current?.disconnect(1000, t("客户端主动断开", "Closed by client"));
  }

  function send() {
    if (!message) {
      return;
    }
    clientRef.current?.send(message);
  }

  function exportLog() {
    if (!logs.length) {
      return;
    }
    downloadTextFile("websocket-log.txt", buildLogText(logs, language), "text/plain;charset=utf-8");
    toast(t("已导出日志", "Log exported"), "success");
  }

  async function copyEntry(entry) {
    try {
      await copyText(entry.text ?? "");
      toast(t("已复制消息内容", "Message copied"), "success");
    } catch {
      toast(t("复制失败", "Copy failed"), "error");
    }
  }

  return (
    <Card>
      <CardContent className="local-tool__content">
        <p className="ws-tool__privacy">
          <ShieldCheck size={16} aria-hidden="true" />
          {t(
            "连接由当前浏览器直接发往你填写的服务器，不经过本站。服务器地址与消息内容只存在于本页面。",
            "The connection is opened directly from this browser to the server you specify and never passes through this site. The URL and messages stay in this page.",
          )}
        </p>

        <div className="ws-tool__connect">
          <Field label={t("WebSocket 地址", "WebSocket URL")} htmlFor="ws-url" className="ws-tool__url-field">
            <Input
              id="ws-url"
              mono
              value={url}
              spellCheck={false}
              placeholder="wss://example.com/path"
              onChange={(e) => {
                setUrl(e.target.value);
                setUrlError("");
                setUrlWarning("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isBusy && !isConnected) {
                  connect();
                }
              }}
            />
          </Field>
          <Field label={t("子协议（可选，逗号分隔）", "Subprotocols (optional, comma separated)")} htmlFor="ws-protocols" className="ws-tool__protocol-field">
            <Input
              id="ws-protocols"
              mono
              value={protocolsText}
              spellCheck={false}
              placeholder="chat, json"
              onChange={(e) => setProtocolsText(e.target.value)}
            />
          </Field>
          <div className="ws-tool__connect-actions">
            {isConnected || isBusy ? (
              <Button variant="secondary" onClick={disconnect} disabled={connState === "closing"}>
                <Unplug size={15} />
                {t("断开", "Disconnect")}
              </Button>
            ) : (
              <Button onClick={connect}>
                <PlugZap size={15} />
                {t("连接", "Connect")}
              </Button>
            )}
            <Badge tone={isConnected ? "success" : connState === "connecting" ? "warning" : "default"}>{describeState(connState, language)}</Badge>
          </div>
        </div>

        {urlError ? <p role="status" className="local-tool__error">{urlError}</p> : null}
        {urlWarning ? <p role="status" className="local-tool__note">{urlWarning}</p> : null}

        <div className="ws-tool__options">
          <label className="ws-tool__checkbox">
            <input type="checkbox" checked={autoReconnect} onChange={(e) => setAutoReconnect(e.target.checked)} />
            {t("异常断开后自动重连（最多 5 次）", "Auto-reconnect after abnormal closure (up to 5 attempts)")}
          </label>
          <Field label={t("应用层心跳", "Application heartbeat")} htmlFor="ws-heartbeat" className="ws-tool__heartbeat">
            <Select id="ws-heartbeat" value={heartbeatMs} onChange={(e) => setHeartbeatMs(Number(e.target.value))}>
              {HEARTBEAT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {english ? option.en : option.zh}
                </option>
              ))}
            </Select>
          </Field>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setUrl(SAMPLE_URL);
              setUrlError("");
              setUrlWarning("");
            }}
          >
            {t("填入示例地址", "Use sample URL")}
          </Button>
        </div>

        <div className="ws-tool__composer">
          <Field
            label={t("待发送消息", "Message")}
            hint={t("Ctrl / Cmd + Enter 发送；连接建立后可发送多条消息", "Ctrl / Cmd + Enter to send. Multiple messages can be sent while connected")}
            htmlFor="ws-message"
          >
            <Textarea
              id="ws-message"
              mono
              rows={4}
              spellCheck={false}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  send();
                }
              }}
            />
          </Field>
          <div className="ws-tool__send">
            <Button onClick={send} disabled={!isConnected || !message}>
              <Send size={15} />
              {t("发送", "Send")}
            </Button>
          </div>
        </div>

        <div className="ws-tool__log">
          <div className="ws-tool__log-toolbar">
            <h2>{t("消息日志", "Message log")}</h2>
            <div className="button-row">
              <Select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t("日志筛选", "Log filter")}>
                <option value="all">{t("全部", "All")}</option>
                <option value="traffic">{t("仅收发消息", "Messages only")}</option>
                <option value="events">{t("仅事件与错误", "Events & errors")}</option>
              </Select>
              <label className="ws-tool__checkbox">
                <input type="checkbox" checked={autoScroll} onChange={(e) => setAutoScroll(e.target.checked)} />
                {t("自动滚动", "Auto-scroll")}
              </label>
              <Button variant="secondary" size="sm" onClick={exportLog} disabled={!logs.length}>
                <Download size={14} />
                {t("导出", "Export")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setLogs([])} disabled={!logs.length}>
                <Eraser size={14} />
                {t("清空", "Clear")}
              </Button>
            </div>
          </div>

          <div className="ws-tool__log-list" ref={logRef} role="log" aria-live="polite" aria-label={t("WebSocket 消息日志", "WebSocket message log")}>
            {visibleLogs.length === 0 ? (
              <p className="local-tool__note">
                {logs.length ? t("当前筛选条件下没有日志。", "No log entries match this filter.") : t("连接后，收发的消息与事件会显示在这里。", "Messages and events appear here after you connect.")}
              </p>
            ) : (
              visibleLogs.map((entry) => (
                <div key={entry.seq} className={`ws-tool__entry ws-tool__entry--${entry.kind}`}>
                  <div className="ws-tool__entry-head">
                    <Badge tone={entry.kind === "received" ? "success" : entry.kind === "error" ? "warning" : entry.kind === "sent" ? "default" : "default"}>
                      {(KIND_LABELS[entry.kind] || {})[english ? "en" : "zh"]}
                    </Badge>
                    <span className="ws-tool__entry-meta">
                      <time dateTime={new Date(entry.time).toISOString()}>{formatTime(entry.time)}</time>
                      {entry.size ? ` · ${formatByteSize(entry.size)}` : ""}
                      {entry.binary ? ` · ${t("二进制", "binary")}` : ""}
                    </span>
                    {entryTitle(entry, language) || (entry.kind === "error" ? (ERROR_LABELS[entry.label] || {})[english ? "en" : "zh"] || entry.text : "") ? (
                      <span className="ws-tool__entry-title">
                        {entryTitle(entry, language) || (entry.kind === "error" ? (ERROR_LABELS[entry.label] || {})[english ? "en" : "zh"] || entry.text : "")}
                      </span>
                    ) : null}
                    {entry.text ? (
                      <Button variant="ghost" size="sm" className="ws-tool__entry-copy" onClick={() => copyEntry(entry)}>
                        <Copy size={13} />
                        {t("复制", "Copy")}
                      </Button>
                    ) : null}
                  </div>
                  {entry.hex ? <pre className="ws-tool__entry-body">{entry.hex}</pre> : null}
                  {entry.text ? <pre className="ws-tool__entry-body">{entry.text}</pre> : null}
                  {entry.readFailed ? <p className="local-tool__note">{t("二进制消息读取失败。", "The binary message could not be read.")}</p> : null}
                </div>
              ))
            )}
          </div>
          <p className="local-tool__note">
            {t(
              "浏览器不允许为 WebSocket 握手自定义 HTTP 头，需要鉴权时请把令牌放在地址或子协议中，或先在消息中发送。最多保留最近 500 条日志，单条消息预览最多 64 KiB。",
              "Browsers do not allow custom HTTP headers on the WebSocket handshake. For authentication, put the token in the URL or subprotocol, or send it in a message. Up to 500 log entries are kept and each message preview is limited to 64 KiB.",
            )}
          </p>
        </div>

        <p className="local-tool__note">
          {t(
            "示例地址为第三方提供的公共回显服务，可能随时不可用；也可连接你自己的服务进行联调。",
            "The sample URL is a public echo service operated by a third party and may be unavailable at any time. You can also connect to your own service.",
          )}
        </p>
      </CardContent>
    </Card>
  );
}
