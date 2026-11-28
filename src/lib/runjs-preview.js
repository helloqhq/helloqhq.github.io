export const RUNJS_EDITOR_LIMIT = 100_000;
export const RUNJS_TOTAL_LIMIT = 300_000;
export const RUNJS_EXECUTION_TIMEOUT = 5_000;

const PREVIEW_CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "media-src data: blob:",
  "connect-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

export function serializeForInlineScript(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function installRunJsBridge(runId) {
  const post = (type, level, args) => {
    parent.postMessage(
      {
        channel: "utool-runjs",
        runId,
        type,
        level,
        args,
      },
      "*",
    );
  };

  const format = (value, seen = new WeakSet(), depth = 0) => {
    try {
      if (typeof value === "string") return value;
      if (typeof value === "undefined") return "undefined";
      if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint") {
        return String(value);
      }
      if (typeof value === "symbol") return value.toString();
      if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
      if (value === null) return "null";
      if (value instanceof Error) return value.stack || `${value.name}: ${value.message}`;
      if (value instanceof Date) return value.toISOString();
      if (seen.has(value)) return "[Circular]";
      if (depth >= 3) return Array.isArray(value) ? "[Array]" : "[Object]";
      if (typeof Element !== "undefined" && value instanceof Element) {
        return value.outerHTML;
      }

      seen.add(value);
      let output;
      if (Array.isArray(value)) {
        output = `[${value.slice(0, 20).map((item) => format(item, seen, depth + 1)).join(", ")}${value.length > 20 ? ", …" : ""}]`;
      } else {
        const keys = Object.keys(value).slice(0, 20);
        output = `{ ${keys.map((key) => {
          let entry;
          try {
            entry = `${key}: ${format(value[key], seen, depth + 1)}`;
          } catch {
            entry = `${key}: [Thrown]`;
          }
          return entry;
        }).join(", ")}${Object.keys(value).length > 20 ? ", …" : ""} }`;
      }
      seen.delete(value);
      return output.slice(0, 4000);
    } catch {
      return "[Unserializable]";
    }
  };

  const sendLog = (level, args) => {
    post(
      "log",
      level,
      Array.from(args)
        .slice(0, 20)
        .map((value) => format(value).slice(0, 4000)),
    );
  };

  for (const level of ["debug", "info", "log", "warn", "error", "trace"]) {
    console[level] = (...args) => sendLog(level, args);
  }
  console.clear = () => post("clear");

  window.addEventListener("error", (event) => {
    sendLog("error", [event.error || event.message]);
  });
  window.addEventListener("unhandledrejection", (event) => {
    sendLog("error", [event.reason]);
  });
  document.addEventListener(
    "click",
    (event) => {
      const anchor = event.target instanceof Element ? event.target.closest("a") : null;
      const href = anchor?.getAttribute("href");
      if (anchor && href && !href.startsWith("#")) event.preventDefault();
    },
    true,
  );
  window.navigation?.addEventListener("navigate", (event) => {
    if (!event.hashChange && !event.downloadRequest) event.preventDefault();
  });
  const removeRefreshMeta = (node) => {
    if (node.nodeType !== 1) return;
    if (node.matches?.('meta[http-equiv="refresh" i]')) node.remove();
    node.querySelectorAll?.('meta[http-equiv="refresh" i]').forEach((meta) => meta.remove());
  };
  new MutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach(removeRefreshMeta));
  }).observe(document.documentElement, { childList: true, subtree: true });

  window.__utoolRunJsExecute = (code) => {
    try {
      (0, eval)(`${code}\n//# sourceURL=utool-runjs.js`);
    } catch (error) {
      sendLog("error", [error]);
    }
  };
}

export function buildRunJsPreview({ html, css, javascript, runId }) {
  const bridge = `(${installRunJsBridge.toString()})(${Number(runId)});`;
  const installStyles = `(() => { const style = document.createElement("style"); style.textContent = ${serializeForInlineScript(css)}; document.head.appendChild(style); })();`;
  const execute = `window.__utoolRunJsExecute(${serializeForInlineScript(javascript)});`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">
<script>${bridge}</script>
<script>${installStyles}</script>
</head>
<body>${html}
<script>${execute}</script>
</body>
</html>`;
}

export function isRunJsCodeWithinLimits(code) {
  return (
    Object.values(code).every((value) => value.length <= RUNJS_EDITOR_LIMIT) &&
    Object.values(code).reduce((total, value) => total + value.length, 0) <= RUNJS_TOTAL_LIMIT
  );
}
