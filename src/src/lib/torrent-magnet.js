// Pure-frontend BitTorrent (.torrent) Bencode parser & Magnet link generator.
// Includes zero-dependency synchronous SHA-1 (RFC 3174) & SHA-256 (FIPS 180-4)
// so it works reliably in both browsers (even non-HTTPS) and Node.js tests.

const utf8Decoder = new TextDecoder("utf-8", { fatal: false });
const utf8Encoder = new TextEncoder();

// ---------------------------------------------------------------------------
// Pure-JS SHA-1 (RFC 3174)
// ---------------------------------------------------------------------------
export function sha1Bytes(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  const bitLen = BigInt(data.length) * 8n;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const totalLen = data.length + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setBigUint64(totalLen - 8, bitLen, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  const w = new Int32Array(80);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getInt32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i += 1) {
      const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = (n << 1) | (n >>> 31);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    for (let i = 0; i < 80; i += 1) {
      let f;
      let k;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) | 0;
      e = d;
      d = c;
      c = (b << 30) | (b >>> 2);
      b = a;
      a = temp;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
  }

  const out = new Uint8Array(20);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0 >>> 0, false);
  outView.setUint32(4, h1 >>> 0, false);
  outView.setUint32(8, h2 >>> 0, false);
  outView.setUint32(12, h3 >>> 0, false);
  outView.setUint32(16, h4 >>> 0, false);
  return out;
}

// ---------------------------------------------------------------------------
// Pure-JS SHA-256 (FIPS 180-4) for BitTorrent v2 infohash
// ---------------------------------------------------------------------------
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256Bytes(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  const bitLen = BigInt(data.length) * 8n;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const totalLen = data.length + 1 + padLen + 8;
  const buf = new Uint8Array(totalLen);
  buf.set(data);
  buf[data.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setBigUint64(totalLen - 8, bitLen, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  for (let offset = 0; offset < totalLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false));
  return out;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function bytesToBase32(bytes) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += alphabet[(value << (5 - bits)) & 31];
  }
  return out;
}

// ---------------------------------------------------------------------------
// Bencode Decoder (tracks exact raw slice of top-level "info" dictionary)
// ---------------------------------------------------------------------------
export function decodeBencode(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let pos = 0;
  let infoRange = null;

  function parseValue(depth = 0) {
    if (pos >= data.length) throw new Error("UNEXPECTED_EOF");
    if (depth > 64) throw new Error("MAX_DEPTH_EXCEEDED");
    const ch = data[pos];

    // Integer: i<num>e
    if (ch === 0x69) {
      pos += 1;
      const start = pos;
      while (pos < data.length && data[pos] !== 0x65) pos += 1;
      if (pos >= data.length) throw new Error("INVALID_BENCODE_INT");
      const numStr = utf8Decoder.decode(data.subarray(start, pos));
      if (!/^-?\d+$/.test(numStr)) throw new Error("INVALID_BENCODE_INT");
      pos += 1;
      const num = Number(numStr);
      return Number.isSafeInteger(num) ? num : BigInt(numStr);
    }

    // List: l...e
    if (ch === 0x6c) {
      pos += 1;
      const list = [];
      while (pos < data.length && data[pos] !== 0x65) {
        list.push(parseValue(depth + 1));
      }
      if (pos >= data.length) throw new Error("UNTERMINATED_LIST");
      pos += 1;
      return list;
    }

    // Dictionary: d...e
    if (ch === 0x64) {
      pos += 1;
      const dict = Object.create(null);
      while (pos < data.length && data[pos] !== 0x65) {
        const keyBytes = parseByteString();
        const key = utf8Decoder.decode(keyBytes);
        const valStart = pos;
        const val = parseValue(depth + 1);
        const valEnd = pos;
        if (depth === 0 && key === "info") {
          infoRange = [valStart, valEnd];
        }
        dict[key] = val;
      }
      if (pos >= data.length) throw new Error("UNTERMINATED_DICT");
      pos += 1;
      return dict;
    }

    // Byte string: <len>:<bytes>
    if (ch >= 0x30 && ch <= 0x39) {
      return parseByteString();
    }

    throw new Error("INVALID_BENCODE_TOKEN");
  }

  function parseByteString() {
    const start = pos;
    while (pos < data.length && data[pos] !== 0x3a) {
      if (data[pos] < 0x30 || data[pos] > 0x39) throw new Error("INVALID_STRING_LENGTH");
      pos += 1;
    }
    if (pos >= data.length || pos === start) throw new Error("INVALID_STRING_LENGTH");
    const len = parseInt(utf8Decoder.decode(data.subarray(start, pos)), 10);
    pos += 1; // skip ':'
    if (pos + len > data.length) throw new Error("STRING_OUT_OF_BOUNDS");
    const slice = data.subarray(pos, pos + len);
    pos += len;
    return slice;
  }

  const root = parseValue(0);
  return { root, infoRange };
}

