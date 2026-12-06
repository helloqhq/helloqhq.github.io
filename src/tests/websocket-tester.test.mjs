import test from "node:test";
import assert from "node:assert/strict";
import {
  WebSocketTesterError,
  createLogEntry,
  createWebSocketClient,
  describeCloseCode,
  describePayload,
  describeState,
  formatByteSize,
  normalizeWebSocketUrl,
  readBlobPayload,
  utf8ByteLength,
} from "../src/lib/websocket-tester.js";

// 可控的假 WebSocket 实现，用于验证状态流转而不依赖网络。
class FakeWebSocket {
  static OPEN = 1;
  static instances = [];

  constructor(url, protocols) {
    this.url = url;
    this.protocols = protocols;
    this.readyState = 0;
    this.sent = [];
    this.closeArgs = null;
    FakeWebSocket.instances.push(this);
  }

  send(data) {
    if (this.readyState !== 1) {
      throw new Error("Socket is not open");
    }
    this.sent.push(data);
  }

  close(code, reason) {
    this.closeArgs = { code, reason };
    this.readyState = 2;
  }

  simulateOpen() {
    this.readyState = 1;
    this.onopen?.({ type: "open" });
  }

  simulateMessage(data) {
    this.onmessage?.({ data });
  }

  simulateError() {
    this.onerror?.({ type: "error" });
  }

  simulateClose(code, reason = "") {
    this.readyState = 3;
    this.onclose?.({ code, reason, wasClean: code !== 1006 });
  }
}

function createHarness(options = {}) {
  FakeWebSocket.instances = [];
  let clock = 1_000_000;
  const timers = new Map();
  const events = [];
  let timerId = 0;
  const setTimer = (fn, ms) => {
    timerId += 1;
    timers.set(timerId, { fn, at: clock + ms });
    return timerId;
  };
  const clearTimer = (id) => timers.delete(id);
  const client = createWebSocketClient({
    WebSocketImpl: FakeWebSocket,
    url: "wss://example.com/socket",
    onEvent: (event) => events.push(event),
    now: () => clock,
    setTimer,
    clearTimer,
    ...options,
  });
  const advance = (ms) => {
    const target = clock + ms;
    // 按到期时间顺序执行定时器。
    for (;;) {
      const due = [...timers.entries()].filter(([, timer]) => timer.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) {
        break;
      }
      clock = due[1].at;
      timers.delete(due[0]);
      due[1].fn();
    }
    clock = target;
  };
  const logs = () => events.filter((event) => event.type === "log").map((event) => event.entry);
  const states = () => events.filter((event) => event.type === "state").map((event) => event.state);
  return { client, events, advance, logs, states, timers };
}

function errorCode(fn) {
  try {
    fn();
    return "";
  } catch (error) {
    return error instanceof WebSocketTesterError ? error.code : `unexpected:${error.name}`;
  }
}

test("websocket urls are normalized, http schemes are mapped and invalid input is rejected", () => {
  assert.deepEqual(normalizeWebSocketUrl("wss://example.com/socket?token=1", { securePage: false }), {
    url: "wss://example.com/socket?token=1",
    warnings: [],
  });
  assert.equal(normalizeWebSocketUrl("  echo.example.com  ", { securePage: false }).url, "wss://echo.example.com/");
  assert.equal(normalizeWebSocketUrl("http://localhost:8080/ws", { securePage: false }).url, "ws://localhost:8080/ws");
  assert.equal(normalizeWebSocketUrl("https://example.com", { securePage: false }).url, "wss://example.com/");
  assert.equal(errorCode(() => normalizeWebSocketUrl("", { securePage: false })), "emptyUrl");
  assert.equal(errorCode(() => normalizeWebSocketUrl("ftp://example.com", { securePage: false })), "invalidScheme");
  assert.equal(errorCode(() => normalizeWebSocketUrl("wss://", { securePage: false })), "invalidUrl");
  assert.equal(errorCode(() => normalizeWebSocketUrl("wss://[::1", { securePage: false })), "invalidUrl");
});

