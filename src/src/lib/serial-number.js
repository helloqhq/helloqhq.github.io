// Pure-frontend Sequential Serial Number & Random Promo / License Code generator.

export const CHARSETS = {
  safeUpper: {
    zh: "安全大写字母+数字 (去除 0/O/1/I/L)",
    en: "Safe Uppercase + Digits (No 0/O/1/I/L)",
    chars: "23456789ABCDEFGHJKMNPQRSTUVWXYZ",
  },
  upperNum: {
    zh: "大写字母 + 数字 (A-Z, 0-9)",
    en: "Uppercase + Digits (A-Z, 0-9)",
    chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  },
  alphanumeric: {
    zh: "大小写字母 + 数字",
    en: "Alphanumeric (A-Z, a-z, 0-9)",
    chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  },
  digits: {
    zh: "纯数字 (0-9)",
    en: "Digits only (0-9)",
    chars: "0123456789",
  },
  hexUpper: {
    zh: "十六进制大写 (0-9, A-F)",
    en: "Uppercase Hex (0-9, A-F)",
    chars: "0123456789ABCDEF",
  },
};

export function computeLuhnDigit(digitsStr) {
  const digits = String(digitsStr ?? "").replace(/\D/g, "");
  let sum = 0;
  let shouldDouble = true;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = digits.charCodeAt(i) - 48;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return String((10 - (sum % 10)) % 10);
}

export function formatDateTokens(template, date = new Date()) {
  const yyyy = String(date.getFullYear());
  const yy = yyyy.slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const mi = String(date.getMinutes()).padStart(2, "0");

  return String(template ?? "")
    .replaceAll("{YYYY}", yyyy)
    .replaceAll("{YY}", yy)
    .replaceAll("{MM}", mm)
    .replaceAll("{DD}", dd)
    .replaceAll("{HH}", hh)
    .replaceAll("{mm}", mi);
}

export function generateSequentialSerials({
  prefix = "ORD-{YYYY}{MM}{DD}-",
  suffix = "",
  start = 1,
  step = 1,
  count = 20,
  padWidth = 6,
  appendLuhn = false,
  date = new Date(),
} = {}) {
  const safeCount = Math.min(10000, Math.max(1, Math.floor(Number(count) || 1)));
  const safeStart = Math.floor(Number(start) || 0);
  const safeStep = Math.floor(Number(step) || 1) || 1;
  const safePad = Math.min(20, Math.max(0, Math.floor(Number(padWidth) || 0)));

  const resolvedPrefix = formatDateTokens(prefix, date);
  const resolvedSuffix = formatDateTokens(suffix, date);

  const items = [];
  for (let i = 0; i < safeCount; i += 1) {
    const num = safeStart + i * safeStep;
    const isNeg = num < 0;
    const absStr = String(Math.abs(num)).padStart(safePad, "0");
    const numStr = isNeg ? `-${absStr}` : absStr;
    let body = `${resolvedPrefix}${numStr}${resolvedSuffix}`;
    if (appendLuhn) {
      body += computeLuhnDigit(body);
    }
    items.push(body);
  }
  return items;
}

function nextRandomInt(max) {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let r;
    do {
      globalThis.crypto.getRandomValues(arr);
      r = arr[0];
    } while (r >= limit);
    return r % max;
  }
  return Math.floor(Math.random() * max);
}

export function generateRandomCodes({
  pattern = "XXXX-XXXX-XXXX-XXXX",
  prefix = "",
  suffix = "",
  charsetId = "safeUpper",
  customChars = "",
  count = 20,
  unique = true,
  date = new Date(),
} = {}) {
  const safeCount = Math.min(10000, Math.max(1, Math.floor(Number(count) || 1)));
  const mask = String(pattern || "XXXX-XXXX-XXXX");
  const pool =
    charsetId === "custom"
      ? [...new Set(String(customChars || "ABCDEF0123456789").split(""))].join("")
      : (CHARSETS[charsetId]?.chars || CHARSETS.safeUpper.chars);

  if (!pool) throw new Error("EMPTY_CHARSET");

  const resolvedPrefix = formatDateTokens(prefix, date);
  const resolvedSuffix = formatDateTokens(suffix, date);

  const digitsPool = "0123456789";
  const upperPool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lowerPool = "abcdefghijklmnopqrstuvwxyz";

  function buildOne() {
    let mid = "";
    for (let i = 0; i < mask.length; i += 1) {
      const ch = mask[i];
      if (ch === "X" || ch === "*") {
        mid += pool[nextRandomInt(pool.length)];
      } else if (ch === "#") {
        mid += digitsPool[nextRandomInt(digitsPool.length)];
      } else if (ch === "@") {
        mid += upperPool[nextRandomInt(upperPool.length)];
      } else if (ch === "a") {
        mid += lowerPool[nextRandomInt(lowerPool.length)];
      } else {
        mid += ch;
      }
    }
    return `${resolvedPrefix}${mid}${resolvedSuffix}`;
  }

  if (!unique) {
    return Array.from({ length: safeCount }, buildOne);
  }

  const seen = new Set();
  const maxAttempts = safeCount * 20;
  let attempts = 0;
  while (seen.size < safeCount && attempts < maxAttempts) {
    seen.add(buildOne());
    attempts += 1;
  }
  return [...seen];
}

export function exportSerialList(items, format = "txt") {
  if (format === "csv") {
    return ["index,code", ...items.map((code, idx) => `${idx + 1},"${code.replaceAll('"', '""')}"`)].join("\n");
  }
  if (format === "json") {
    return JSON.stringify(items, null, 2);
  }
  return items.join("\n");
}
