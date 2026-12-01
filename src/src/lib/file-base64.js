/**
 * Pure-frontend arbitrary file <-> Base64 / Data URI converter with Magic Bytes detection.
 */

export const FILE_BASE64_LIMITS = {
  maxFileBytes: 10 * 1024 * 1024, // 10 MB
  maxBase64Chars: 14 * 1024 * 1024,
};

export class FileBase64Error extends Error {
  constructor(code, message) {
    super(message);
    this.name = "FileBase64Error";
    this.code = code;
  }
}

export function bytesToBase64(bytes) {
  if (!(bytes instanceof Uint8Array)) {
    throw new FileBase64Error("INVALID_BYTES", "Expected Uint8Array input.");
  }
  if (bytes.length > FILE_BASE64_LIMITS.maxFileBytes) {
    throw new FileBase64Error(
      "FILE_TOO_LARGE",
      `File exceeds ${Math.round(FILE_BASE64_LIMITS.maxFileBytes / (1024 * 1024))} MB limit.`,
    );
  }
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  const chunkSize = 0x8000;
  const parts = [];
  for (let i = 0; i < bytes.length; i += chunkSize) {
    parts.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)));
  }
  return btoa(parts.join(""));
}

export function parseBase64Input(rawInput) {
  if (typeof rawInput !== "string" || !rawInput.trim()) {
    throw new FileBase64Error("EMPTY_INPUT", "Please enter a Base64 string or Data URI.");
  }
  if (rawInput.length > FILE_BASE64_LIMITS.maxBase64Chars) {
    throw new FileBase64Error("INPUT_TOO_LARGE", "Base64 input exceeds size limit.");
  }

  let declaredMime = "";
  let body = rawInput.trim();
  const dataUriMatch = body.match(/^data:([^;,]+)?(?:;[^,]*)?,([\s\S]*)$/i);
  if (dataUriMatch) {
    declaredMime = (dataUriMatch[1] || "").trim().toLowerCase();
    body = dataUriMatch[2];
  }

  let cleaned = body.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!cleaned) {
    throw new FileBase64Error("EMPTY_INPUT", "Base64 payload is empty.");
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    throw new FileBase64Error("INVALID_BASE64", "Input contains invalid Base64 characters.");
  }
  const mod = cleaned.length % 4;
  if (mod === 1) {
    throw new FileBase64Error("INVALID_BASE64", "Invalid Base64 padding length.");
  }
  if (mod > 0) {
    cleaned += "=".repeat(4 - mod);
  }

  let bytes;
  try {
    if (typeof Buffer !== "undefined") {
      bytes = new Uint8Array(Buffer.from(cleaned, "base64"));
    } else {
      const binary = atob(cleaned);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
    }
  } catch {
    throw new FileBase64Error("INVALID_BASE64", "Failed to decode Base64 string.");
  }

  const detected = detectMimeFromBytes(bytes);
  const mime = declaredMime || detected.mime;
  const ext = mimeToExtension(mime) || detected.ext;

  return {
    bytes,
    declaredMime,
    detectedMime: detected.mime,
    mime,
    ext,
    size: bytes.length,
    isTextPreviewable: mime.startsWith("text/") || mime === "application/json" || mime === "image/svg+xml",
    isImagePreviewable: mime.startsWith("image/"),
  };
}

function startsWithBytes(bytes, sig, offset = 0) {
  if (bytes.length < offset + sig.length) return false;
  for (let i = 0; i < sig.length; i += 1) {
    if (bytes[offset + i] !== sig[i]) return false;
  }
  return true;
}

function startsWithAscii(bytes, str, offset = 0) {
  if (bytes.length < offset + str.length) return false;
  for (let i = 0; i < str.length; i += 1) {
    if (bytes[offset + i] !== str.charCodeAt(i)) return false;
  }
  return true;
}

