export class WebSocketTesterError extends Error {
  constructor(code) {
    super(code);
    this.name = "WebSocketTesterError";
    this.code = code;
  }
}

// 关闭代码的含义来自 RFC 6455 第 7.4.1 节及浏览器补充的 1015。
export const WS_CLOSE_REASONS = {
  1000: ["正常关闭", "Normal closure"],
  1001: ["终端离开（页面关闭或服务器下线）", "Going away (page closed or server going down)"],
  1002: ["协议错误", "Protocol error"],
  1003: ["收到不支持的数据类型", "Unsupported data type"],
  1005: ["未提供状态码", "No status code provided"],
  1006: ["连接异常断开（未收到关闭帧）", "Abnormal closure (no close frame received)"],
  1007: ["消息数据无效（例如非 UTF-8 文本）", "Invalid payload data (for example non-UTF-8 text)"],
  1008: ["违反服务端策略", "Policy violation"],
  1009: ["消息过大", "Message too big"],
  1010: ["服务端要求扩展或子协议", "Server requires an extension or subprotocol"],
  1011: ["服务端内部错误", "Server internal error"],
  1012: ["服务端正在重启", "Server is restarting"],
  1013: ["服务端繁忙", "Server is busy"],
  1014: ["上游网关响应无效", "Bad gateway"],
  1015: ["TLS 握手失败", "TLS handshake failure"],
};

export function describeCloseCode(code, language = "zh") {
  const reason = WS_CLOSE_REASONS[code];
  if (!reason) {
    return language === "en" ? "Unknown code" : "未知状态码";
  }
  return reason[language === "en" ? 1 : 0];
}

export const WS_STATES = {
  idle: ["未连接", "Idle"],
  connecting: ["连接中", "Connecting"],
  open: ["已连接", "Connected"],
  closing: ["断开中", "Closing"],
  closed: ["已断开", "Disconnected"],
};

export function describeState(state, language = "zh") {
  const label = WS_STATES[state];
  return label ? label[language === "en" ? 1 : 0] : state;
}

function isSecurePage() {
  return typeof window !== "undefined" && window.location?.protocol === "https:";
}

function isLocalHost(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]" || hostname === "::1";
}

/**
 * 规范化用户输入的地址。https 页面只能连接 wss:// 或本机的 ws:// 地址，
 * 浏览器会拦截其余 ws:// 连接，这里提前给出提示。
 */
export function normalizeWebSocketUrl(input, { securePage = isSecurePage() } = {}) {
  const raw = String(input ?? "").trim();
  if (!raw) {
    throw new WebSocketTesterError("emptyUrl");
  }
  let value = raw;
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(value)) {
    value = `wss://${value}`;
  }
  value = value.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://");
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new WebSocketTesterError("invalidUrl");
  }
  if (parsed.protocol !== "ws:" && parsed.protocol !== "wss:") {
    throw new WebSocketTesterError("invalidScheme");
  }
  if (!parsed.hostname) {
    throw new WebSocketTesterError("invalidUrl");
  }
  const warnings = [];
  if (parsed.protocol === "ws:" && securePage && !isLocalHost(parsed.hostname)) {
    warnings.push("insecureBlocked");
  }
  return { url: parsed.href, warnings };
}

export function utf8ByteLength(text) {
  return new TextEncoder().encode(String(text)).length;
}

export function formatByteSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) {
    return `${value} B`;
  }
  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export const WS_PREVIEW_LIMIT = 64 * 1024;

function toHexPreview(bytes, limit = 64) {
  return Array.from(bytes.slice(0, limit), (byte) => byte.toString(16).padStart(2, "0")).join(" ");
}

/** 把收到的消息整理成可展示的预览：文本直接显示，二进制尝试按 UTF-8 解码，否则显示十六进制。 */
export function describePayload(data) {
  if (typeof data === "string") {
    return { binary: false, text: data, size: utf8ByteLength(data), truncated: false, raw: data };
  }
  if (data instanceof ArrayBuffer) {
    return describeBytes(new Uint8Array(data));
  }
  if (ArrayBuffer.isView(data)) {
    return describeBytes(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
  }
  if (typeof Blob !== "undefined" && data instanceof Blob) {
    return { binary: true, text: null, hex: "", size: data.size, truncated: false, raw: data, isBlob: true };
  }
  const text = String(data);
  return { binary: false, text, size: utf8ByteLength(text), truncated: false, raw: data };
}

function describeBytes(bytes) {
  let text = null;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    text = null;
  }
  const printable = text !== null && !/[\u0000-\u0008\u000e-\u001f]/.test(text);
  return {
    binary: true,
    text: printable ? text : null,
    hex: printable ? "" : toHexPreview(bytes),
    size: bytes.byteLength,
    truncated: false,
    raw: bytes,
  };
}

/** 读取 Blob 形式的消息，浏览器以 Blob 交付非文本帧时使用。 */
export async function readBlobPayload(blob) {
  const buffer = await blob.arrayBuffer();
  const described = describeBytes(new Uint8Array(buffer));
  return { ...described, isBlob: false };
}

function clampText(text, limit) {
  const value = String(text ?? "");
  return value.length > limit ? `${value.slice(0, limit)}\n… (+${value.length - limit} chars)` : value;
}

export function createLogEntry(kind, detail, { now = () => Date.now(), id = `${now()}-${Math.random().toString(16).slice(2)}` } = {}) {
  return { id, time: now(), kind, ...detail };
}

/**
 * 创建可注入依赖的 WebSocket 客户端，便于在 Node 中用假实现测试状态流转。
 * 事件通过 onEvent 回调上报：{ type: "state", state } 或 { type: "log", entry }。
 */
