const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder("utf-8", { fatal: true });

// OID 1.2.840.113549.1.1.1 (rsaEncryption) + NULL
const RSA_ALGORITHM_IDENTIFIER = new Uint8Array([
  0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
]);
const RSA_OID_BYTES = new Uint8Array([0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01]);

export const RSA_LIMITS = {
  minModulusBits: 512,
  maxModulusBits: 4096,
  maxInputBytes: 64 * 1024,
  maxPemLength: 32 * 1024,
};

export const RSA_PADDING_SCHEMES = {
  "pkcs1-v1_5": {
    id: "pkcs1-v1_5",
    overheadBytes: 11,
    hash: null,
  },
  "oaep-sha256": {
    id: "oaep-sha256",
    overheadBytes: 66,
    hash: "SHA-256",
  },
  "oaep-sha1": {
    id: "oaep-sha1",
    overheadBytes: 42,
    hash: "SHA-1",
  },
};

export const RSA_SIGN_ALGORITHMS = {
  "SHA-256": { id: "SHA-256", label: "RSA2 (SHA-256)" },
  "SHA-1": { id: "SHA-1", label: "RSA (SHA-1)" },
  "SHA-384": { id: "SHA-384", label: "SHA-384" },
  "SHA-512": { id: "SHA-512", label: "SHA-512" },
};

function createRsaError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function getSubtle() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw createRsaError(
      "WEB_CRYPTO_UNAVAILABLE",
      "Web Crypto API is unavailable in the current environment.",
    );
  }
  return subtle;
}

export function bytesToBase64(bytes) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64ToBytes(base64) {
  const normalized = String(base64 ?? "").replace(/\s+/g, "");
  if (!normalized || normalized.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    throw createRsaError("INVALID_BASE64", "Invalid Base64 content.");
  }
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(normalized, "base64"));
  }
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex) {
  const normalized = String(hex ?? "").replace(/\s+/g, "");
  if (!normalized || normalized.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(normalized)) {
    throw createRsaError("INVALID_HEX", "Invalid hexadecimal content.");
  }
  const bytes = new Uint8Array(normalized.length / 2);
  for (let i = 0; i < normalized.length; i += 2) {
    bytes[i / 2] = Number.parseInt(normalized.slice(i, i + 2), 16);
  }
  return bytes;
}

function encodeCiphertext(bytes, encoding) {
  return encoding === "hex" ? bytesToHex(bytes) : bytesToBase64(bytes);
}

function decodeCiphertext(value, encoding) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) {
    throw createRsaError("EMPTY_INPUT", "Input content cannot be empty.");
  }
  return encoding === "hex" ? hexToBytes(trimmed) : base64ToBytes(trimmed);
}

