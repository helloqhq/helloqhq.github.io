// Pure-frontend IPv4 & IPv6 <-> Integer / Hex / Binary converter.
// Zero DOM / third-party dependencies.

const IPV4_MAX = 0xffffffffn;
const IPV6_MAX = (1n << 128n) - 1n;

export function parseIpv4(input) {
  const raw = String(input ?? "").trim();
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  let value = 0n;
  const octets = [];
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith("0")) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    octets.push(n);
    value = (value << 8n) | BigInt(n);
  }
  return { version: 4, value, octets };
}

export function intToIpv4(val) {
  const big = typeof val === "bigint" ? val : BigInt(val);
  if (big < 0n || big > IPV4_MAX) {
    throw new Error("IPV4_OUT_OF_RANGE");
  }
  const o1 = Number((big >> 24n) & 255n);
  const o2 = Number((big >> 16n) & 255n);
  const o3 = Number((big >> 8n) & 255n);
  const o4 = Number(big & 255n);
  return `${o1}.${o2}.${o3}.${o4}`;
}

export function classifyIpv4(big) {
  const o1 = Number((big >> 24n) & 255n);
  const o2 = Number((big >> 16n) & 255n);
  const o3 = Number((big >> 8n) & 255n);
  const o4 = Number(big & 255n);

  let ipClass = "A";
  if (o1 >= 128 && o1 <= 191) ipClass = "B";
  else if (o1 >= 192 && o1 <= 223) ipClass = "C";
  else if (o1 >= 224 && o1 <= 239) ipClass = "D (Multicast)";
  else if (o1 >= 240) ipClass = "E (Reserved)";

  let scope = { zh: "公网地址 (Global Unicast)", en: "Public (Global Unicast)" };
  if (o1 === 0) {
    scope = { zh: "当前网络 / 保留 (0.0.0.0/8)", en: "Current Network (0.0.0.0/8)" };
  } else if (o1 === 10) {
    scope = { zh: "私有内网 (RFC 1918 · 10.0.0.0/8)", en: "Private Network (RFC 1918 · 10/8)" };
  } else if (o1 === 100 && o2 >= 64 && o2 <= 127) {
    scope = { zh: "运营商级 NAT (RFC 6598 · 100.64/10)", en: "Carrier-Grade NAT (RFC 6598)" };
  } else if (o1 === 127) {
    scope = { zh: "本地回环 (Loopback · 127.0.0.0/8)", en: "Loopback (127.0.0.0/8)" };
  } else if (o1 === 169 && o2 === 254) {
    scope = { zh: "链路本地 (APIPA · 169.254/16)", en: "Link-Local (169.254.0.0/16)" };
  } else if (o1 === 172 && o2 >= 16 && o2 <= 31) {
    scope = { zh: "私有内网 (RFC 1918 · 172.16/12)", en: "Private Network (RFC 1918 · 172.16/12)" };
  } else if (o1 === 192 && o2 === 168) {
    scope = { zh: "私有内网 (RFC 1918 · 192.168/16)", en: "Private Network (RFC 1918 · 192.168/16)" };
  } else if (o1 === 255 && o2 === 255 && o3 === 255 && o4 === 255) {
    scope = { zh: "受限广播地址 (Broadcast)", en: "Limited Broadcast" };
  } else if (o1 >= 224 && o1 <= 239) {
    scope = { zh: "组播地址 (Multicast · 224/4)", en: "Multicast (224.0.0.0/4)" };
  } else if (o1 >= 240) {
    scope = { zh: "保留地址 (Reserved · 240/4)", en: "Reserved (240.0.0.0/4)" };
  }

  return { ipClass, scope };
}

