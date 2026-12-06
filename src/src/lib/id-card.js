import { CITY_CODES, COUNTY_CODES, MUNICIPALITY_CODES, PROVINCE_CODES } from "./id-card-regions.js";
import { getZodiac, solarToLunar } from "./lunar-calendar.js";

// GB 11643 的校验规则：ISO 7064 MOD 11-2。
export const ID_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
export const ID_CHECK_CHARS = "10X98765432";
// 居民身份证制度自 1984 年起施行，此前的出生日期按无效处理。
export const MIN_BIRTH_YEAR = 1900;

export const STAR_SIGNS = [
  { zh: "摩羯座", en: "Capricorn", from: [12, 22] },
  { zh: "水瓶座", en: "Aquarius", from: [1, 20] },
  { zh: "双鱼座", en: "Pisces", from: [2, 19] },
  { zh: "白羊座", en: "Aries", from: [3, 21] },
  { zh: "金牛座", en: "Taurus", from: [4, 20] },
  { zh: "双子座", en: "Gemini", from: [5, 21] },
  { zh: "巨蟹座", en: "Cancer", from: [6, 22] },
  { zh: "狮子座", en: "Leo", from: [7, 23] },
  { zh: "处女座", en: "Virgo", from: [8, 23] },
  { zh: "天秤座", en: "Libra", from: [9, 23] },
  { zh: "天蝎座", en: "Scorpio", from: [10, 24] },
  { zh: "射手座", en: "Sagittarius", from: [11, 23] },
];

const ID_ERROR_TEXT = {
  invalidLength: ["号码长度不是 18 位或 15 位。", "The number is neither 18 nor 15 digits long."],
  invalidChars: ["号码包含数字和 X 以外的字符。", "The number contains characters other than digits and X."],
  invalidDate: ["出生日期不是有效的公历日期。", "The birth date is not a valid Gregorian date."],
  implausibleDate: ["出生年份早于 1900 年，不符合身份证编码规则。", "The birth year is earlier than 1900, which the ID numbering rules do not allow."],
  futureDate: ["出生日期晚于今天。", "The birth date is later than today."],
  unknownProvince: ["省级地址码不存在。", "The province address code does not exist."],
  checksumMismatch: ["校验码不匹配，号码可能有录入错误。", "The check digit does not match; the number may contain a typo."],
};

const ID_WARNING_TEXT = {
  legacy15: ["15 位旧号已按规则升级为 18 位。", "The legacy 15-digit number was upgraded to 18 digits."],
  unresolvedRegion: ["市县代码不在当前区划表中，可能是历史区划代码。", "The city or county code is not in the current division table; it may be a historical code."],
};

export function getIdErrorText(code, language = "zh") {
  const entry = ID_ERROR_TEXT[code];
  return entry ? entry[language === "en" ? 1 : 0] : code;
}

export function getIdWarningText(code, language = "zh") {
  const entry = ID_WARNING_TEXT[code];
  return entry ? entry[language === "en" ? 1 : 0] : code;
}

/** 计算前 17 位对应的校验位。 */
export function computeCheckDigit(firstSeventeen) {
  if (!/^\d{17}$/.test(firstSeventeen)) {
    return "";
  }
  let sum = 0;
  for (let index = 0; index < 17; index += 1) {
    sum += Number(firstSeventeen[index]) * ID_WEIGHTS[index];
  }
  return ID_CHECK_CHARS[sum % 11];
}

export function normalizeIdNumber(input) {
  const compact = String(input ?? "").replace(/\s+/g, "").toUpperCase();
  if (/^\d{17}[\dX]$/.test(compact)) {
    return { compact, type: "18" };
  }
  if (/^\d{15}$/.test(compact)) {
    return { compact, type: "15" };
  }
  return { compact, type: null };
}

/** 15 位旧号在出生日期前补“19”并重新计算校验位。 */
export function convert15To18(id15) {
  if (!/^\d{15}$/.test(id15)) {
    return "";
  }
  const base = `${id15.slice(0, 6)}19${id15.slice(6)}`;
  return `${base}${computeCheckDigit(base)}`;
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function defaultToday() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

function parseBirthDate(value, today) {
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(4, 6));
  const day = Number(value.slice(6, 8));
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return { error: "invalidDate" };
  }
  if (year < MIN_BIRTH_YEAR) {
    return { error: "implausibleDate" };
  }
  if (year > today.year || (year === today.year && (month > today.month || (month === today.month && day > today.day)))) {
    return { error: "futureDate" };
  }
  return { year, month, day };
}