export function createWebSocketClient({
  WebSocketImpl,
  url,
  protocols = [],
  connectTimeoutMs = 15000,
  heartbeatIntervalMs = 0,
  heartbeatMessage = "ping",
  autoReconnect = false,
  maxReconnectAttempts = 5,
  reconnectDelayMs = 1000,
  onEvent = () => {},
  now = () => Date.now(),
  setTimer = (fn, ms) => setTimeout(fn, ms),
  clearTimer = (id) => clearTimeout(id),
  previewLimit = WS_PREVIEW_LIMIT,
} = {}) {
  const Impl = WebSocketImpl || (typeof globalThis !== "undefined" ? globalThis.WebSocket : undefined);
  if (typeof Impl !== "function") {
    throw new WebSocketTesterError("unsupported");
  }
  let socket = null;
  let state = "idle";
  let connectTimer = null;
  let heartbeatTimer = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let manualClose = false;

  function emitState() {
    onEvent({ type: "state", state });
  }

  function log(kind, detail) {
    onEvent({ type: "log", entry: createLogEntry(kind, detail, { now }) });
  }

  function setState(next) {
    state = next;
    emitState();
  }

  function clearConnectTimer() {
    if (connectTimer !== null) {
      clearTimer(connectTimer);
      connectTimer = null;
    }
  }

  function stopHeartbeat() {
    if (heartbeatTimer !== null) {
      clearTimer(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      clearTimer(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function startHeartbeat() {
    stopHeartbeat();
    if (!heartbeatIntervalMs || heartbeatIntervalMs < 1000) {
      return;
    }
    heartbeatTimer = setTimer(() => {
      if (state === "open") {
        sendMessage(heartbeatMessage, { heartbeat: true });
        startHeartbeat();
      }
    }, heartbeatIntervalMs);
  }

  function attach(nextSocket) {
    nextSocket.onopen = () => {
      clearConnectTimer();
      reconnectAttempts = 0;
      setState("open");
      log("event", { label: "open", text: "", size: 0 });
      startHeartbeat();
    };
    nextSocket.onmessage = (event) => {
      const payload = describePayload(event.data);
      log("received", {
        text: payload.text === null ? null : clampText(payload.text, previewLimit),
        hex: payload.hex,
        binary: payload.binary,
        size: payload.size,
        isBlob: Boolean(payload.isBlob),
        raw: payload.isBlob ? payload.raw : undefined,
      });
    };
    nextSocket.onerror = () => {
      // 浏览器不暴露握手失败的具体原因，随后的 close 事件会携带状态码。
      log("error", { label: "socketError", text: "", size: 0 });
    };
    nextSocket.onclose = (event) => {
      clearConnectTimer();
      stopHeartbeat();
      setState("closed");
      log("event", {
        label: "close",
        code: event.code,
        reason: event.reason || "",
        text: "",
        size: 0,
      });
      if (autoReconnect && !manualClose && reconnectAttempts < maxReconnectAttempts) {
        const delay = Math.min(reconnectDelayMs * 2 ** reconnectAttempts, 30000);
        reconnectAttempts += 1;
        log("event", { label: "reconnectScheduled", attempt: reconnectAttempts, delay, text: "", size: 0 });
        reconnectTimer = setTimer(() => {
          reconnectTimer = null;
          connect();
        }, delay);
      }
    };
  }

  function connect() {
    if (state === "connecting" || state === "open") {
      return;
    }
    manualClose = false;
    clearReconnectTimer();
    setState("connecting");
    try {
      socket = protocols.length ? new Impl(url, protocols) : new Impl(url);
    } catch (error) {
      setState("closed");
      log("error", { label: "connectFailed", text: error?.message || String(error), size: 0 });
      return false;
    }
    attach(socket);
    connectTimer = setTimer(() => {
      connectTimer = null;
      log("error", { label: "connectTimeout", text: "", size: 0 });
      try {
        socket?.close();
      } catch {
        // 关闭失败时忽略，状态会由 close 事件或下方兜底更新。
      }
      if (state === "connecting") {
        setState("closed");
      }
    }, connectTimeoutMs);
    return true;
  }

  function sendMessage(text, { heartbeat = false } = {}) {
    if (state !== "open" || !socket) {
      log("error", { label: "notOpen", text: "", size: 0 });
      return false;
    }
    try {
      socket.send(text);
      log("sent", { text: clampText(text, previewLimit), size: utf8ByteLength(text), heartbeat, binary: false });
      return true;
    } catch (error) {
      log("error", { label: "sendFailed", text: error?.message || String(error), size: 0 });
      return false;
    }
  }

  function disconnect(code = 1000, reason = "") {
    manualClose = true;
    clearReconnectTimer();
    clearConnectTimer();
    stopHeartbeat();
    if (!socket || state === "closed" || state === "idle" || state === "closing") {
      if (state !== "closed" && state !== "idle") {
        setState("closed");
      }
      return;
    }
    setState("closing");
    try {
      socket.close(code, reason);
    } catch {
      setState("closed");
    }
  }

  function destroy() {
    manualClose = true;
    clearConnectTimer();
    stopHeartbeat();
    clearReconnectTimer();
    if (socket && state !== "closed" && state !== "idle") {
      try {
        socket.close();
      } catch {
        // 忽略重复关闭。
      }
    }
    socket = null;
    setState("closed");
  }

  return {
    connect,
    send: sendMessage,
    disconnect,
    destroy,
    getState: () => state,
    getReconnectAttempts: () => reconnectAttempts,
  };
}
