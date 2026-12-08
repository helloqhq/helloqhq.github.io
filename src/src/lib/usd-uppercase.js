const ONES = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const SCALES = ["", "Thousand", "Million", "Billion", "Trillion"];
const MAX_INTEGER_DIGITS = 12;
const DEFAULT_CURRENCY = "Dollars";
const CURRENCY_WORDS = new Set([DEFAULT_CURRENCY, "US Dollars", ""]);

export function normalizeUsdInput(raw) {
  return String(raw ?? "")
    .trim()
    .replace(/^(?:US\$|USD|[\$＄])\s*/i, "")
    .replace(/[,，\s\u3000]/g, "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, ".")
    .replace(/[－−]/g, "-");
}

function spellBelowHundred(value) {
  if (value < 20) return ONES[value];
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return ones ? `${TENS[tens]}-${ONES[ones]}` : TENS[tens];
}

function spellHundreds(value) {
  const parts = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  if (hundreds) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest) parts.push(spellBelowHundred(rest));
  return parts.join(" ");
}

function spellInteger(integer) {
  const trimmed = integer.replace(/^0+/, "") || "0";
  if (trimmed === "0") return ONES[0];
  const groups = [];
  for (let end = trimmed.length; end > 0; end -= 3) {
    groups.unshift(trimmed.slice(Math.max(0, end - 3), end));
  }
  const parts = [];
  groups.forEach((group, index) => {
    const value = Number(group);
    if (!value) return;
    const scale = SCALES[groups.length - 1 - index];
    parts.push(scale ? `${spellHundreds(value)} ${scale}` : spellHundreds(value));
  });
  return parts.join(" ");
}

function formatAmount(integer, fraction) {
  const trimmed = integer.replace(/^0+/, "") || "0";
  const grouped = trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${grouped}.${fraction}`;
}

export function convertUsdUppercase(raw, options) {
  const { only = false, currency = DEFAULT_CURRENCY } = options ?? {};
  const normalized = normalizeUsdInput(raw);
  if (!normalized) return { ok: false, error: "EMPTY", normalized };
  if (/^-/.test(normalized)) return { ok: false, error: "NEGATIVE", normalized };
  if (!/^\d*(\.\d*)?$/.test(normalized) || !/\d/.test(normalized)) {
    return { ok: false, error: "INVALID", normalized };
  }
  const [integerRaw = "", fractionRaw = ""] = normalized.split(".");
  const integer = integerRaw || "0";
  if (integer.replace(/^0+/, "").length > MAX_INTEGER_DIGITS) {
    return { ok: false, error: "TOO_LARGE", normalized };
  }
  if (fractionRaw.length > 2) return { ok: false, error: "DECIMALS", normalized };
  const fraction = (fractionRaw + "00").slice(0, 2);
  const integerWords = spellInteger(integer);
  const currencyWord = CURRENCY_WORDS.has(currency) ? currency : DEFAULT_CURRENCY;
  let output = `${integerWords} and ${fraction}/100`;
  if (currencyWord) output += ` ${currencyWord}`;
  if (only) output += " Only";
  return {
    ok: true,
    normalized,
    output,
    integer: integer.replace(/^0+/, "") || "0",
    fraction,
    integerWords,
    currency: currencyWord,
    formatted: formatAmount(integer, fraction),
  };
}

const MESSAGES = {
  EMPTY: {
    zh: "请输入金额，例如 1234.56。",
    en: "Enter an amount, for example 1234.56.",
  },
  INVALID: {
    zh: "金额只能包含数字和一个小数点，可带 $、USD 与千分位逗号。",
    en: "Amounts may contain digits and one decimal point, optionally with $, USD and thousands separators.",
  },
  NEGATIVE: {
    zh: "美元大写金额不支持负数。",
    en: "Negative amounts are not supported for USD check wording.",
  },
  DECIMALS: {
    zh: "金额最多保留两位小数（美分）。",
    en: "Amounts support at most two decimal places (cents).",
  },
  TOO_LARGE: {
    zh: "金额上限为 999,999,999,999.99。",
    en: "The maximum supported amount is 999,999,999,999.99.",
  },
};

export function usdMessage(code, language) {
  const entry = MESSAGES[code] || MESSAGES.INVALID;
  return language === "en" ? entry.en : entry.zh;
}
