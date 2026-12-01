/**
 * Pure-frontend Base58, Base58Check, and Base62 encoder/decoder.
 * Uses BigInt arithmetic so leading zero bytes and arbitrarily large integers remain exact.
 */

export const BASE58_ALPHABETS = {
  bitcoin: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
  flickr: "123456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ",
};

export const BASE62_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export const BASE58_LIMITS = {
  maxBytes: 65_536,
};

export class Base58Error extends Error {
  constructor(code, message) {
    super(message);
    this.name = "Base58Error";
    this.code = code;
  }
}

function buildReverseMap(alphabet) {
  const map = new Map();
  for (let i = 0; i < alphabet.length; i += 1) {
    map.set(alphabet[i], BigInt(i));
  }
  return map;
}

const REVERSE_MAPS = {
  bitcoin: buildReverseMap(BASE58_ALPHABETS.bitcoin),
  flickr: buildReverseMap(BASE58_ALPHABETS.flickr),
  base62: buildReverseMap(BASE62_ALPHABET),
};

function encodeBytesWithBase(bytes, alphabet) {
  if (!(bytes instanceof Uint8Array)) {
    throw new Base58Error("INVALID_BYTES", "Expected Uint8Array input.");
  }
  if (bytes.length > BASE58_LIMITS.maxBytes) {
    throw new Base58Error(
      "INPUT_TOO_LARGE",
      `Input exceeds ${BASE58_LIMITS.maxBytes.toLocaleString("en-US")} bytes.`,
    );
  }
  if (bytes.length === 0) return "";

  const base = BigInt(alphabet.length);
  let leadingZeros = 0;
  while (leadingZeros < bytes.length && bytes[leadingZeros] === 0) {
    leadingZeros += 1;
  }

  let value = 0n;
  for (let i = leadingZeros; i < bytes.length; i += 1) {
    value = (value << 8n) + BigInt(bytes[i]);
  }

  const chars = [];
  while (value > 0n) {
    const rem = Number(value % base);
    value /= base;
    chars.push(alphabet[rem]);
  }

  const zeroChar = alphabet[0];
  for (let i = 0; i < leadingZeros; i += 1) {
    chars.push(zeroChar);
  }

  return chars.reverse().join("");
}

function decodeStringWithBase(input, alphabet, reverseMap) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Base58Error("EMPTY_INPUT", "Please enter an encoded string.");
  }
  const cleaned = input.trim();
  if (cleaned.length > BASE58_LIMITS.maxBytes * 2) {
    throw new Base58Error("INPUT_TOO_LARGE", "Encoded input exceeds maximum length.");
  }

  const base = BigInt(alphabet.length);
  const zeroChar = alphabet[0];
  let leadingZeros = 0;
  while (leadingZeros < cleaned.length && cleaned[leadingZeros] === zeroChar) {
    leadingZeros += 1;
  }

  let value = 0n;
  for (let i = 0; i < cleaned.length; i += 1) {
    const digit = reverseMap.get(cleaned[i]);
    if (digit === undefined) {
      throw new Base58Error(
        "INVALID_CHARACTER",
        `Invalid character '${cleaned[i]}' at position ${i + 1}.`,
      );
    }
    value = value * base + digit;
  }

  const tail = [];
  while (value > 0n) {
    tail.push(Number(value & 0xffn));
    value >>= 8n;
  }
  tail.reverse();

  const out = new Uint8Array(leadingZeros + tail.length);
  out.set(tail, leadingZeros);
  return out;
}

export function encodeBase58(bytes, alphabetName = "bitcoin") {
  const alphabet = BASE58_ALPHABETS[alphabetName];
  if (!alphabet) {
    throw new Base58Error("UNSUPPORTED_ALPHABET", `Unknown Base58 alphabet: ${alphabetName}`);
  }
  return encodeBytesWithBase(bytes, alphabet);
}

export function decodeBase58(encoded, alphabetName = "bitcoin") {
  const alphabet = BASE58_ALPHABETS[alphabetName];
  const reverse = REVERSE_MAPS[alphabetName];
  if (!alphabet || !reverse) {
    throw new Base58Error("UNSUPPORTED_ALPHABET", `Unknown Base58 alphabet: ${alphabetName}`);
  }
  return decodeStringWithBase(encoded, alphabet, reverse);
}

export function encodeBase62Bytes(bytes) {
  return encodeBytesWithBase(bytes, BASE62_ALPHABET);
}

export function decodeBase62Bytes(encoded) {
  return decodeStringWithBase(encoded, BASE62_ALPHABET, REVERSE_MAPS.base62);
}

export function encodeBase62BigInt(decimalInput) {
  const trimmed = String(decimalInput ?? "").trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new Base58Error("INVALID_INTEGER", "Base62 integer mode requires a non-negative integer.");
  }
  let value = BigInt(trimmed);
  if (value === 0n) return "0";
  const chars = [];
  while (value > 0n) {
    chars.push(BASE62_ALPHABET[Number(value % 62n)]);
    value /= 62n;
  }
  return chars.reverse().join("");
}

export function decodeBase62BigInt(encoded) {
  const cleaned = String(encoded ?? "").trim();
  if (!cleaned) {
    throw new Base58Error("EMPTY_INPUT", "Please enter a Base62 string.");
  }
  let value = 0n;
  for (let i = 0; i < cleaned.length; i += 1) {
    const digit = REVERSE_MAPS.base62.get(cleaned[i]);
    if (digit === undefined) {
      throw new Base58Error("INVALID_CHARACTER", `Invalid Base62 character '${cleaned[i]}'.`);
    }
    value = value * 62n + digit;
  }
  return value.toString(10);
}

async function doubleSha256(bytes) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Base58Error("CRYPTO_UNAVAILABLE", "Web Crypto SHA-256 is unavailable.");
  }
  const first = await subtle.digest("SHA-256", bytes);
  const second = await subtle.digest("SHA-256", first);
  return new Uint8Array(second);
}

export async function encodeBase58Check(bytes, alphabetName = "bitcoin") {
  if (!(bytes instanceof Uint8Array)) {
    throw new Base58Error("INVALID_BYTES", "Expected Uint8Array payload.");
  }
  if (bytes.length > BASE58_LIMITS.maxBytes) {
    throw new Base58Error("INPUT_TOO_LARGE", "Payload exceeds size limit.");
  }
  const digest = await doubleSha256(bytes);
  const combined = new Uint8Array(bytes.length + 4);
  combined.set(bytes, 0);
  combined.set(digest.subarray(0, 4), bytes.length);
  return encodeBase58(combined, alphabetName);
}

export async function decodeBase58Check(encoded, alphabetName = "bitcoin") {
  const decoded = decodeBase58(encoded, alphabetName);
  if (decoded.length < 4) {
    throw new Base58Error("INVALID_CHECKSUM", "Base58Check payload is too short to contain a checksum.");
  }
  const payload = decoded.subarray(0, decoded.length - 4);
  const checksum = decoded.subarray(decoded.length - 4);
  const expected = await doubleSha256(payload);
  for (let i = 0; i < 4; i += 1) {
    if (checksum[i] !== expected[i]) {
      throw new Base58Error("CHECKSUM_MISMATCH", "Base58Check checksum verification failed.");
    }
  }
  return payload;
}