test("insecure ws:// targets are flagged on https pages except for localhost", () => {
  assert.deepEqual(normalizeWebSocketUrl("ws://example.com", { securePage: true }).warnings, ["insecureBlocked"]);
  assert.deepEqual(normalizeWebSocketUrl("ws://localhost:8080", { securePage: true }).warnings, []);
  assert.deepEqual(normalizeWebSocketUrl("ws://127.0.0.1:8080", { securePage: true }).warnings, []);
  assert.deepEqual(normalizeWebSocketUrl("wss://example.com", { securePage: true }).warnings, []);
  assert.deepEqual(normalizeWebSocketUrl("ws://example.com", { securePage: false }).warnings, []);
});

test("close codes and states have readable labels in both languages", () => {
  assert.equal(describeCloseCode(1000), "正常关闭");
  assert.equal(describeCloseCode(1006, "en"), "Abnormal closure (no close frame received)");
  assert.equal(describeCloseCode(1015), "TLS 握手失败");
  assert.equal(describeCloseCode(4999, "en"), "Unknown code");
  assert.equal(describeState("open"), "已连接");
  assert.equal(describeState("connecting", "en"), "Connecting");
  assert.equal(formatByteSize(12), "12 B");
  assert.equal(formatByteSize(2048), "2.0 KB");
  assert.equal(formatByteSize(3 * 1024 * 1024), "3.00 MB");
  assert.equal(utf8ByteLength("中文"), 6);
});

test("payloads are described as text, decoded UTF-8 or hexadecimal preview", () => {
  const text = describePayload("hello 中文");
  // “hello ”为 6 个字节，两个汉字各 3 个字节。
  assert.deepEqual([text.binary, text.text, text.size], [false, "hello 中文", 12]);
  const binaryText = describePayload(new TextEncoder().encode('{"ok":true}').buffer);
  assert.equal(binaryText.binary, true);
  assert.equal(binaryText.text, '{"ok":true}');
  const bytes = describePayload(new Uint8Array([0, 1, 2, 255, 254]).buffer);
  assert.equal(bytes.text, null);
  assert.equal(bytes.hex, "00 01 02 ff fe");
  assert.equal(bytes.size, 5);
  const view = describePayload(new Uint8Array([1, 2, 3, 4, 5]).subarray(1, 4));
  assert.equal(view.size, 3);
  assert.equal(view.hex, "02 03 04");
  const blob = describePayload(new Blob([new Uint8Array([1, 2, 3])]));
  assert.equal(blob.isBlob, true);
  assert.equal(blob.size, 3);
  const longHex = describePayload(new Uint8Array(100).fill(7).buffer).hex.split(" ");
  assert.equal(longHex.length, 64);
});

test("blob payloads can be read asynchronously", async () => {
  const blob = new Blob([new TextEncoder().encode("来自服务端")]);
  const payload = await readBlobPayload(blob);
  assert.equal(payload.isBlob, false);
  assert.equal(payload.text, "来自服务端");
  assert.equal(payload.size, 15);
});

