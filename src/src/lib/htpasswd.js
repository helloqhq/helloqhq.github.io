// Pure-frontend Apache / Nginx htpasswd generator & verifier.
// Supports APR1-MD5 ($apr1$), Bcrypt ($2y$ / $2b$), SHA-1 ({SHA}), SSHA ({SSHA}), and Plaintext.

import { hashBcrypt, verifyBcrypt } from "./bcrypt-tool.js";
import { sha1Bytes } from "./torrent-magnet.js";

const utf8Encoder = new TextEncoder();
const APR1_ALPHABET = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

// ---------------------------------------------------------------------------
// Pure-JS MD5 (RFC 1321) returning raw 16-byte Uint8Array
// ---------------------------------------------------------------------------
const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = new Uint32Array(64);
for (let i = 0; i < 64; i += 1) {
  MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

export function md5Bytes(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  const bitLen = BigInt(data.length) * 8n;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const totalLen = data.length + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setBigUint64(totalLen - 8, bitLen, true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      M[i] = view.getUint32(offset + i * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i += 1) {
      let F;
      let g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      const sum = (A + F + MD5_K[i] + M[g]) >>> 0;
      const rot = ((sum << MD5_S[i]) | (sum >>> (32 - MD5_S[i]))) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rot) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

function concatBytes(...arrays) {
  const len = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(len);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function bytesToBase64Std(bytes) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const t = (a << 16) | (b << 8) | c;
    out += chars[(t >>> 18) & 63];
    out += chars[(t >>> 12) & 63];
    out += i + 1 < bytes.length ? chars[(t >>> 6) & 63] : "=";
    out += i + 2 < bytes.length ? chars[t & 63] : "=";
  }
  return out;
}

function base64StdToBytes(str) {
  const clean = String(str ?? "").trim();
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const map = new Int16Array(128).fill(-1);
  for (let i = 0; i < chars.length; i += 1) map[chars.charCodeAt(i)] = i;
  const pad = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  const out = new Uint8Array((clean.length * 3) / 4 - pad);
  let idx = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const a = map[clean.charCodeAt(i)];
    const b = map[clean.charCodeAt(i + 1)];
    const c = clean[i + 2] === "=" ? 0 : map[clean.charCodeAt(i + 2)];
    const d = clean[i + 3] === "=" ? 0 : map[clean.charCodeAt(i + 3)];
    const t = (a << 18) | (b << 12) | (c << 6) | d;
    out[idx++] = (t >>> 16) & 0xff;
    if (clean[i + 2] !== "=") out[idx++] = (t >>> 8) & 0xff;
    if (clean[i + 3] !== "=") out[idx++] = t & 0xff;
  }
  return out;
}

function to64(value, count) {
  let v = value;
  let out = "";
  for (let i = 0; i < count; i += 1) {
    out += APR1_ALPHABET[v & 0x3f];
    v >>>= 6;
  }
  return out;
}

function randomBytes(length) {
  const out = new Uint8Array(length);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(out);
  } else {
    for (let i = 0; i < length; i += 1) {
      out[i] = Math.floor(Math.random() * 256);
    }
  }
  return out;
}

export function generateApr1Salt(length = 8) {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += APR1_ALPHABET[bytes[i] % APR1_ALPHABET.length];
  }
  return out;
}

// Apache APR1-MD5 exact specification (apr_md5_encode)
export function hashApr1Md5(password, saltInput) {
  const pwBytes = utf8Encoder.encode(String(password ?? ""));
  const rawSalt = (saltInput ? String(saltInput) : generateApr1Salt(8)).slice(0, 8);
  const saltBytes = utf8Encoder.encode(rawSalt);
  const magic = utf8Encoder.encode("$apr1$");

  // Alternate digest: MD5(password + salt + password)
  const alt = md5Bytes(concatBytes(pwBytes, saltBytes, pwBytes));

  // Initial context: password + "$apr1$" + salt
  const initChunks = [pwBytes, magic, saltBytes];
  for (let pl = pwBytes.length; pl > 0; pl -= 16) {
    initChunks.push(alt.subarray(0, Math.min(16, pl)));
  }
  const zeroByte = new Uint8Array([0]);
  const firstPwByte = pwBytes.length > 0 ? pwBytes.subarray(0, 1) : zeroByte;
  for (let i = pwBytes.length; i > 0; i >>>= 1) {
    initChunks.push((i & 1) ? zeroByte : firstPwByte);
  }
  let digest = md5Bytes(concatBytes(...initChunks));

  // 1000 rounds
  for (let i = 0; i < 1000; i += 1) {
    const parts = [];
    parts.push(i & 1 ? pwBytes : digest);
    if (i % 3 !== 0) parts.push(saltBytes);
    if (i % 7 !== 0) parts.push(pwBytes);
    parts.push(i & 1 ? digest : pwBytes);
    digest = md5Bytes(concatBytes(...parts));
  }

  const encoded =
    to64((digest[0] << 16) | (digest[6] << 8) | digest[12], 4) +
    to64((digest[1] << 16) | (digest[7] << 8) | digest[13], 4) +
    to64((digest[2] << 16) | (digest[8] << 8) | digest[14], 4) +
    to64((digest[3] << 16) | (digest[9] << 8) | digest[15], 4) +
    to64((digest[4] << 16) | (digest[10] << 8) | digest[5], 4) +
    to64(digest[11], 2);

  return `$apr1$${rawSalt}$${encoded}`;
}

