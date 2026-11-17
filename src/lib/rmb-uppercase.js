const DIGITS = "零壹贰叁肆伍陆柒捌玖";
const SECTION_UNITS = ["", "拾", "佰", "仟"];
const GROUP_UNITS = ["", "万", "亿", "万亿"];
const MAX_INTEGER_DIGITS = 16;

export function normalizeAmountInput(raw) {
  return String(raw ?? "")
    .replace(/[￥¥]/g, "")
    .replace(/[,，\s\u3000]/g, "")
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, ".");
}

function convertSection(section) {
  let result = "";
  let zeroPending = false;
  for (let i = 0; i < section.length; i++) {
    const digit = Number(section[i]);
    const unit = SECTION_UNITS[section.length - 1 - i];
    if (digit === 0) {
      if (result) zeroPending = true;
    } else {
      if (zeroPending) result += DIGITS[0];
      result += DIGITS[digit] + unit;
      zeroPending = false;
    }
  }
  return result;
}

function convertInteger(integer) {
  const trimmed = integer.replace(/^0+/, "") || "0";
  if (trimmed === "0") return DIGITS[0];
  const groups = [];
  for (let end = trimmed.length; end > 0; end -= 4) {
    groups.unshift(trimmed.slice(Math.max(0, end - 4), end));
  }
  let result = "";
  let zeroPending = false;
  groups.forEach((group, index) => {
    const value = Number(group);
    const unit = GROUP_UNITS[groups.length - 1 - index];
    if (value === 0) {
      if (result) zeroPending = true;
      return;
    }
    if (result && (zeroPending || value < 1000)) result += DIGITS[0];
    result += convertSection(group) + unit;
    zeroPending = false;
  });
  return result;
}

export function convertRmbUppercase(raw, { prefix = true } = {}) {
  const normalized = normalizeAmountInput(raw);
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
  const jiao = Number(fraction[0]);
  const fen = Number(fraction[1]);
  const integerText = convertInteger(integer);
  let output;
  if (Number(integer) === 0) {
    if (jiao === 0 && fen === 0) output = `${DIGITS[0]}元整`;
    else if (fen === 0) output = `${DIGITS[jiao]}角`;
    else if (jiao === 0) output = `${DIGITS[fen]}分`;
    else output = `${DIGITS[jiao]}角${DIGITS[fen]}分`;
  } else if (jiao === 0 && fen === 0) {
    output = `${integerText}元整`;
  } else if (fen === 0) {
    output = `${integerText}元${DIGITS[jiao]}角`;
  } else if (jiao === 0) {
    output = `${integerText}元零${DIGITS[fen]}分`;
  } else {
    output = `${integerText}元${DIGITS[jiao]}角${DIGITS[fen]}分`;
  }
  return {
    ok: true,
    normalized,
    output: prefix ? `人民币${output}` : output,
    integer,
    fraction,
    formatted: formatAmount(integer, fraction),
  };
}

function formatAmount(integer, fraction) {
  const trimmed = integer.replace(/^0+/, "") || "0";
  const grouped = trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === "00" ? grouped : `${grouped}.${fraction}`;
}

const MESSAGES = {
  EMPTY: {
    zh: "请输入金额，例如 1234.56。",
    en: "Enter an amount, for example 1234.56.",
  },
  INVALID: {
    zh: "金额只能包含数字和一个小数点，可带 ¥、千分位逗号。",
    en: "Amounts may contain digits and one decimal point, optionally with ¥ and thousands separators.",
  },
  NEGATIVE: {
    zh: "人民币大写金额不支持负数。",
    en: "Negative amounts are not supported for RMB capital notation.",
  },
  DECIMALS: {
    zh: "金额最多保留两位小数（角、分）。",
    en: "Amounts support at most two decimal places (jiao and fen).",
  },
  TOO_LARGE: {
    zh: "整数部分最多 16 位（万亿以内）。",
    en: "The integer part supports up to 16 digits.",
  },
};

export function rmbMessage(code, language) {
  const entry = MESSAGES[code] || MESSAGES.INVALID;
  return language === "en" ? entry.en : entry.zh;
}