test("client connects, sends and receives text and binary messages with log entries", () => {
  const harness = createHarness();
  const { client, logs, states } = harness;
  assert.equal(client.getState(), "idle");
  client.connect();
  assert.equal(client.getState(), "connecting");
  const socket = FakeWebSocket.instances.at(-1);
  assert.equal(socket.url, "wss://example.com/socket");
  assert.equal(socket.protocols, undefined);
  socket.simulateOpen();
  assert.equal(client.getState(), "open");

  assert.equal(client.send("hello"), true);
  assert.deepEqual(socket.sent, ["hello"]);
  socket.simulateMessage("world");
  socket.simulateMessage(new TextEncoder().encode("二进制").buffer);
  socket.simulateMessage(new Uint8Array([200, 200]).buffer);

  client.disconnect(1000, "done");
  assert.deepEqual(socket.closeArgs, { code: 1000, reason: "done" });
  socket.simulateClose(1000, "done");
  assert.equal(client.getState(), "closed");

  assert.deepEqual(states(), ["connecting", "open", "closing", "closed"]);
  assert.deepEqual(
    logs().map((entry) => [entry.kind, entry.label ?? null]),
    [
      ["event", "open"],
      ["sent", null],
      ["received", null],
      ["received", null],
      ["received", null],
      ["event", "close"],
    ],
  );
  const received = logs().filter((entry) => entry.kind === "received");
  assert.deepEqual(
    received.map((entry) => [entry.binary, entry.text, entry.hex]),
    [
      [false, "world", undefined],
      [true, "二进制", ""],
      [true, null, "c8 c8"],
    ],
  );
  assert.equal(received[1].size, 9);
  assert.equal(logs().at(-1).code, 1000);
  assert.equal(logs().at(-1).reason, "done");
});

test("sending while disconnected and a refused send are reported as errors", () => {
  const harness = createHarness();
  const { client, logs } = harness;
  assert.equal(client.send("early"), false);
  assert.deepEqual([logs()[0].kind, logs()[0].label], ["error", "notOpen"]);
  client.connect();
  FakeWebSocket.instances.at(-1).simulateOpen();
  const socket = FakeWebSocket.instances.at(-1);
  socket.send = () => {
    throw new Error("boom");
  };
  assert.equal(client.send("fail"), false);
  assert.deepEqual([logs().at(-1).kind, logs().at(-1).label, logs().at(-1).text], ["error", "sendFailed", "boom"]);
});

test("subprotocols are passed to the constructor only when provided", () => {
  const harness = createHarness({ protocols: ["chat", "superchat"] });
  harness.client.connect();
  const socket = FakeWebSocket.instances.at(-1);
  assert.deepEqual(socket.protocols, ["chat", "superchat"]);
});

test("a connection that never opens times out and releases the state", () => {
  const harness = createHarness({ connectTimeoutMs: 5000 });
  const { client, logs, states, timers, advance } = harness;
  client.connect();
  advance(4999);
  assert.equal(client.getState(), "connecting");
  advance(1);
  assert.equal(client.getState(), "closed");
  assert.deepEqual(
    logs().map((entry) => [entry.kind, entry.label]),
    [["error", "connectTimeout"]],
  );
  assert.equal(FakeWebSocket.instances.at(-1).closeArgs.code, undefined);
  assert.equal(states().at(-1), "closed");
  assert.equal(timers.size, 0);
});

test("heartbeat sends the configured message on schedule while open and stops after closing", () => {
  const harness = createHarness({ heartbeatIntervalMs: 2000, heartbeatMessage: "heartbeat" });
  const { client, advance, timers } = harness;
  client.connect();
  const socket = FakeWebSocket.instances.at(-1);
  socket.simulateOpen();
  advance(2000);
  assert.deepEqual(socket.sent, ["heartbeat"]);
  advance(2000);
  assert.deepEqual(socket.sent, ["heartbeat", "heartbeat"]);
  assert.equal(harness.logs().filter((entry) => entry.heartbeat).length, 2);
  client.disconnect();
  socket.simulateClose(1000);
  assert.equal(timers.size, 0);
  advance(10000);
  assert.deepEqual(socket.sent, ["heartbeat", "heartbeat"]);
  assert.equal(createHarness({ heartbeatIntervalMs: 500 }).timers.size, 0);
});