export function hashSha1Htpasswd(password) {
  const digest = sha1Bytes(utf8Encoder.encode(String(password ?? "")));
  return `{SHA}${bytesToBase64Std(digest)}`;
}

export function hashSshaHtpasswd(password, saltBytesInput) {
  const salt = saltBytesInput instanceof Uint8Array ? saltBytesInput : randomBytes(4);
  const digest = sha1Bytes(concatBytes(utf8Encoder.encode(String(password ?? "")), salt));
  return `{SSHA}${bytesToBase64Std(concatBytes(digest, salt))}`;
}

export const HTPASSWD_ALGORITHMS = [
  {
    id: "apr1",
    zh: "APR1-MD5 ($apr1$ · Apache/Nginx 通用)",
    en: "APR1-MD5 ($apr1$ · Apache/Nginx default)",
  },
  {
    id: "bcrypt-2y",
    zh: "Bcrypt ($2y$ · 高安全性推荐)",
    en: "Bcrypt ($2y$ · Recommended)",
  },
  {
    id: "bcrypt-2b",
    zh: "Bcrypt ($2b$ · 现代标准)",
    en: "Bcrypt ($2b$ · Modern standard)",
  },
  {
    id: "sha1",
    zh: "SHA-1 ({SHA} · 兼容旧系统)",
    en: "SHA-1 ({SHA} · Legacy compatible)",
  },
  {
    id: "ssha",
    zh: "Salted SHA-1 ({SSHA} · LDAP/Nginx)",
    en: "Salted SHA-1 ({SSHA} · LDAP/Nginx)",
  },
  {
    id: "plain",
    zh: "明文 (Plain · 仅限本地测试)",
    en: "Plaintext (Testing only)",
  },
];

export function generateHtpasswdEntry(username, password, options = {}) {
  const user = String(username ?? "").trim();
  const pw = String(password ?? "");
  if (!user) throw new Error("EMPTY_USERNAME");
  if (/[:\r\n]/.test(user)) throw new Error("INVALID_USERNAME");
  if (!pw) throw new Error("EMPTY_PASSWORD");

  const algorithm = options.algorithm || "apr1";
  const bcryptRounds = Math.min(12, Math.max(4, Number(options.bcryptRounds || 10)));

  let hash = "";
  if (algorithm === "apr1") {
    hash = hashApr1Md5(pw, options.salt);
  } else if (algorithm === "bcrypt-2y") {
    hash = hashBcrypt(pw, { rounds: bcryptRounds, version: "2y" }).hash;
  } else if (algorithm === "bcrypt-2b") {
    hash = hashBcrypt(pw, { rounds: bcryptRounds, version: "2b" }).hash;
  } else if (algorithm === "sha1") {
    hash = hashSha1Htpasswd(pw);
  } else if (algorithm === "ssha") {
    hash = hashSshaHtpasswd(pw);
  } else if (algorithm === "plain") {
    hash = pw;
  } else {
    throw new Error("UNKNOWN_ALGORITHM");
  }

  return {
    username: user,
    algorithm,
    hash,
    line: `${user}:${hash}`,
  };
}

export function verifyHtpasswdLine(lineInput, password) {
  const raw = String(lineInput ?? "").trim();
  const pw = String(password ?? "");
  if (!raw) throw new Error("EMPTY_LINE");
  const colonIdx = raw.indexOf(":");
  const username = colonIdx !== -1 ? raw.slice(0, colonIdx).trim() : "";
  const hash = colonIdx !== -1 ? raw.slice(colonIdx + 1).trim() : raw;

  if (hash.startsWith("$apr1$")) {
    const parts = hash.split("$");
    if (parts.length !== 4) return { valid: false, algorithm: "apr1", username };
    const expected = hashApr1Md5(pw, parts[2]);
    return { valid: expected === hash, algorithm: "apr1", username };
  }

  if (/^\$2[aby]\$\d{2}\$/.test(hash)) {
    const res = verifyBcrypt(pw, hash);
    return { valid: Boolean(res.matches), algorithm: "bcrypt", username };
  }

  if (hash.startsWith("{SHA}")) {
    return { valid: hashSha1Htpasswd(pw) === hash, algorithm: "sha1", username };
  }

  if (hash.startsWith("{SSHA}")) {
    try {
      const rawBytes = base64StdToBytes(hash.slice(6));
      if (rawBytes.length <= 20) return { valid: false, algorithm: "ssha", username };
      const salt = rawBytes.subarray(20);
      return { valid: hashSshaHtpasswd(pw, salt) === hash, algorithm: "ssha", username };
    } catch {
      return { valid: false, algorithm: "ssha", username };
    }
  }

  return { valid: hash === pw, algorithm: "plain", username };
}

export function buildServerSnippets(realm = "Restricted Area", filePath = "/etc/nginx/.htpasswd") {
  const safeRealm = String(realm || "Restricted Area").replace(/"/g, '\\"');
  const safePath = String(filePath || "/etc/nginx/.htpasswd").trim();
  return {
    nginx: `location /admin {\n    auth_basic "${safeRealm}";\n    auth_basic_user_file ${safePath};\n}`,
    apache: `AuthType Basic\nAuthName "${safeRealm}"\nAuthUserFile ${safePath}\nRequire valid-user`,
    caddy: `basic_auth /admin/* {\n    # Paste username + bcrypt hash ($2a$/$2b$/$2y$)\n    admin $2y$10$...\n}`,
  };
}