export function parseIpv6(input) {
  let raw = String(input ?? "").trim();
  if (!raw.includes(":")) return null;
  // Strip optional zone id (%eth0)
  const zoneIdx = raw.indexOf("%");
  if (zoneIdx !== -1) raw = raw.slice(0, zoneIdx);

  // Handle embedded IPv4 tail (e.g., ::ffff:192.168.1.1)
  if (raw.includes(".")) {
    const lastColon = raw.lastIndexOf(":");
    const v4Part = raw.slice(lastColon + 1);
    const v4 = parseIpv4(v4Part);
    if (!v4) return null;
    const hi = Number((v4.value >> 16n) & 0xffffn).toString(16);
    const lo = Number(v4.value & 0xffffn).toString(16);
    raw = `${raw.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const doubleColonParts = raw.split("::");
  if (doubleColonParts.length > 2) return null;

  let groups = [];
  if (doubleColonParts.length === 2) {
    const left = doubleColonParts[0] ? doubleColonParts[0].split(":") : [];
    const right = doubleColonParts[1] ? doubleColonParts[1].split(":") : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    groups = [...left, ...Array(missing).fill("0"), ...right];
  } else {
    groups = raw.split(":");
    if (groups.length !== 8) return null;
  }

  let value = 0n;
  const hextets = [];
  for (const g of groups) {
    if (!/^[0-9a-fA-F]{1,4}$/.test(g)) return null;
    const n = parseInt(g, 16);
    hextets.push(n);
    value = (value << 16n) | BigInt(n);
  }
  return { version: 6, value, hextets };
}

export function intToIpv6Expanded(val) {
  const big = typeof val === "bigint" ? val : BigInt(val);
  if (big < 0n || big > IPV6_MAX) {
    throw new Error("IPV6_OUT_OF_RANGE");
  }
  const parts = [];
  for (let i = 7; i >= 0; i -= 1) {
    const seg = Number((big >> BigInt(i * 16)) & 0xffffn);
    parts.push(seg.toString(16).padStart(4, "0"));
  }
  return parts.join(":");
}

export function intToIpv6Compressed(val) {
  const big = typeof val === "bigint" ? val : BigInt(val);
  if (big < 0n || big > IPV6_MAX) {
    throw new Error("IPV6_OUT_OF_RANGE");
  }
  const nums = [];
  for (let i = 7; i >= 0; i -= 1) {
    nums.push(Number((big >> BigInt(i * 16)) & 0xffffn));
  }

  // RFC 5952 longest run of zeros (length >= 2)
  let bestStart = -1;
  let bestLen = 0;
  let curStart = -1;
  let curLen = 0;
  for (let i = 0; i < 8; i += 1) {
    if (nums[i] === 0) {
      if (curStart === -1) curStart = i;
      curLen += 1;
      if (curLen > bestLen) {
        bestStart = curStart;
        bestLen = curLen;
      }
    } else {
      curStart = -1;
      curLen = 0;
    }
  }

  const hex = nums.map((n) => n.toString(16));
  if (bestLen < 2) return hex.join(":");
  const left = hex.slice(0, bestStart).join(":");
  const right = hex.slice(bestStart + bestLen).join(":");
  return `${left}::${right}`;
}

export function classifyIpv6(big) {
  if (big === 0n) return { zh: "未指定地址 (::)", en: "Unspecified (::)" };
  if (big === 1n) return { zh: "本地回环 (::1)", en: "Loopback (::1)" };
  const top16 = Number((big >> 112n) & 0xffffn);
  if ((top16 & 0xff00) === 0xff00) return { zh: "组播地址 (ff00::/8)", en: "Multicast (ff00::/8)" };
  if ((top16 & 0xffc0) === 0xfe80) return { zh: "链路本地 (fe80::/10)", en: "Link-Local (fe80::/10)" };
  if ((top16 & 0xfe00) === 0xfc00) return { zh: "唯一本地内网 (ULA · fc00::/7)", en: "Unique Local (fc00::/7)" };
  if (big >= 0xffff00000000n && big <= 0xffffffffffffn) {
    return { zh: "IPv4 映射地址 (::ffff:0:0/96)", en: "IPv4-Mapped IPv6 (::ffff:0:0/96)" };
  }
  if ((top16 & 0xe000) === 0x2000) return { zh: "全球单播公网 (2000::/3)", en: "Global Unicast (2000::/3)" };
  return { zh: "保留 / 特殊地址", en: "Reserved / Special" };
}

export function buildIpv4Details(big) {
  const ip = intToIpv4(big);
  const octets = ip.split(".").map(Number);
  const signed = big >= 0x80000000n ? big - 0x100000000n : big;
  const hexRaw = big.toString(16).toUpperCase().padStart(8, "0");
  const binRaw = big.toString(2).padStart(32, "0");
  const dottedBin = octets.map((o) => o.toString(2).padStart(8, "0")).join(".");
  const dottedHex = octets.map((o) => o.toString(16).toUpperCase().padStart(2, "0")).join(".");
  const dottedOctal = octets.map((o) => `0${o.toString(8).padStart(3, "0")}`).join(".");
  const mappedV6 = `::ffff:${hexRaw.slice(0, 4).toLowerCase()}:${hexRaw.slice(4).toLowerCase()}`;
  const reversePtr = `${[...octets].reverse().join(".")}.in-addr.arpa`;
  const { ipClass, scope } = classifyIpv4(big);

  return {
    version: 4,
    ip,
    unsignedInt: big.toString(10),
    signedInt: signed.toString(10),
    hex: `0x${hexRaw}`,
    dottedHex,
    binary: binRaw,
    dottedBinary: dottedBin,
    dottedOctal,
    mappedIpv6: mappedV6,
    reversePtr,
    ipClass,
    scope,
  };
}

export function buildIpv6Details(big) {
  const expanded = intToIpv6Expanded(big);
  const compressed = intToIpv6Compressed(big);
  const hexRaw = big.toString(16).toUpperCase().padStart(32, "0");
  const nibbles = hexRaw.toLowerCase().split("").reverse().join(".");
  const reversePtr = `${nibbles}.ip6.arpa`;
  const scope = classifyIpv6(big);

  return {
    version: 6,
    ip: compressed,
    expanded,
    compressed,
    unsignedInt: big.toString(10),
    hex: `0x${hexRaw}`,
    binary: big.toString(2).padStart(128, "0"),
    reversePtr,
    scope,
  };
}

export function parseNumericIp(input, forcedVersion = "auto") {
  const raw = String(input ?? "").trim().replace(/_/g, "");
  if (!raw) return null;

  let big = null;
  let isHexOrBin = false;

  if (/^0x[0-9a-fA-F]+$/.test(raw)) {
    big = BigInt(raw);
    isHexOrBin = true;
  } else if (/^0b[01]+$/.test(raw)) {
    big = BigInt(raw);
    isHexOrBin = true;
  } else if (/^-?\d+$/.test(raw)) {
    big = BigInt(raw);
    if (big < 0n) {
      // Signed 32-bit IPv4 support (e.g., MySQL / Java signed int)
      if (big >= -0x80000000n) {
        big = big + 0x100000000n;
        return buildIpv4Details(big);
      }
      return null;
    }
  } else if (/^[01]{32}$/.test(raw)) {
    big = BigInt(`0b${raw}`);
    isHexOrBin = true;
  } else if (/^[01]{8}(\.[01]{8}){3}$/.test(raw)) {
    big = BigInt(`0b${raw.replaceAll(".", "")}`);
    return buildIpv4Details(big);
  } else {
    return null;
  }

  if (forcedVersion === "ipv4") {
    if (big > IPV4_MAX) return null;
    return buildIpv4Details(big);
  }
  if (forcedVersion === "ipv6") {
    if (big > IPV6_MAX) return null;
    return buildIpv6Details(big);
  }

  if (big <= IPV4_MAX && !(isHexOrBin && raw.length > 10 && raw.startsWith("0x"))) {
    return buildIpv4Details(big);
  }
  if (big <= IPV6_MAX) {
    return buildIpv6Details(big);
  }
  return null;
}

export function convertIpOrInt(input, mode = "auto") {
  const raw = String(input ?? "").trim();
  if (!raw) {
    return { empty: true };
  }

  if (mode === "ipv4" || mode === "auto") {
    const v4 = parseIpv4(raw);
    if (v4) return { empty: false, inputType: "ipv4", ...buildIpv4Details(v4.value) };
  }
  if (mode === "ipv6" || mode === "auto") {
    const v6 = parseIpv6(raw);
    if (v6) return { empty: false, inputType: "ipv6", ...buildIpv6Details(v6.value) };
  }

  const numeric = parseNumericIp(raw, mode);
  if (numeric) {
    return { empty: false, inputType: "number", ...numeric };
  }

  throw new Error("INVALID_IP_OR_INT");
}

export function batchConvertIpInt(text, mode = "auto") {
  const lines = String(text ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    try {
      const res = convertIpOrInt(line, mode);
      return {
        index: index + 1,
        input: line,
        ok: true,
        version: res.version,
        ip: res.ip,
        unsignedInt: res.unsignedInt,
        hex: res.hex,
        scope: res.scope,
      };
    } catch {
      return {
        index: index + 1,
        input: line,
        ok: false,
        error: "INVALID_IP_OR_INT",
      };
    }
  });
}

export const IP_INT_EXAMPLES = [
  { label: "192.168.1.1", value: "192.168.1.1" },
  { label: "3232235777", value: "3232235777" },
  { label: "8.8.8.8", value: "8.8.8.8" },
  { label: "0x7F000001", value: "0x7F000001" },
  { label: "2001:4860:4860::8888", value: "2001:4860:4860::8888" },
  { label: "-1062731519 (int32)", value: "-1062731519" },
];