test("auto reconnect retries with backoff and stops after a manual disconnect or the attempt limit", () => {
  const harness = createHarness({ autoReconnect: true, reconnectDelayMs: 1000, maxReconnectAttempts: 3 });
  const { client, advance, states, timers } = harness;
  client.connect();
  FakeWebSocket.instances.at(-1).simulateOpen();
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  assert.equal(FakeWebSocket.instances.length, 1);
  advance(999);
  assert.equal(FakeWebSocket.instances.length, 1);
  advance(1);
  assert.equal(FakeWebSocket.instances.length, 2);
  assert.equal(client.getState(), "connecting");
  assert.equal(client.getReconnectAttempts(), 1);
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  advance(2000);
  assert.equal(FakeWebSocket.instances.length, 3);
  assert.equal(client.getReconnectAttempts(), 2);
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  advance(4000);
  assert.equal(FakeWebSocket.instances.length, 4);
  assert.equal(client.getReconnectAttempts(), 3);
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  advance(60000);
  assert.equal(FakeWebSocket.instances.length, 4);
  assert.equal(timers.size, 0);
  assert.ok(states().filter((state) => state === "connecting").length === 4);

  // 手动断开后不再重连。
  const manual = createHarness({ autoReconnect: true, reconnectDelayMs: 1000 });
  manual.client.connect();
  FakeWebSocket.instances.at(-1).simulateOpen();
  manual.client.disconnect();
  FakeWebSocket.instances.at(-1).simulateClose(1000);
  manual.advance(60000);
  assert.equal(manual.client.getState(), "closed");
  assert.ok(!manual.logs().some((entry) => entry.label === "reconnectScheduled"));

  // 连接成功后重试计数归零。
  const reset = createHarness({ autoReconnect: true, reconnectDelayMs: 1000, maxReconnectAttempts: 1 });
  reset.client.connect();
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  reset.advance(1000);
  assert.equal(reset.client.getReconnectAttempts(), 1);
  FakeWebSocket.instances.at(-1).simulateOpen();
  assert.equal(reset.client.getReconnectAttempts(), 0);
});

test("destroy closes the socket and prevents further reconnect attempts", () => {
  const harness = createHarness({ autoReconnect: true });
  const { client, advance } = harness;
  client.connect();
  FakeWebSocket.instances.at(-1).simulateOpen();
  client.destroy();
  assert.equal(client.getState(), "closed");
  FakeWebSocket.instances.at(-1).simulateClose(1006);
  advance(60000);
  assert.equal(FakeWebSocket.instances.length, 1);
});

test("a constructor that throws leaves no pending timers and reports the failure", () => {
  const harness = createHarness({
    WebSocketImpl: class {
      constructor() {
        throw new SyntaxError("bad url");
      }
    },
  });
  const { client, logs, states, timers, advance } = harness;
  client.connect();
  assert.deepEqual(states(), ["connecting", "closed"]);
  assert.deepEqual([logs()[0].kind, logs()[0].label, logs()[0].text], ["error", "connectFailed", "bad url"]);
  assert.equal(client.getState(), "closed");
  assert.equal(timers.size, 0);
  advance(60000);
  assert.equal(client.getState(), "closed");
});

test("log entries carry timestamps and oversized payloads are truncated", () => {
  const entry = createLogEntry("sent", { text: "abc" }, { now: () => 42, id: "fixed" });
  assert.deepEqual(entry, { id: "fixed", time: 42, kind: "sent", text: "abc" });
  const harness = createHarness({ previewLimit: 5 });
  harness.client.connect();
  FakeWebSocket.instances.at(-1).simulateOpen();
  harness.client.send("abcdefghij");
  assert.equal(harness.logs().at(-1).text, "abcde\n… (+5 chars)");
  assert.equal(harness.logs().at(-1).size, 10);
  // 运行环境没有 WebSocket 构造器时给出明确错误。
  const originalWebSocket = globalThis.WebSocket;
  delete globalThis.WebSocket;
  try {
    assert.equal(errorCode(() => createWebSocketClient({ WebSocketImpl: undefined })), "unsupported");
  } finally {
    globalThis.WebSocket = originalWebSocket;
  }
});