export function formatSolarDateParts(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function calculateAge(birth, today) {
  let age = today.year - birth.year;
  if (today.month < birth.month || (today.month === birth.month && today.day < birth.day)) {
    age -= 1;
  }
  return age;
}

export function getStarSign(month, day, language = "zh") {
  // 日期写成 MMDD 数值后与各星座起始日比较；摩羯座跨年，从 12 月 22 日到次年 1 月 19 日。
  const value = month * 100 + day;
  let sign = STAR_SIGNS[0];
  if (value >= 120 && value < 1222) {
    for (const candidate of STAR_SIGNS.slice(1)) {
      const [fromMonth, fromDay] = candidate.from;
      if (value >= fromMonth * 100 + fromDay) {
        sign = candidate;
      }
    }
  }
  return language === "en" ? sign.en : sign.zh;
}

function resolveRegion(addressCode) {
  const provinceCode = addressCode.slice(0, 2);
  const cityCode = addressCode.slice(0, 4);
  const province = PROVINCE_CODES[provinceCode] || "";
  const isMunicipality = MUNICIPALITY_CODES.includes(provinceCode);
  const city = isMunicipality ? "" : CITY_CODES[cityCode] || "";
  const county = COUNTY_CODES[addressCode] || "";
  return {
    code: addressCode,
    provinceCode,
    province,
    cityCode,
    city,
    county,
    resolved: Boolean(county),
  };
}

/** 校验并解析单个身份证号码，所有计算都在本地完成。 */
export function analyzeIdCard(input, { today = defaultToday(), language = "zh" } = {}) {
  const { compact, type } = normalizeIdNumber(input);
  const result = {
    input: String(input ?? ""),
    normalized: compact,
    type,
    converted: "",
    valid: false,
    errors: [],
    warnings: [],
    region: null,
    birthday: "",
    birthDate: null,
    age: null,
    gender: "",
    zodiac: "",
    starSign: "",
    formatted: "",
    masked: "",
  };
  if (!type) {
    result.errors.push(/^[\dX]+$/.test(compact) ? "invalidLength" : "invalidChars");
    return result;
  }
  if (type === "15") {
    result.converted = convert15To18(compact);
    result.warnings.push("legacy15");
  }
  const id = type === "15" ? result.converted : compact;
  result.formatted = `${id.slice(0, 6)} ${id.slice(6, 14)} ${id.slice(14)}`;
  result.masked = `${id.slice(0, 6)}********${id.slice(14)}`;

  result.region = resolveRegion(id.slice(0, 6));
  if (!result.region.province) {
    result.errors.push("unknownProvince");
  } else if (!result.region.resolved) {
    result.warnings.push("unresolvedRegion");
  }

  const birth = parseBirthDate(id.slice(6, 14), today);
  if (birth.error) {
    result.errors.push(birth.error);
  } else {
    result.birthDate = birth;
    result.birthday = formatSolarDateParts(birth.year, birth.month, birth.day);
    result.age = calculateAge(birth, today);
    result.starSign = getStarSign(birth.month, birth.day, language);
    try {
      result.zodiac = getZodiac(solarToLunar(birth.year, birth.month, birth.day).lunarYear, language);
    } catch {
      result.zodiac = "";
    }
  }

  if (Number(id.slice(14, 17)) % 2 === 1) {
    result.gender = "male";
  } else {
    result.gender = "female";
  }

  if (computeCheckDigit(id.slice(0, 17)) !== id.slice(17)) {
    result.errors.push("checksumMismatch");
  }
  result.valid = result.errors.length === 0;
  return result;
}

// 连续的数字与 X 组成一个候选串，这样超长的号码不会被截断成“有效”号码。
const ID_CANDIDATE_PATTERN = /[\dXx]{15,}/g;

/** 从混合文本中提取号码候选串，至少包含 15 个数字；长度是否合法由逐条校验判断。 */
export function extractIdNumbers(text) {
  const matches = String(text ?? "").match(ID_CANDIDATE_PATTERN) || [];
  return matches.filter((candidate) => (candidate.match(/\d/g) || []).length >= 15);
}

/** 批量校验，返回逐条结果与汇总。 */
export function analyzeIdCards(text, options = {}) {
  const inputs = extractIdNumbers(text);
  const results = inputs.map((candidate) => analyzeIdCard(candidate, options));
  return {
    results,
    summary: {
      total: results.length,
      valid: results.filter((item) => item.valid).length,
      invalid: results.filter((item) => !item.valid).length,
      legacy: results.filter((item) => item.type === "15").length,
    },
  };
}
