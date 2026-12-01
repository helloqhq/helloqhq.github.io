/**
 * Pure-frontend CRC-32 and CRC-16 lookup-table checksum calculator.
 * Supports UTF-8 text, Hex byte streams, and Uint8Array file buffers.
 */

export const CRC_LIMITS = {
  maxFileBytes: 50 * 1024 * 1024,
  maxTextChars: 500_000,
};

export class CrcError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "CrcError";
    this.code = code;
  }
}

export const CRC_ALGORITHMS = [
  {
    id: "crc32",
    name: "CRC-32 (IEEE 802.3)",
    width: 32,
    poly: "0x04C11DB7",
    init: "0xFFFFFFFF",
    xorOut: "0xFFFFFFFF",
    refIn: true,
    refOut: true,
  },
  {
    id: "crc32c",
    name: "CRC-32C (Castagnoli)",
    width: 32,
    poly: "0x1EDC6F41",
    init: "0xFFFFFFFF",
    xorOut: "0xFFFFFFFF",
    refIn: true,
    refOut: true,
  },
  {
    id: "crc16-modbus",
    name: "CRC-16/MODBUS",
    width: 16,
    poly: "0x8005",
    init: "0xFFFF",
    xorOut: "0x0000",
    refIn: true,
    refOut: true,
  },
  {
    id: "crc16-ccitt-false",
    name: "CRC-16/CCITT-FALSE",
    width: 16,
    poly: "0x1021",
    init: "0xFFFF",
    xorOut: "0x0000",
    refIn: false,
    refOut: false,
  },
  {
    id: "crc16-xmodem",
    name: "CRC-16/XMODEM",
    width: 16,
    poly: "0x1021",
    init: "0x0000",
    xorOut: "0x0000",
    refIn: false,
    refOut: false,
  },
  {
    id: "crc16-ibm",
    name: "CRC-16/IBM (ARC)",
    width: 16,
    poly: "0x8005",
    init: "0x0000",
    xorOut: "0x0000",
    refIn: true,
    refOut: true,
  },
];

function makeReflectedTable32(reversedPoly) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ reversedPoly : crc >>> 1;
    }
    table[i] = crc >>> 0;
  }
  return table;
}

function makeReflectedTable16(reversedPoly) {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ reversedPoly : crc >>> 1;
    }
    table[i] = crc & 0xffff;
  }
  return table;
}

function makeDirectTable16(poly) {
  const table = new Uint16Array(256);
  for (let i = 0; i < 256; i += 1) {
    let crc = i << 8;
    for (let j = 0; j < 8; j += 1) {
      crc = crc & 0x8000 ? (crc << 1) ^ poly : crc << 1;
    }
    table[i] = crc & 0xffff;
  }
  return table;
}

const TABLE_CRC32 = makeReflectedTable32(0xedb88320);
const TABLE_CRC32C = makeReflectedTable32(0x82f63b78);
const TABLE_CRC16_MODBUS = makeReflectedTable16(0xa001);
const TABLE_CRC16_CCITT = makeDirectTable16(0x1021);

function computeReflected32(bytes, table) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function computeReflected16(bytes, table, init) {
  let crc = init;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return crc & 0xffff;
}

function computeDirect16(bytes, table, init) {
  let crc = init;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = table[((crc >>> 8) ^ bytes[i]) & 0xff] ^ ((crc << 8) & 0xffff);
  }
  return crc & 0xffff;
}

export function parseCrcHexBytes(hexInput) {
  if (typeof hexInput !== "string" || !hexInput.trim()) {
    throw new CrcError("EMPTY_INPUT", "Please enter Hex bytes.");
  }
  const cleaned = hexInput
    .replace(/0x/gi, "")
    .replace(/\\x/gi, "")
    .replace(/[\s,:\-;]+/g, "");
  if (!cleaned) {
    throw new CrcError("EMPTY_INPUT", "No hex digits found.");
  }
  if (/[^0-9a-fA-F]/.test(cleaned)) {
    throw new CrcError("INVALID_HEX", "Input contains non-hexadecimal characters.");
  }
  if (cleaned.length % 2 !== 0) {
    throw new CrcError("ODD_HEX", "Hex string length must be even.");
  }
  const out = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function computeCrcBytes(bytes) {
  if (!(bytes instanceof Uint8Array)) {
    throw new CrcError("INVALID_BYTES", "Expected Uint8Array input.");
  }
  if (bytes.length > CRC_LIMITS.maxFileBytes) {
    throw new CrcError("INPUT_TOO_LARGE", "Input exceeds 50 MB limit.");
  }

  const values = {
    crc32: computeReflected32(bytes, TABLE_CRC32),
    crc32c: computeReflected32(bytes, TABLE_CRC32C),
    "crc16-modbus": computeReflected16(bytes, TABLE_CRC16_MODBUS, 0xffff),
    "crc16-ccitt-false": computeDirect16(bytes, TABLE_CRC16_CCITT, 0xffff),
    "crc16-xmodem": computeDirect16(bytes, TABLE_CRC16_CCITT, 0x0000),
    "crc16-ibm": computeReflected16(bytes, TABLE_CRC16_MODBUS, 0x0000),
  };

  return CRC_ALGORITHMS.map((meta) => {
    const val = values[meta.id];
    const hexWidth = meta.width / 4;
    const hexUpper = val.toString(16).toUpperCase().padStart(hexWidth, "0");
    return {
      ...meta,
      value: val,
      hexUpper,
      hexLower: hexUpper.toLowerCase(),
      prefixedHex: `0x${hexUpper}`,
      decimal: String(val),
    };
  });
}

export function computeCrcFromInput(input, mode = "text") {
  if (mode === "hex") {
    const bytes = parseCrcHexBytes(input);
    return {
      byteCount: bytes.length,
      results: computeCrcBytes(bytes),
    };
  }
  if (typeof input !== "string" || !input.length) {
    throw new CrcError("EMPTY_INPUT", "Please enter text to compute CRC.");
  }
  if (input.length > CRC_LIMITS.maxTextChars) {
    throw new CrcError("INPUT_TOO_LARGE", "Text input exceeds 500,000 characters.");
  }
  const bytes = new TextEncoder().encode(input);
  return {
    byteCount: bytes.length,
    results: computeCrcBytes(bytes),
  };
}