function formatPem(label, derBytes) {
  const b64 = bytesToBase64(derBytes);
  const lines = [];
  for (let i = 0; i < b64.length; i += 64) {
    lines.push(b64.slice(i, i + 64));
  }
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

function concatBytes(...arrays) {
  const total = arrays.reduce((sum, item) => sum + item.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const item of arrays) {
    result.set(item, offset);
    offset += item.length;
  }
  return result;
}

function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// --- ASN.1 DER helpers ---

function encodeDerLength(length) {
  if (length < 0x80) {
    return new Uint8Array([length]);
  }
  const bytes = [];
  let value = length;
  while (value > 0) {
    bytes.unshift(value & 0xff);
    value >>>= 8;
  }
  return new Uint8Array([0x80 | bytes.length, ...bytes]);
}

function encodeDerTlv(tag, content) {
  return concatBytes(new Uint8Array([tag]), encodeDerLength(content.length), content);
}

function parseDerTlv(bytes, offset = 0) {
  if (offset >= bytes.length) {
    throw createRsaError("INVALID_ASN1", "Unexpected end of ASN.1 DER data.");
  }
  const tag = bytes[offset];
  let cursor = offset + 1;
  if (cursor >= bytes.length) {
    throw createRsaError("INVALID_ASN1", "Missing ASN.1 length byte.");
  }
  const firstLen = bytes[cursor];
  cursor += 1;

  let length = 0;
  if (firstLen < 0x80) {
    length = firstLen;
  } else {
    const numOctets = firstLen & 0x7f;
    if (numOctets === 0 || numOctets > 4 || cursor + numOctets > bytes.length) {
      throw createRsaError("INVALID_ASN1", "Unsupported or truncated ASN.1 length.");
    }
    for (let i = 0; i < numOctets; i += 1) {
      length = length * 256 + bytes[cursor + i];
    }
    cursor += numOctets;
  }

  const end = cursor + length;
  if (end > bytes.length) {
    throw createRsaError("INVALID_ASN1", "ASN.1 element exceeds buffer boundary.");
  }

  return {
    tag,
    headerLength: cursor - offset,
    value: bytes.subarray(cursor, end),
    raw: bytes.subarray(offset, end),
    nextOffset: end,
  };
}

function parseDerSequenceChildren(bytes) {
  const outer = parseDerTlv(bytes, 0);
  if (outer.tag !== 0x30 || outer.nextOffset !== bytes.length) {
    throw createRsaError("INVALID_ASN1", "Expected a single DER SEQUENCE.");
  }
  const children = [];
  let cursor = 0;
  while (cursor < outer.value.length) {
    const child = parseDerTlv(outer.value, cursor);
    children.push(child);
    cursor = child.nextOffset;
  }
  return children;
}

function derIntegerToUnsignedBytes(node) {
  if (node.tag !== 0x02 || node.value.length === 0) {
    throw createRsaError("INVALID_ASN1", "Expected a DER INTEGER.");
  }
  if (node.value[0] & 0x80) {
    throw createRsaError("INVALID_ASN1", "RSA integer must be non-negative.");
  }
  let start = 0;
  while (start < node.value.length - 1 && node.value[start] === 0) {
    start += 1;
  }
  return node.value.subarray(start);
}

function bytesToBigInt(bytes) {
  if (bytes.length === 0) return 0n;
  return BigInt(`0x${bytesToHex(bytes)}`);
}

function bigIntToBytes(value, fixedLength = null) {
  if (value < 0n) {
    throw createRsaError("INVALID_RSA_MATH", "Negative BigInt is not supported.");
  }
  let hex = value.toString(16);
  if (hex.length % 2 !== 0) {
    hex = `0${hex}`;
  }
  const raw = hexToBytes(hex);
  if (fixedLength == null) {
    return raw;
  }
  if (raw.length > fixedLength) {
    throw createRsaError("INVALID_RSA_MATH", "Integer exceeds modulus byte length.");
  }
  if (raw.length === fixedLength) {
    return raw;
  }
  const padded = new Uint8Array(fixedLength);
  padded.set(raw, fixedLength - raw.length);
  return padded;
}

function modPow(base, exponent, modulus) {
  if (modulus <= 0n) {
    throw createRsaError("INVALID_RSA_MATH", "Modulus must be positive.");
  }
  let result = 1n;
  let b = ((base % modulus) + modulus) % modulus;
  let e = exponent;
  while (e > 0n) {
    if (e & 1n) {
      result = (result * b) % modulus;
    }
    e >>= 1n;
    if (e > 0n) {
      b = (b * b) % modulus;
    }
  }
  return result;
}

function extractPemPayload(pem) {
  const text = String(pem ?? "").trim();
  if (!text) {
    throw createRsaError("EMPTY_KEY", "Key content cannot be empty.");
  }
  if (text.length > RSA_LIMITS.maxPemLength) {
    throw createRsaError("KEY_TOO_LARGE", "Key content exceeds maximum length.");
  }
  const match = text.match(/-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/);
  if (match) {
    return {
      label: match[1].trim(),
      der: base64ToBytes(match[2]),
    };
  }
  if (text.includes("-----BEGIN")) {
    throw createRsaError("INVALID_PEM", "Malformed PEM header or footer.");
  }
  return {
    label: null,
    der: base64ToBytes(text),
  };
}

function validateRsaModulusBits(modulusBytes) {
  if (modulusBytes.length === 0) {
    throw createRsaError("INVALID_KEY", "RSA modulus cannot be empty.");
  }
  const topByte = modulusBytes[0];
  let topBits = 0;
  let temp = topByte;
  while (temp > 0) {
    topBits += 1;
    temp >>= 1;
  }
  const modulusBits = (modulusBytes.length - 1) * 8 + topBits;
  if (modulusBits < RSA_LIMITS.minModulusBits || modulusBits > RSA_LIMITS.maxModulusBits) {
    throw createRsaError(
      "UNSUPPORTED_KEY_SIZE",
      `RSA key size (${modulusBits} bits) must be between ${RSA_LIMITS.minModulusBits} and ${RSA_LIMITS.maxModulusBits} bits.`,
    );
  }
  return modulusBits;
}

function assertRsaAlgorithmIdentifier(algSeqNode) {
  const children = parseDerSequenceChildren(algSeqNode.raw);
  if (children.length === 0 || children[0].tag !== 0x06) {
    throw createRsaError("INVALID_KEY", "Missing algorithm OID in key.");
  }
  if (!bytesEqual(children[0].value, RSA_OID_BYTES)) {
    throw createRsaError("UNSUPPORTED_KEY_TYPE", "Only RSA keys (rsaEncryption OID) are supported.");
  }
}

function buildPublicKeyFromPkcs1(pkcs1Der) {
  const parts = parseDerSequenceChildren(pkcs1Der);
  if (parts.length !== 2) {
    throw createRsaError("INVALID_KEY", "Invalid PKCS#1 RSA public key structure.");
  }
  const nBytes = derIntegerToUnsignedBytes(parts[0]);
  const eBytes = derIntegerToUnsignedBytes(parts[1]);
  const n = bytesToBigInt(nBytes);
  const e = bytesToBigInt(eBytes);
  const modulusBits = validateRsaModulusBits(nBytes);
  if (e < 3n || (e & 1n) === 0n) {
    throw createRsaError("INVALID_KEY", "Invalid RSA public exponent.");
  }
  const bitString = encodeDerTlv(0x03, concatBytes(new Uint8Array([0x00]), pkcs1Der));
  const spkiDer = encodeDerTlv(0x30, concatBytes(RSA_ALGORITHM_IDENTIFIER, bitString));

  return {
    kind: "public",
    format: "PKCS#1",
    n,
    e,
    modulusBits,
    modulusBytes: Math.ceil(modulusBits / 8),
    pkcs1Der,
    spkiDer,
  };
}

function buildPublicKeyFromSpki(spkiDer) {
  const children = parseDerSequenceChildren(spkiDer);
  if (children.length !== 2 || children[1].tag !== 0x03) {
    throw createRsaError("INVALID_KEY", "Invalid SPKI public key structure.");
  }
  assertRsaAlgorithmIdentifier(children[0]);
  const bitString = children[1].value;
  if (bitString.length < 2 || bitString[0] !== 0x00) {
    throw createRsaError("INVALID_KEY", "Invalid SPKI public key bit string.");
  }
  const pkcs1Der = bitString.subarray(1);
  const parsed = buildPublicKeyFromPkcs1(pkcs1Der);
  return {
    ...parsed,
    format: "SPKI",
    spkiDer,
  };
}

function buildPrivateKeyFromPkcs1(pkcs1Der) {
  const parts = parseDerSequenceChildren(pkcs1Der);
  if (parts.length < 9) {
    throw createRsaError("INVALID_KEY", "Invalid PKCS#1 RSA private key structure.");
  }
  const nBytes = derIntegerToUnsignedBytes(parts[1]);
  const eBytes = derIntegerToUnsignedBytes(parts[2]);
  const dBytes = derIntegerToUnsignedBytes(parts[3]);
  const pBytes = derIntegerToUnsignedBytes(parts[4]);
  const qBytes = derIntegerToUnsignedBytes(parts[5]);
  const dpBytes = derIntegerToUnsignedBytes(parts[6]);
  const dqBytes = derIntegerToUnsignedBytes(parts[7]);
  const qiBytes = derIntegerToUnsignedBytes(parts[8]);

  const modulusBits = validateRsaModulusBits(nBytes);
  const n = bytesToBigInt(nBytes);
  const e = bytesToBigInt(eBytes);
  const d = bytesToBigInt(dBytes);
  const p = bytesToBigInt(pBytes);
  const q = bytesToBigInt(qBytes);
  const dp = bytesToBigInt(dpBytes);
  const dq = bytesToBigInt(dqBytes);
  const qi = bytesToBigInt(qiBytes);

  if (d <= 0n || p <= 1n || q <= 1n) {
    throw createRsaError("INVALID_KEY", "Invalid RSA private key parameters.");
  }

  const versionDer = encodeDerTlv(0x02, new Uint8Array([0x00]));
  const octetString = encodeDerTlv(0x04, pkcs1Der);
  const pkcs8Der = encodeDerTlv(0x30, concatBytes(versionDer, RSA_ALGORITHM_IDENTIFIER, octetString));

  return {
    kind: "private",
    format: "PKCS#1",
    n,
    e,
    d,
    p,
    q,
    dp,
    dq,
    qi,
    modulusBits,
    modulusBytes: Math.ceil(modulusBits / 8),
    pkcs1Der,
    pkcs8Der,
  };
}

function buildPrivateKeyFromPkcs8(pkcs8Der) {
  const children = parseDerSequenceChildren(pkcs8Der);
  if (children.length < 3 || children[0].tag !== 0x02 || children[2].tag !== 0x04) {
    throw createRsaError("INVALID_KEY", "Invalid PKCS#8 private key structure.");
  }
  assertRsaAlgorithmIdentifier(children[1]);
  const pkcs1Der = children[2].value;
  const parsed = buildPrivateKeyFromPkcs1(pkcs1Der);
  return {
    ...parsed,
    format: "PKCS#8",
    pkcs8Der,
  };
}

export function parsePublicKey(pem) {
  const { label, der } = extractPemPayload(pem);
  if (label === "RSA PUBLIC KEY") {
    return buildPublicKeyFromPkcs1(der);
  }
  if (label === "PUBLIC KEY") {
    return buildPublicKeyFromSpki(der);
  }
  if (label && label.includes("PRIVATE")) {
    throw createRsaError("KEY_KIND_MISMATCH", "Expected a public key, but received a private key.");
  }
  try {
    return buildPublicKeyFromSpki(der);
  } catch {
    return buildPublicKeyFromPkcs1(der);
  }
}

export function parsePrivateKey(pem) {
  const { label, der } = extractPemPayload(pem);
  if (label === "RSA PRIVATE KEY") {
    return buildPrivateKeyFromPkcs1(der);
  }
  if (label === "PRIVATE KEY") {
    return buildPrivateKeyFromPkcs8(der);
  }
  if (label && label.includes("PUBLIC")) {
    throw createRsaError("KEY_KIND_MISMATCH", "Expected a private key, but received a public key.");
  }
  try {
    return buildPrivateKeyFromPkcs8(der);
  } catch {
    return buildPrivateKeyFromPkcs1(der);
  }
}

export function inspectRsaKey(pem, expectedKind = "public", padding = "pkcs1-v1_5") {
  const trimmed = String(pem ?? "").trim();
  if (!trimmed) {
    return { valid: false, empty: true };
  }
  try {
    const parsed = expectedKind === "private" ? parsePrivateKey(trimmed) : parsePublicKey(trimmed);
    const scheme = RSA_PADDING_SCHEMES[padding] || RSA_PADDING_SCHEMES["pkcs1-v1_5"];
    const maxChunkBytes = Math.max(0, parsed.modulusBytes - scheme.overheadBytes);
    return {
      valid: true,
      empty: false,
      kind: parsed.kind,
      format: parsed.format,
      modulusBits: parsed.modulusBits,
      modulusBytes: parsed.modulusBytes,
      maxChunkBytes,
    };
  } catch (error) {
    return {
      valid: false,
      empty: false,
      errorCode: error.code || "INVALID_KEY",
      errorMessage: error.message,
    };
  }
}

function pkcs1EncryptBlock(chunk, key) {
  const k = key.modulusBytes;
  const maxLen = k - 11;
  if (chunk.length > maxLen) {
    throw createRsaError("CHUNK_TOO_LARGE", `Plaintext block exceeds ${maxLen} bytes.`);
  }
  const psLen = k - 3 - chunk.length;
  const ps = new Uint8Array(psLen);
  const randomBuf = new Uint8Array(Math.max(psLen * 2, 32));
  let filled = 0;
  while (filled < psLen) {
    globalThis.crypto.getRandomValues(randomBuf);
    for (let i = 0; i < randomBuf.length && filled < psLen; i += 1) {
      if (randomBuf[i] !== 0) {
        ps[filled] = randomBuf[i];
        filled += 1;
      }
    }
  }
  const em = new Uint8Array(k);
  em[0] = 0x00;
  em[1] = 0x02;
  em.set(ps, 2);
  em[2 + psLen] = 0x00;
  em.set(chunk, 3 + psLen);

  const m = bytesToBigInt(em);
  const c = modPow(m, key.e, key.n);
  return bigIntToBytes(c, k);
}

function rsaPrivateExponentiate(cipherInt, key) {
  if (key.p && key.q && key.dp && key.dq && key.qi) {
    const m1 = modPow(cipherInt % key.p, key.dp, key.p);
    const m2 = modPow(cipherInt % key.q, key.dq, key.q);
    let diff = (m1 - m2) % key.p;
    if (diff < 0n) diff += key.p;
    const h = (key.qi * diff) % key.p;
    return m2 + h * key.q;
  }
  return modPow(cipherInt, key.d, key.n);
}

function pkcs1DecryptBlock(block, key) {
  const k = key.modulusBytes;
  if (block.length !== k) {
    throw createRsaError("INVALID_CIPHERTEXT", "Ciphertext block length does not match RSA modulus.");
  }
  const c = bytesToBigInt(block);
  if (c >= key.n) {
    throw createRsaError("INVALID_CIPHERTEXT", "Ciphertext block out of modulus range.");
  }
  const m = rsaPrivateExponentiate(c, key);
  const em = bigIntToBytes(m, k);
  if (em[0] !== 0x00 || em[1] !== 0x02) {
    throw createRsaError("DECRYPT_FAILED", "PKCS#1 v1.5 padding verification failed.");
  }
  let separatorIndex = -1;
  for (let i = 2; i < em.length; i += 1) {
    if (em[i] === 0x00) {
      separatorIndex = i;
      break;
    }
  }
  if (separatorIndex < 10) {
    throw createRsaError("DECRYPT_FAILED", "Invalid PKCS#1 v1.5 padding separator.");
  }
  return em.subarray(separatorIndex + 1);
}

function assertPlaintextBytes(plaintext) {
  const text = String(plaintext ?? "");
  if (!text) {
    throw createRsaError("EMPTY_INPUT", "Plaintext cannot be empty.");
  }
  const bytes = TEXT_ENCODER.encode(text);
  if (bytes.length > RSA_LIMITS.maxInputBytes) {
    throw createRsaError(
      "INPUT_TOO_LARGE",
      `Input exceeds ${RSA_LIMITS.maxInputBytes.toLocaleString("en-US")} bytes.`,
    );
  }
  return bytes;
}

export async function rsaEncrypt(plaintext, publicKeyPem, options = {}) {
  const padding = options.padding || "pkcs1-v1_5";
  const outputEncoding = options.outputEncoding || "base64";
  const scheme = RSA_PADDING_SCHEMES[padding];
  if (!scheme) {
    throw createRsaError("UNSUPPORTED_PADDING", `Unsupported padding scheme: ${padding}`);
  }

  const bytes = assertPlaintextBytes(plaintext);
  const key = parsePublicKey(publicKeyPem);
  const maxChunk = key.modulusBytes - scheme.overheadBytes;
  if (maxChunk <= 0) {
    throw createRsaError(
      "KEY_TOO_SMALL_FOR_PADDING",
      `Key size (${key.modulusBits} bit) is too small for ${padding}.`,
    );
  }

  const chunks = [];
  for (let i = 0; i < bytes.length; i += maxChunk) {
    chunks.push(bytes.subarray(i, i + maxChunk));
  }

  let encryptedChunks;
  if (padding === "pkcs1-v1_5") {
    encryptedChunks = chunks.map((chunk) => pkcs1EncryptBlock(chunk, key));
  } else {
    const subtle = getSubtle();
    const cryptoKey = await subtle.importKey(
      "spki",
      key.spkiDer,
      { name: "RSA-OAEP", hash: scheme.hash },
      false,
      ["encrypt"],
    );
    encryptedChunks = [];
    for (const chunk of chunks) {
      const cipher = await subtle.encrypt({ name: "RSA-OAEP" }, cryptoKey, chunk);
      encryptedChunks.push(new Uint8Array(cipher));
    }
  }

  const combined = concatBytes(...encryptedChunks);
  return {
    ciphertext: encodeCiphertext(combined, outputEncoding),
    chunkCount: chunks.length,
    modulusBits: key.modulusBits,
    keyFormat: key.format,
    byteLength: combined.length,
  };
}

export async function rsaDecrypt(ciphertext, privateKeyPem, options = {}) {
  const padding = options.padding || "pkcs1-v1_5";
  const inputEncoding = options.inputEncoding || "base64";
  const scheme = RSA_PADDING_SCHEMES[padding];
  if (!scheme) {
    throw createRsaError("UNSUPPORTED_PADDING", `Unsupported padding scheme: ${padding}`);
  }

  const cipherBytes = decodeCiphertext(ciphertext, inputEncoding);
  if (cipherBytes.length > RSA_LIMITS.maxInputBytes * 4) {
    throw createRsaError("INPUT_TOO_LARGE", "Ciphertext exceeds maximum supported length.");
  }

  const key = parsePrivateKey(privateKeyPem);
  const k = key.modulusBytes;
  if (cipherBytes.length === 0 || cipherBytes.length % k !== 0) {
    throw createRsaError(
      "INVALID_CIPHERTEXT",
      `Ciphertext length (${cipherBytes.length} bytes) must be a positive multiple of ${k} bytes.`,
    );
  }

  const chunkCount = cipherBytes.length / k;
  const plainChunks = [];

  if (padding === "pkcs1-v1_5") {
    for (let i = 0; i < cipherBytes.length; i += k) {
      plainChunks.push(pkcs1DecryptBlock(cipherBytes.subarray(i, i + k), key));
    }
  } else {
    const subtle = getSubtle();
    const cryptoKey = await subtle.importKey(
      "pkcs8",
      key.pkcs8Der,
      { name: "RSA-OAEP", hash: scheme.hash },
      false,
      ["decrypt"],
    );
    try {
      for (let i = 0; i < cipherBytes.length; i += k) {
        const decrypted = await subtle.decrypt(
          { name: "RSA-OAEP" },
          cryptoKey,
          cipherBytes.subarray(i, i + k),
        );
        plainChunks.push(new Uint8Array(decrypted));
      }
    } catch {
      throw createRsaError(
        "DECRYPT_FAILED",
        "RSA decryption failed. Check that the private key, padding scheme, and ciphertext match.",
      );
    }
  }

  const combined = concatBytes(...plainChunks);
  let plaintext;
  try {
    plaintext = TEXT_DECODER.decode(combined);
  } catch {
    throw createRsaError("INVALID_UTF8", "Decrypted bytes are not valid UTF-8 text.");
  }

  return {
    plaintext,
    chunkCount,
    modulusBits: key.modulusBits,
    keyFormat: key.format,
    byteLength: combined.length,
  };
}

export async function rsaSign(message, privateKeyPem, options = {}) {
  const hash = options.hash || "SHA-256";
  const outputEncoding = options.outputEncoding || "base64";
  if (!RSA_SIGN_ALGORITHMS[hash]) {
    throw createRsaError("UNSUPPORTED_HASH", `Unsupported hash algorithm: ${hash}`);
  }
  const bytes = assertPlaintextBytes(message);
  const key = parsePrivateKey(privateKeyPem);
  const subtle = getSubtle();
  const cryptoKey = await subtle.importKey(
    "pkcs8",
    key.pkcs8Der,
    { name: "RSASSA-PKCS1-v1_5", hash },
    false,
    ["sign"],
  );
  const sigBuf = await subtle.sign({ name: "RSASSA-PKCS1-v1_5" }, cryptoKey, bytes);
  const sigBytes = new Uint8Array(sigBuf);
  return {
    signature: encodeCiphertext(sigBytes, outputEncoding),
    hash,
    modulusBits: key.modulusBits,
    keyFormat: key.format,
    byteLength: sigBytes.length,
  };
}

export async function rsaVerify(message, signature, publicKeyPem, options = {}) {
  const hash = options.hash || "SHA-256";
  const inputEncoding = options.inputEncoding || "base64";
  if (!RSA_SIGN_ALGORITHMS[hash]) {
    throw createRsaError("UNSUPPORTED_HASH", `Unsupported hash algorithm: ${hash}`);
  }
  const bytes = assertPlaintextBytes(message);
  const sigBytes = decodeCiphertext(signature, inputEncoding);
  const key = parsePublicKey(publicKeyPem);
  const subtle = getSubtle();
  const cryptoKey = await subtle.importKey(
    "spki",
    key.spkiDer,
    { name: "RSASSA-PKCS1-v1_5", hash },
    false,
    ["verify"],
  );
  const verified = await subtle.verify({ name: "RSASSA-PKCS1-v1_5" }, cryptoKey, sigBytes, bytes);
  return {
    verified,
    hash,
    modulusBits: key.modulusBits,
    keyFormat: key.format,
  };
}

export async function generateRsaKeyPair(options = {}) {
  const modulusBits = Number(options.modulusBits || 2048);
  const format = options.format === "pkcs1" ? "pkcs1" : "pkcs8";
  if (![1024, 2048, 4096].includes(modulusBits)) {
    throw createRsaError("UNSUPPORTED_KEY_SIZE", "Supported key sizes are 1024, 2048, and 4096 bits.");
  }
  const subtle = getSubtle();
  const keyPair = await subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: modulusBits,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true,
    ["encrypt", "decrypt"],
  );

  const spkiBuffer = await subtle.exportKey("spki", keyPair.publicKey);
  const pkcs8Buffer = await subtle.exportKey("pkcs8", keyPair.privateKey);
  const spkiDer = new Uint8Array(spkiBuffer);
  const pkcs8Der = new Uint8Array(pkcs8Buffer);

  if (format === "pkcs1") {
    const pub = buildPublicKeyFromSpki(spkiDer);
    const priv = buildPrivateKeyFromPkcs8(pkcs8Der);
    return {
      publicKey: formatPem("RSA PUBLIC KEY", pub.pkcs1Der),
      privateKey: formatPem("RSA PRIVATE KEY", priv.pkcs1Der),
      modulusBits,
      format: "PKCS#1",
    };
  }

  return {
    publicKey: formatPem("PUBLIC KEY", spkiDer),
    privateKey: formatPem("PRIVATE KEY", pkcs8Der),
    modulusBits,
    format: "PKCS#8 / SPKI",
  };
}

export function convertPublicKeyFormat(pem, targetFormat) {
  const parsed = parsePublicKey(pem);
  if (targetFormat === "pkcs1") {
    return formatPem("RSA PUBLIC KEY", parsed.pkcs1Der);
  }
  return formatPem("PUBLIC KEY", parsed.spkiDer);
}

export function convertPrivateKeyFormat(pem, targetFormat) {
  const parsed = parsePrivateKey(pem);
  if (targetFormat === "pkcs1") {
    return formatPem("RSA PRIVATE KEY", parsed.pkcs1Der);
  }
  return formatPem("PRIVATE KEY", parsed.pkcs8Der);
}
