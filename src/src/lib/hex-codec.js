import iconv from "iconv-lite";

/**
 * Pure-frontend Hex <-> Text codec supporting UTF-8, GBK, and Latin1.
 */

export const HEX_CODEC_LIMITS = {
  maxLength: 200_000,
};

export class HexCodecError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HexCodecError";
    this.code = code;
  }
}

const SUPPORTED_CHARSETS = new Set(["utf-8", "gbk", "latin1"]);

function assertCharset(charset) {
  const normalized = String(charset || "utf-8").toLowerCase();
  if (!SUPPORTED_CHARSETS.has(normalized)) {
    throw new HexCodecError("UNSUPPORTED_CHARSET", `Unsupported charset: ${charset}`);
  }
  return normalized;
}

export function encodeTextToBytes(text, charset = "utf-8") {
  const normalized = assertCharset(charset);
  if (normalized === "utf-8") {
    return new TextEncoder().encode(text);
  }
  if (normalized === "latin1") {
    const out = new Uint8Array(text.length);
    for (let i = 0; i < text.length; i += 1) {
      const code = text.charCodeAt(i);
      if (code > 0xff) {
        throw new HexCodecError(
          "CHARSET_OVERFLOW",
          `Character '${text[i]}' (U+${code.toString(16).toUpperCase()}) cannot be represented in Latin-1.`,
        );
      }
      out[i] = code;
    }
    return out;
  }
  return new Uint8Array(iconv.encode(text, "gbk"));
}

export function decodeBytesToText(bytes, charset = "utf-8") {
  const normalized = assertCharset(charset);
  if (normalized === "utf-8") {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }
  if (normalized === "latin1") {
    return new TextDecoder("iso-8859-1").decode(bytes);
  }
  return iconv.decode(bytes, "gbk");
}

export function textToHex(input, options = {}) {
  if (typeof input !== "string" || !input.length) {
    throw new HexCodecError("EMPTY_INPUT", "Please enter text to encode.");
  }
  if (input.length > HEX_CODEC_LIMITS.maxLength) {
    throw new HexCodecError(
      "INPUT_TOO_LARGE",
      `Input exceeds ${HEX_CODEC_LIMITS.maxLength.toLocaleString("en-US")} characters.`,
    );
  }

  const charset = assertCharset(options.charset);
  const uppercase = options.uppercase === true;
  const separator = options.separator ?? " ";
  const prefix = options.prefix ?? "";
  const bytes = encodeTextToBytes(input, charset);

  const tokens = Array.from(bytes, (b) => {
    const hex = b.toString(16).padStart(2, "0");
    return `${prefix}${uppercase ? hex.toUpperCase() : hex}`;
  });

  return {
    hex: tokens.join(separator),
    byteCount: bytes.length,
    charCount: Array.from(input).length,
    charset,
  };
}

export function parseHexString(hexInput) {
  if (typeof hexInput !== "string" || !hexInput.trim()) {
    throw new HexCodecError("EMPTY_INPUT", "Please enter a hex string to decode.");
  }
  if (hexInput.length > HEX_CODEC_LIMITS.maxLength * 4) {
    throw new HexCodecError("INPUT_TOO_LARGE", "Hex input exceeds maximum size limit.");
  }

  // Strip 0x / \x prefixes and common separators (spaces, commas, colons, hyphens, newlines)
  const cleaned = hexInput
    .replace(/0x/gi, "")
    .replace(/\\x/gi, "")
    .replace(/[\s,:\-;]+/g, "");

  if (!cleaned) {
    throw new HexCodecError("EMPTY_INPUT", "No hex digits found in input.");
  }
  if (/[^0-9a-fA-F]/.test(cleaned)) {
    throw new HexCodecError(
      "INVALID_HEX_CHAR",
      "Input contains non-hexadecimal characters.",
    );
  }
  if (cleaned.length % 2 !== 0) {
    throw new HexCodecError(
      "ODD_HEX_LENGTH",
      `Hex digit count (${cleaned.length}) must be an even number.`,
    );
  }

  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export function hexToText(hexInput, options = {}) {
  const charset = assertCharset(options.charset);
  const bytes = parseHexString(hexInput);
  try {
    const text = decodeBytesToText(bytes, charset);
    return {
      text,
      byteCount: bytes.length,
      charCount: Array.from(text).length,
      charset,
    };
  } catch {
    throw new HexCodecError(
      "INVALID_BYTE_SEQUENCE",
      `Bytes cannot be decoded cleanly as ${charset.toUpperCase()}.`,
    );
  }
}
