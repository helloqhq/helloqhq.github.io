export const GZIP_LIMITS = Object.freeze({
  inputBytes: 2 * 1024 * 1024,
  compressedBytes: 4 * 1024 * 1024,
  decompressedBytes: 10 * 1024 * 1024,
});

const BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;

export class GzipToolError extends Error {
  constructor(code) {
    super(code);
    this.name = "GzipToolError";
    this.code = code;
  }
}

function fail(code) {
  throw new GzipToolError(code);
}

function requireCompressionStream(api) {
  if (typeof globalThis[api] !== "function") {
    fail("UNSUPPORTED");
  }
}

export function encodeBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

export function decodeBase64(value) {
  const normalized = String(value).replace(/\s+/g, "");
  if (!normalized) fail("EMPTY");
  if (!BASE64_PATTERN.test(normalized) || normalized.length % 4 === 1) {
    fail("INVALID_BASE64");
  }
  if (normalized.includes("=") && normalized.length % 4 !== 0) {
    fail("INVALID_BASE64");
  }

  const unpadded = normalized.replace(/=+$/, "");
  const padded = unpadded + "=".repeat((4 - (unpadded.length % 4)) % 4);
  try {
    const binary = atob(padded);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    fail("INVALID_BASE64");
  }
}

export async function gzipCompress(input) {
  requireCompressionStream("CompressionStream");
  const inputBytes = new TextEncoder().encode(input);
  if (inputBytes.length > GZIP_LIMITS.inputBytes) fail("INPUT_TOO_LARGE");

  const stream = new Blob([inputBytes])
    .stream()
    .pipeThrough(new CompressionStream("gzip"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  if (bytes.length > GZIP_LIMITS.compressedBytes) fail("OUTPUT_TOO_LARGE");

  return {
    base64: encodeBase64(bytes),
    bytes,
    inputBytes: inputBytes.length,
    outputBytes: bytes.length,
  };
}

async function readDecompressedBytes(stream) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > GZIP_LIMITS.decompressedBytes) fail("OUTPUT_TOO_LARGE");
      chunks.push(value);
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

export async function gzipDecompress(base64) {
  requireCompressionStream("DecompressionStream");
  const compressed = decodeBase64(base64);
  if (compressed.length > GZIP_LIMITS.compressedBytes) fail("INPUT_TOO_LARGE");
  if (compressed.length < 2 || compressed[0] !== 0x1f || compressed[1] !== 0x8b) {
    fail("INVALID_GZIP");
  }

  let bytes;
  try {
    const stream = new Blob([compressed])
      .stream()
      .pipeThrough(new DecompressionStream("gzip"));
    bytes = await readDecompressedBytes(stream);
  } catch (error) {
    if (error instanceof GzipToolError) throw error;
    fail("INVALID_GZIP");
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return {
      text,
      bytes,
      inputBytes: compressed.length,
      outputBytes: bytes.length,
    };
  } catch {
    fail("INVALID_UTF8");
  }
}

export function formatByteSize(bytes, language = "zh") {
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  if (unitIndex === 0) {
    return language === "en" ? `${bytes} B` : `${bytes} 字节`;
  }
  return `${value.toFixed(value >= 100 ? 0 : value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function gzipMessage(code, language = "zh") {
  const messages = {
    UNSUPPORTED: [
      "当前浏览器不支持 Gzip 流式处理，请使用较新的 Chrome、Edge、Firefox 或 Safari。",
      "This browser does not support Gzip streams. Please use a recent version of Chrome, Edge, Firefox or Safari.",
    ],
    EMPTY: ["请先输入 Base64 编码的 Gzip 数据。", "Enter Base64-encoded Gzip data first."],
    INPUT_TOO_LARGE: [
      "输入超过大小限制：文本最多 2 MB，压缩数据最多 4 MB。",
      "Input is too large: text is limited to 2 MB and compressed data to 4 MB.",
    ],
    OUTPUT_TOO_LARGE: [
      "解压结果超过 10 MB，请使用本地命令行工具处理更大的文件。",
      "The decompressed result exceeds 10 MB. Use a local command-line tool for larger files.",
    ],
    INVALID_BASE64: [
      "Base64 格式无效，请检查是否复制完整，且不要混入其它字符。",
      "Invalid Base64. Check that the complete value was copied without unrelated characters.",
    ],
    INVALID_GZIP: [
      "Gzip 数据无效或已损坏，请确认输入为本工具生成的 Base64 压缩结果。",
      "The Gzip data is invalid or damaged. Make sure it is a Base64 result produced by this tool.",
    ],
    INVALID_UTF8: [
      "压缩内容不是有效的 UTF-8 文本，本工具只能还原文本。",
      "The compressed content is not valid UTF-8 text. This tool only restores text.",
    ],
  };
  const message = messages[code] || messages.INVALID_GZIP;
  return message[language === "en" ? 1 : 0];
}