export function detectMimeFromBytes(bytes) {
  if (!bytes || bytes.length === 0) {
    return { mime: "application/octet-stream", ext: "bin" };
  }
  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: "image/png", ext: "png" };
  }
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    return { mime: "image/jpeg", ext: "jpg" };
  }
  if (startsWithAscii(bytes, "GIF87a") || startsWithAscii(bytes, "GIF89a")) {
    return { mime: "image/gif", ext: "gif" };
  }
  if (startsWithAscii(bytes, "RIFF") && startsWithAscii(bytes, "WEBP", 8)) {
    return { mime: "image/webp", ext: "webp" };
  }
  if (startsWithAscii(bytes, "RIFF") && startsWithAscii(bytes, "WAVE", 8)) {
    return { mime: "audio/wav", ext: "wav" };
  }
  if (startsWithBytes(bytes, [0x42, 0x4d])) {
    return { mime: "image/bmp", ext: "bmp" };
  }
  if (startsWithBytes(bytes, [0x00, 0x00, 0x01, 0x00])) {
    return { mime: "image/x-icon", ext: "ico" };
  }
  if (startsWithAscii(bytes, "%PDF-")) {
    return { mime: "application/pdf", ext: "pdf" };
  }
  if (
    startsWithBytes(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    startsWithBytes(bytes, [0x50, 0x4b, 0x05, 0x06])
  ) {
    return { mime: "application/zip", ext: "zip" };
  }
  if (startsWithBytes(bytes, [0x1f, 0x8b])) {
    return { mime: "application/gzip", ext: "gz" };
  }
  if (
    startsWithAscii(bytes, "ID3") ||
    startsWithBytes(bytes, [0xff, 0xfb]) ||
    startsWithBytes(bytes, [0xff, 0xf3])
  ) {
    return { mime: "audio/mpeg", ext: "mp3" };
  }
  if (startsWithAscii(bytes, "OggS")) {
    return { mime: "audio/ogg", ext: "ogg" };
  }
  if (startsWithAscii(bytes, "ftyp", 4)) {
    return { mime: "video/mp4", ext: "mp4" };
  }
  if (startsWithAscii(bytes, "wOF2")) {
    return { mime: "font/woff2", ext: "woff2" };
  }
  if (startsWithAscii(bytes, "wOFF")) {
    return { mime: "font/woff", ext: "woff" };
  }
  if (startsWithBytes(bytes, [0x00, 0x01, 0x00, 0x00])) {
    return { mime: "font/ttf", ext: "ttf" };
  }
  if (startsWithAscii(bytes, "OTTO")) {
    return { mime: "font/otf", ext: "otf" };
  }

  // Try text heuristics on first 4 KB
  try {
    const sample = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, 4096));
    const trimmed = sample.trimStart();
    if (trimmed.startsWith("<svg") || (trimmed.startsWith("<?xml") && trimmed.includes("<svg"))) {
      return { mime: "image/svg+xml", ext: "svg" };
    }
    if ((trimmed.startsWith("{") || trimmed.startsWith("[")) && bytes.length < 512 * 1024) {
      try {
        JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
        return { mime: "application/json", ext: "json" };
      } catch {
        // fall through to plain text check
      }
    }
    // Check if mostly printable UTF-8
    let controlCount = 0;
    for (let i = 0; i < sample.length; i += 1) {
      const c = sample.charCodeAt(i);
      if (c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) {
        controlCount += 1;
      }
    }
    if (controlCount === 0) {
      return { mime: "text/plain", ext: "txt" };
    }
  } catch {
    // binary data
  }

  return { mime: "application/octet-stream", ext: "bin" };
}

function mimeToExtension(mime) {
  const map = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/bmp": "bmp",
    "image/x-icon": "ico",
    "image/svg+xml": "svg",
    "application/pdf": "pdf",
    "application/zip": "zip",
    "application/gzip": "gz",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/ogg": "ogg",
    "video/mp4": "mp4",
    "font/woff2": "woff2",
    "font/woff": "woff",
    "font/ttf": "ttf",
    "font/otf": "otf",
    "application/json": "json",
    "text/plain": "txt",
    "text/html": "html",
    "text/css": "css",
    "text/javascript": "js",
    "application/javascript": "js",
  };
  return map[mime] || "";
}

export function formatByteSize(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildBase64Templates(base64, mime = "application/octet-stream", filename = "asset") {
  const safeMime = mime || "application/octet-stream";
  const dataUri = `data:${safeMime};base64,${base64}`;
  const fontFormat = safeMime.includes("woff2")
    ? "woff2"
    : safeMime.includes("woff")
      ? "woff"
      : safeMime.includes("ttf")
        ? "truetype"
        : "opentype";

  return {
    rawBase64: base64,
    dataUri,
    cssBackground: `background-image: url("${dataUri}");`,
    cssFontFace: `@font-face {\n  font-family: "EmbeddedFont";\n  src: url("${dataUri}") format("${fontFormat}");\n}`,
    imgTag: `<img src="${dataUri}" alt="${filename}" />`,
    htmlDownload: `<a href="${dataUri}" download="${filename}">Download ${filename}</a>`,
  };
}