export function encodeBencode(value) {
  const chunks = [];
  function walk(v) {
    if (typeof v === "number" || typeof v === "bigint") {
      chunks.push(utf8Encoder.encode(`i${v.toString()}e`));
    } else if (typeof v === "string") {
      const b = utf8Encoder.encode(v);
      chunks.push(utf8Encoder.encode(`${b.length}:`), b);
    } else if (v instanceof Uint8Array) {
      chunks.push(utf8Encoder.encode(`${v.length}:`), v);
    } else if (Array.isArray(v)) {
      chunks.push(utf8Encoder.encode("l"));
      for (const item of v) walk(item);
      chunks.push(utf8Encoder.encode("e"));
    } else if (v && typeof v === "object") {
      chunks.push(utf8Encoder.encode("d"));
      const keys = Object.keys(v).sort();
      for (const k of keys) {
        walk(k);
        walk(v[k]);
      }
      chunks.push(utf8Encoder.encode("e"));
    }
  }
  walk(value);
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

function decodeStr(val) {
  if (val instanceof Uint8Array) return utf8Decoder.decode(val);
  if (typeof val === "string") return val;
  return "";
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let idx = 0;
  let v = n;
  while (v >= 1024 && idx < units.length - 1) {
    v /= 1024;
    idx += 1;
  }
  return `${idx === 0 ? v : v.toFixed(2)} ${units[idx]}`;
}

export function buildMagnetUri({ infoHashHex, infoHashV2Hex = "", name = "", trackers = [] }) {
  const params = [];
  if (infoHashHex) {
    params.push(`xt=urn:btih:${infoHashHex.toLowerCase()}`);
  }
  if (infoHashV2Hex) {
    params.push(`xt=urn:btmh:1220${infoHashV2Hex.toLowerCase()}`);
  }
  if (name) {
    params.push(`dn=${encodeURIComponent(name)}`);
  }
  for (const tr of trackers) {
    if (tr) params.push(`tr=${encodeURIComponent(tr)}`);
  }
  return `magnet:?${params.join("&")}`;
}

export function parseTorrentBytes(bytes) {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (data.length === 0) throw new Error("EMPTY_TORRENT");
  const { root, infoRange } = decodeBencode(data);
  if (!root || typeof root !== "object" || !root.info || !infoRange) {
    throw new Error("MISSING_INFO_DICT");
  }

  const infoSlice = data.subarray(infoRange[0], infoRange[1]);
  const info = root.info;
  const metaVersion = Number(info["meta version"] || 1);
  const hasV1Pieces = info.pieces instanceof Uint8Array;
  const isV2 = metaVersion === 2;

  const sha1 = sha1Bytes(infoSlice);
  const infoHashHex = bytesToHex(sha1);
  const infoHashBase32 = bytesToBase32(sha1);
  const infoHashV2Hex = isV2 ? bytesToHex(sha256Bytes(infoSlice)) : "";

  const name = decodeStr(info["name.utf-8"] || info.name) || "unnamed";
  const pieceLength = Number(info["piece length"] || 0);
  const pieceCount = hasV1Pieces ? Math.floor(info.pieces.length / 20) : 0;
  const isPrivate = Number(info.private || 0) === 1;
  const comment = decodeStr(root["comment.utf-8"] || root.comment);
  const createdBy = decodeStr(root["created by"]);
  const creationTs = Number(root["creation date"] || 0);
  const creationDate = creationTs > 0 ? new Date(creationTs * 1000).toISOString() : "";

  // Collect deduplicated trackers
  const trackerSet = new Set();
  const mainAnnounce = decodeStr(root.announce);
  if (mainAnnounce) trackerSet.add(mainAnnounce);
  if (Array.isArray(root["announce-list"])) {
    for (const tier of root["announce-list"]) {
      if (Array.isArray(tier)) {
        for (const item of tier) {
          const url = decodeStr(item);
          if (url) trackerSet.add(url);
        }
      }
    }
  }
  const trackers = [...trackerSet];

  // Collect files
  const files = [];
  let totalSize = 0;
  if (Array.isArray(info.files)) {
    for (const f of info.files) {
      const pathParts = (f["path.utf-8"] || f.path || []).map(decodeStr);
      const length = Number(f.length || 0);
      totalSize += length;
      files.push({ path: pathParts.join("/"), size: length, sizeText: formatBytes(length) });
    }
  } else if (info["file tree"] && typeof info["file tree"] === "object") {
    const walkTree = (node, prefix) => {
      for (const key of Object.keys(node)) {
        const child = node[key];
        if (key === "" && child && typeof child === "object" && child.length !== undefined) {
          const length = Number(child.length || 0);
          totalSize += length;
          files.push({ path: prefix.join("/") || name, size: length, sizeText: formatBytes(length) });
        } else if (child && typeof child === "object") {
          walkTree(child, [...prefix, key]);
        }
      }
    };
    walkTree(info["file tree"], []);
  } else {
    const length = Number(info.length || 0);
    totalSize = length;
    files.push({ path: name, size: length, sizeText: formatBytes(length) });
  }

  const magnetShort = buildMagnetUri({
    infoHashHex: hasV1Pieces || !isV2 ? infoHashHex : "",
    infoHashV2Hex,
  });
  const magnetWithName = buildMagnetUri({
    infoHashHex: hasV1Pieces || !isV2 ? infoHashHex : "",
    infoHashV2Hex,
    name,
  });
  const magnetFull = buildMagnetUri({
    infoHashHex: hasV1Pieces || !isV2 ? infoHashHex : "",
    infoHashV2Hex,
    name,
    trackers,
  });

  return {
    name,
    version: isV2 ? (hasV1Pieces ? "Hybrid (v1 + v2)" : "BitTorrent v2") : "BitTorrent v1",
    infoHashHex,
    infoHashBase32,
    infoHashV2Hex,
    magnetShort,
    magnetWithName,
    magnetFull,
    totalSize,
    totalSizeText: formatBytes(totalSize),
    pieceLength,
    pieceLengthText: formatBytes(pieceLength),
    pieceCount,
    isPrivate,
    creationDate,
    createdBy,
    comment,
    trackers,
    files,
  };
}

export function createSampleTorrentBytes() {
  const demoPieces = new Uint8Array(40);
  for (let i = 0; i < 40; i += 1) demoPieces[i] = (i * 7 + 13) & 0xff;
  return encodeBencode({
    announce: "udp://tracker.opentrackr.org:1337/announce",
    "announce-list": [
      ["udp://tracker.opentrackr.org:1337/announce"],
      ["https://tracker.tamersunion.org:443/announce"],
    ],
    comment: "UTool Demo Torrent (pure-frontend test sample)",
    "created by": "UTool Torrent Parser",
    "creation date": 1735689600,
    info: {
      name: "OpenSource-Linux-ISO-Demo",
      "piece length": 262144,
      pieces: demoPieces,
      files: [
        { length: 734003200, path: ["ubuntu-demo-amd64.iso"] },
        { length: 2048, path: ["SHA256SUMS.txt"] },
        { length: 1024, path: ["docs", "README.md"] },
      ],
    },
  });
}
