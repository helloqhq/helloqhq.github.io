import { compareTexts, DEFAULT_RULES } from "./text-compare.js";

const CHUNK_SIZE = 256 * 1024; // 256 KiB
const MAX_RULES_TEXT_BYTES = 5 * 1024 * 1024; // 5 MiB limit for rule-based text compare

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    }
    table[i] = crc >>> 0;
  }
  return table;
})();

export function updateCrc32(crc, bytes) {
  let c = crc >>> 0;
  for (let i = 0; i < bytes.length; i += 1) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return c >>> 0;
}

export function formatCrc32(crc) {
  return (crc >>> 0).toString(16).toUpperCase().padStart(8, "0");
}

export function computeBytesCrc32(bytes) {
  let crc = 0xffffffff;
  crc = updateCrc32(crc, bytes);
  return formatCrc32((crc ^ 0xffffffff) >>> 0);
}

export async function computeStreamCrc32(input) {
  if (!input) return null;
  if (input instanceof Uint8Array) {
    return computeBytesCrc32(input);
  }
  if (typeof input.slice === "function" && typeof input.size === "number") {
    let crc = 0xffffffff;
    for (let offset = 0; offset < input.size; offset += CHUNK_SIZE) {
      const slice = input.slice(offset, offset + CHUNK_SIZE);
      const buf = await slice.arrayBuffer();
      crc = updateCrc32(crc, new Uint8Array(buf));
    }
    return formatCrc32((crc ^ 0xffffffff) >>> 0);
  }
  if (typeof input.getBytes === "function") {
    const bytes = await input.getBytes();
    return bytes ? computeBytesCrc32(bytes) : null;
  }
  return null;
}

export async function compareBinaryInputs(leftInput, rightInput) {
  const leftSize =
    leftInput instanceof Uint8Array ? leftInput.byteLength : leftInput?.size ?? 0;
  const rightSize =
    rightInput instanceof Uint8Array
      ? rightInput.byteLength
      : rightInput?.size ?? 0;

  if (leftSize !== rightSize) {
    return {
      status: "different",
      detail: "size-mismatch",
    };
  }

  if (leftSize === 0) {
    return { status: "same" };
  }

  const readChunk = async (input, offset, length) => {
    if (input instanceof Uint8Array) {
      return input.subarray(offset, offset + length);
    }
    if (typeof input.slice === "function") {
      const buf = await input.slice(offset, offset + length).arrayBuffer();
      return new Uint8Array(buf);
    }
    return null;
  };

  // If either input is not sliceable, materialize bytes directly
  const leftReadable =
    leftInput instanceof Uint8Array || typeof leftInput?.slice === "function"
      ? leftInput
      : await leftInput?.getBytes?.();
  const rightReadable =
    rightInput instanceof Uint8Array || typeof rightInput?.slice === "function"
      ? rightInput
      : await rightInput?.getBytes?.();

  if (!leftReadable || !rightReadable) {
    return { status: "error", detail: "bytes-unavailable" };
  }

  const total =
    leftReadable instanceof Uint8Array
      ? leftReadable.byteLength
      : leftReadable.size;
  if (
    (rightReadable instanceof Uint8Array
      ? rightReadable.byteLength
      : rightReadable.size) !== total
  ) {
    return { status: "different", detail: "size-mismatch" };
  }

  for (let offset = 0; offset < total; offset += CHUNK_SIZE) {
    const len = Math.min(CHUNK_SIZE, total - offset);
    const a = await readChunk(leftReadable, offset, len);
    const b = await readChunk(rightReadable, offset, len);
    if (!a || !b || a.byteLength !== b.byteLength) {
      return { status: "different", firstDiffOffset: offset };
    }
    for (let i = 0; i < a.byteLength; i += 1) {
      if (a[i] !== b[i]) {
        return {
          status: "different",
          firstDiffOffset: offset + i,
        };
      }
    }
  }

  return { status: "same" };
}

function isLikelyBinaryBytes(bytes) {
  const sampleLen = Math.min(bytes.length, 4096);
  let suspicious = 0;
  for (let i = 0; i < sampleLen; i += 1) {
    const b = bytes[i];
    if (b === 0) return true;
    if (b < 7 || (b > 14 && b < 32)) {
      suspicious += 1;
    }
  }
  return sampleLen > 0 && suspicious / sampleLen > 0.1;
}

