// Pure-frontend Thunder (thunder://), FlashGet (flashget://), QQDownload (qqdl://)
// URL encoder/decoder & ed2k link info parser.

const utf8Encoder = new TextEncoder();
const utf8DecoderStrict = new TextDecoder("utf-8", { fatal: true });

function bytesToBase64(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triple = (a << 16) | (b << 8) | c;
    out += alphabet[(triple >>> 18) & 63];
    out += alphabet[(triple >>> 12) & 63];
    out += i + 1 < bytes.length ? alphabet[(triple >>> 6) & 63] : "=";
    out += i + 2 < bytes.length ? alphabet[triple & 63] : "=";
  }
  return out;
}

function base64ToBytes(b64) {
  const clean = String(b64 ?? "")
    .trim()
    .replace(/\s+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  if (!clean) throw new Error("EMPTY_BASE64");
  const padded = clean.length % 4 === 0 ? clean : clean + "=".repeat(4 - (clean.length % 4));
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(padded)) {
    throw new Error("INVALID_BASE64");
  }
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const lookup = new Int16Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i += 1) lookup[alphabet.charCodeAt(i)] = i;

  const padCount = padded.endsWith("==") ? 2 : padded.endsWith("=") ? 1 : 0;
  const out = new Uint8Array((padded.length * 3) / 4 - padCount);
  let outIdx = 0;
  for (let i = 0; i < padded.length; i += 4) {
    const c0 = lookup[padded.charCodeAt(i)];
    const c1 = lookup[padded.charCodeAt(i + 1)];
    const c2 = padded[i + 2] === "=" ? 0 : lookup[padded.charCodeAt(i + 2)];
    const c3 = padded[i + 3] === "=" ? 0 : lookup[padded.charCodeAt(i + 3)];
    const triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    out[outIdx++] = (triple >>> 16) & 0xff;
    if (padded[i + 2] !== "=") out[outIdx++] = (triple >>> 8) & 0xff;
    if (padded[i + 3] !== "=") out[outIdx++] = triple & 0xff;
  }
  return out;
}

function decodeSmartText(bytes, preferredCharset = "auto") {
  if (preferredCharset === "gbk") {
    try {
      return new TextDecoder("gb18030").decode(bytes);
    } catch {
      return new TextDecoder("utf-8").decode(bytes);
    }
  }
  try {
    return utf8DecoderStrict.decode(bytes);
  } catch {
    try {
      return new TextDecoder("gb18030").decode(bytes);
    } catch {
      return new TextDecoder("utf-8").decode(bytes);
    }
  }
}

export function encodeThunderUrl(rawUrl) {
  const clean = String(rawUrl ?? "").trim();
  if (!clean) throw new Error("EMPTY_URL");
  const wrapped = `AA${clean}ZZ`;
  return `thunder://${bytesToBase64(utf8Encoder.encode(wrapped))}`;
}

export function encodeFlashgetUrl(rawUrl) {
  const clean = String(rawUrl ?? "").trim();
  if (!clean) throw new Error("EMPTY_URL");
  const wrapped = `[FLASHGET]${clean}[FLASHGET]`;
  return `Flashget://${bytesToBase64(utf8Encoder.encode(wrapped))}&`;
}

export function encodeQqdlUrl(rawUrl) {
  const clean = String(rawUrl ?? "").trim();
  if (!clean) throw new Error("EMPTY_URL");
  return `qqdl://${bytesToBase64(utf8Encoder.encode(clean))}`;
}

export function parseEd2kInfo(url) {
  const m = String(url ?? "").trim().match(/^ed2k:\/\/\|file\|([^|]+)\|(\d+)\|([0-9a-fA-F]{32})\|/i);
  if (!m) return null;
  let filename = m[1];
  try {
    filename = decodeURIComponent(filename);
  } catch {
    // keep original
  }
  return {
    filename,
    sizeBytes: Number(m[2]),
    md4Hash: m[3].toLowerCase(),
  };
}

export function decodeSpecialUrl(input, charset = "auto") {
  const raw = String(input ?? "").trim();
  if (!raw) throw new Error("EMPTY_URL");

  const lower = raw.toLowerCase();
  if (lower.startsWith("thunder://")) {
    const payload = raw.slice("thunder://".length).replace(/\/+$/, "");
    const decoded = decodeSmartText(base64ToBytes(payload), charset);
    const unwrapped = decoded.replace(/^AA/, "").replace(/ZZ$/, "");
    return { scheme: "thunder", originalUrl: unwrapped };
  }

  if (lower.startsWith("flashget://")) {
    const payload = raw.slice("flashget://".length).split("&")[0].replace(/\/+$/, "");
    const decoded = decodeSmartText(base64ToBytes(payload), charset);
    const unwrapped = decoded.replace(/^\[FLASHGET\]/i, "").replace(/\[FLASHGET\]$/i, "");
    return { scheme: "flashget", originalUrl: unwrapped };
  }

  if (lower.startsWith("qqdl://")) {
    const payload = raw.slice("qqdl://".length).replace(/\/+$/, "");
    const decoded = decodeSmartText(base64ToBytes(payload), charset);
    return { scheme: "qqdl", originalUrl: decoded };
  }

  return { scheme: "raw", originalUrl: raw };
}

export function convertAllDownloadUrls(input, charset = "auto") {
  const raw = String(input ?? "").trim();
  if (!raw) return { empty: true };
  const { scheme, originalUrl } = decodeSpecialUrl(raw, charset);
  return {
    empty: false,
    detectedScheme: scheme,
    originalUrl,
    thunder: encodeThunderUrl(originalUrl),
    flashget: encodeFlashgetUrl(originalUrl),
    qqdl: encodeQqdlUrl(originalUrl),
    ed2kInfo: parseEd2kInfo(originalUrl),
  };
}

export function batchConvertDownloadUrls(text, targetFormat = "raw", charset = "auto") {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    try {
      const res = convertAllDownloadUrls(line, charset);
      let output = res.originalUrl;
      if (targetFormat === "thunder") output = res.thunder;
      else if (targetFormat === "flashget") output = res.flashget;
      else if (targetFormat === "qqdl") output = res.qqdl;
      return {
        index: idx + 1,
        input: line,
        detectedScheme: res.detectedScheme,
        output,
        ok: true,
      };
    } catch (err) {
      return {
        index: idx + 1,
        input: line,
        ok: false,
        error: err.message || "DECODE_FAILED",
      };
    }
  });
}

export const THUNDER_EXAMPLES = [
  {
    label: "HTTPS 直链",
    value: "https://example.com/downloads/ubuntu-24.04-desktop-amd64.iso",
  },
  {
    label: "迅雷链接 (thunder://)",
    value: "thunder://QUFodHRwczovL2V4YW1wbGUuY29tL2ZpbGUvZGVtby56aXBaWg==",
  },
  {
    label: "快车链接 (Flashget://)",
    value: "Flashget://W0ZMQVNIR0VUXWh0dHBzOi8vZXhhbXBsZS5jb20vZmlsZS9kZW1vLnppcFtGTEFTSEdFVF0=&",
  },
  {
    label: "QQ旋风 (qqdl://)",
    value: "qqdl://aHR0cHM6Ly9leGFtcGxlLmNvbS9maWxlL2RlbW8uemlw",
  },
];