async function readBytesFromInput(input) {
  if (!input) return null;
  if (input instanceof Uint8Array) return input;
  if (typeof input.arrayBuffer === "function") {
    return new Uint8Array(await input.arrayBuffer());
  }
  if (typeof input.getBytes === "function") {
    return input.getBytes();
  }
  return null;
}

function extractLinesAndEndings(rawText) {
  const normalized = [];
  const endings = [];
  const lines = String(rawText).split("\n");
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.endsWith("\r")) {
      normalized.push(line.slice(0, -1));
      endings.push("CRLF");
    } else {
      normalized.push(line);
      endings.push(i < lines.length - 1 ? "LF" : "NONE");
    }
  }
  return { text: normalized.join("\n"), endings };
}

export async function compareContentPair({
  leftInput,
  rightInput,
  leftCrc = null,
  rightCrc = null,
  method = "crc32",
  textRules = {},
}) {
  if (method === "crc32") {
    const resolvedLeftCrc = leftCrc || (await computeStreamCrc32(leftInput));
    const resolvedRightCrc = rightCrc || (await computeStreamCrc32(rightInput));
    if (!resolvedLeftCrc || !resolvedRightCrc) {
      return {
        method,
        status: "error",
        leftCrc: resolvedLeftCrc,
        rightCrc: resolvedRightCrc,
        detail: "crc-unavailable",
      };
    }
    return {
      method,
      status: resolvedLeftCrc === resolvedRightCrc ? "same" : "different",
      leftCrc: resolvedLeftCrc,
      rightCrc: resolvedRightCrc,
    };
  }

  if (method === "binary") {
    const bin = await compareBinaryInputs(leftInput, rightInput);
    return { method, ...bin };
  }

  if (method === "rules") {
    const leftSize =
      leftInput instanceof Uint8Array
        ? leftInput.byteLength
        : leftInput?.size ?? 0;
    const rightSize =
      rightInput instanceof Uint8Array
        ? rightInput.byteLength
        : rightInput?.size ?? 0;

    if (leftSize > MAX_RULES_TEXT_BYTES || rightSize > MAX_RULES_TEXT_BYTES) {
      const fallback = await compareBinaryInputs(leftInput, rightInput);
      return {
        method,
        ...fallback,
        detail: "fallback-binary-too-large",
      };
    }

    const [leftBytes, rightBytes] = await Promise.all([
      readBytesFromInput(leftInput),
      readBytesFromInput(rightInput),
    ]);

    if (!leftBytes || !rightBytes) {
      return { method, status: "error", detail: "bytes-unavailable" };
    }

    if (isLikelyBinaryBytes(leftBytes) || isLikelyBinaryBytes(rightBytes)) {
      const bin = await compareBinaryInputs(leftBytes, rightBytes);
      return {
        method,
        ...bin,
        detail: "fallback-binary-file",
      };
    }

    const decoder = new TextDecoder("utf-8", { fatal: false });
    const leftRaw = decoder.decode(leftBytes);
    const rightRaw = decoder.decode(rightBytes);

    if (leftRaw === rightRaw) {
      return { method, status: "same" };
    }

    const leftDoc = extractLinesAndEndings(leftRaw);
    const rightDoc = extractLinesAndEndings(rightRaw);

    const ignoreWs = textRules.ignoreWhitespace ?? true;
    const mergedRules = {
      ...DEFAULT_RULES,
      leadingWhitespace: !ignoreWs,
      embeddedWhitespace: !ignoreWs,
      trailingWhitespace: !ignoreWs,
      caseSensitive: !(textRules.ignoreCase ?? false),
      compareEndings: !(textRules.ignoreLineEndings ?? true),
      ignoreComments: textRules.ignoreComments ?? false,
      commentStyle: "auto",
    };

    const result = compareTexts(leftDoc.text, rightDoc.text, mergedRules, {
      leftEndings: leftDoc.endings,
      rightEndings: rightDoc.endings,
    });
    const importantCount = result.counts?.important || 0;
    const minorCount = result.counts?.minor || 0;

    if (importantCount > 0) {
      return {
        method,
        status: "different",
        importantCount,
        minorCount,
      };
    }
    if (minorCount > 0) {
      return {
        method,
        status: "minor",
        importantCount: 0,
        minorCount,
      };
    }
    return { method, status: "same" };
  }

  return { method, status: "error", detail: "unknown-method" };
}
