import {
  LUNAR_FIRST_YEAR,
  LUNAR_LAST_YEAR,
  LUNAR_YEAR_PACKED,
  LUNAR_YEAR_STARTS,
} from "./lunar-calendar-data.js";

const MS_PER_DAY = 86400000;
// 1900-01-01 的“天数序号”，与 Date.UTC 同一基准（1970-01-01 为 0）。
const DAY_NUMBER_OF_1900 = Math.floor(Date.UTC(1900, 0, 1) / MS_PER_DAY);
// 1949-10-01 为甲子日，用作日柱基准。
const DAY_NUMBER_OF_JIAZI = Math.floor(Date.UTC(1949, 9, 1) / MS_PER_DAY);
const NO_LEAP = 15;

export const LUNAR_MONTH_NAMES = ["正月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "冬月", "腊月"];
export const LUNAR_MONTH_NAMES_EN = [
  "1st lunar month", "2nd lunar month", "3rd lunar month", "4th lunar month", "5th lunar month", "6th lunar month",
  "7th lunar month", "8th lunar month", "9th lunar month", "10th lunar month", "11th lunar month", "12th lunar month",
];
export const LUNAR_DAY_NAMES = [
  "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];
export const HEAVENLY_STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
export const EARTHLY_BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
export const CHINESE_ZODIAC = ["鼠", "牛", "虎", "兔", "龙", "蛇", "马", "羊", "猴", "鸡", "狗", "猪"];
export const CHINESE_ZODIAC_EN = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
export const WEEKDAY_NAMES = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
export const WEEKDAY_NAMES_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// 农历节日只在对应的非闰月庆祝。
export const LUNAR_FESTIVALS = [
  { month: 1, day: 1, zh: "春节", en: "Spring Festival" },
  { month: 1, day: 15, zh: "元宵节", en: "Lantern Festival" },
  { month: 2, day: 2, zh: "龙抬头", en: "Dragon Head-raising Day" },
  { month: 5, day: 5, zh: "端午节", en: "Dragon Boat Festival" },
  { month: 7, day: 7, zh: "七夕节", en: "Qixi Festival" },
  { month: 7, day: 15, zh: "中元节", en: "Zhongyuan Festival" },
  { month: 8, day: 15, zh: "中秋节", en: "Mid-Autumn Festival" },
  { month: 9, day: 9, zh: "重阳节", en: "Double Ninth Festival" },
  { month: 12, day: 8, zh: "腊八节", en: "Laba Festival" },
];

export const LUNAR_RANGE = (() => {
  const lastMeta = getLunarYearMeta(LUNAR_LAST_YEAR);
  const min = solarFromDayNumber(getLunarYearMeta(LUNAR_FIRST_YEAR).startDay);
  const max = solarFromDayNumber(lastMeta.startDay + lastMeta.totalDays - 1);
  return { firstLunarYear: LUNAR_FIRST_YEAR, lastLunarYear: LUNAR_LAST_YEAR, min, max };
})();

export class LunarCalendarError extends Error {
  constructor(code) {
    super(code);
    this.name = "LunarCalendarError";
    this.code = code;
  }
}

function fail(code) {
  throw new LunarCalendarError(code);
}

export function dayNumberFromSolar(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function solarFromDayNumber(dayNumber) {
  const date = new Date(dayNumber * MS_PER_DAY);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function isLeapGregorianYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInGregorianMonth(year, month) {
  return [31, isLeapGregorianYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

function assertSolarDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    fail("invalidSolarDate");
  }
  if (month < 1 || month > 12 || day < 1 || day > daysInGregorianMonth(year, month)) {
    fail("invalidSolarDate");
  }
}

/** 返回某个农历年的结构：正月初一的天数序号、各月天数以及闰月位置。 */
export function getLunarYearMeta(lunarYear) {
  if (!Number.isInteger(lunarYear) || lunarYear < LUNAR_FIRST_YEAR || lunarYear > LUNAR_LAST_YEAR) {
    fail("lunarYearOutOfRange");
  }
  const packed = LUNAR_YEAR_PACKED[lunarYear - LUNAR_FIRST_YEAR];
  const leapIndex = packed & 0xf;
  const monthCount = leapIndex === NO_LEAP ? 12 : 13;
  const monthLengths = [];
  for (let index = 0; index < monthCount; index += 1) {
    monthLengths.push((packed >> (4 + index)) & 1 ? 30 : 29);
  }
  const startDay = DAY_NUMBER_OF_1900 + LUNAR_YEAR_STARTS[lunarYear - LUNAR_FIRST_YEAR];
  return {
    lunarYear,
    startDay,
    monthLengths,
    leapIndex: leapIndex === NO_LEAP ? -1 : leapIndex,
    leapMonth: leapIndex === NO_LEAP ? 0 : monthNumberAt(leapIndex, leapIndex),
    totalDays: monthLengths.reduce((sum, length) => sum + length, 0),
  };
}

// 闰月排在同号普通月之后：闰月本身的月号等于它的序号，其后的普通月号也等于序号。
function monthNumberAt(sequenceIndex, leapIndex) {
  if (leapIndex >= 0 && sequenceIndex >= leapIndex) {
    return sequenceIndex;
  }
  return sequenceIndex + 1;
}

function sequenceIndexForMonth(meta, lunarMonth, isLeapMonth) {
  if (isLeapMonth) {
    return meta.leapIndex >= 0 && meta.leapMonth === lunarMonth ? meta.leapIndex : -1;
  }
  const leapBefore = meta.leapIndex >= 0 && meta.leapMonth < lunarMonth ? 1 : 0;
  const index = lunarMonth - 1 + leapBefore;
  return index >= 0 && index < meta.monthLengths.length ? index : -1;
}

/** 列出某个农历年的全部月份，包含闰月，供界面生成月份与日期选项。 */
export function listLunarMonths(lunarYear) {
  const meta = getLunarYearMeta(lunarYear);
  return meta.monthLengths.map((days, index) => {
    const isLeapMonth = index === meta.leapIndex;
    return {
      lunarMonth: isLeapMonth ? meta.leapMonth : monthNumberAt(index, meta.leapIndex),
      isLeapMonth,
      days,
      index,
    };
  });
}

function findLunarYearIndex(dayNumber) {
  let index = solarFromDayNumber(dayNumber).year - LUNAR_FIRST_YEAR;
  if (index > LUNAR_LAST_YEAR - LUNAR_FIRST_YEAR) {
    index = LUNAR_LAST_YEAR - LUNAR_FIRST_YEAR;
  }
  if (index > 0 && DAY_NUMBER_OF_1900 + LUNAR_YEAR_STARTS[index] > dayNumber) {
    index -= 1;
  }
  if (index < 0) {
    fail("solarDateOutOfRange");
  }
  const meta = getLunarYearMeta(index + LUNAR_FIRST_YEAR);
  if (dayNumber < meta.startDay || dayNumber >= meta.startDay + meta.totalDays) {
    fail("solarDateOutOfRange");
  }
  return meta;
}

/** 公历日期转农历。 */
export function solarToLunar(year, month, day) {
  assertSolarDate(year, month, day);
  const dayNumber = dayNumberFromSolar(year, month, day);
  const meta = findLunarYearIndex(dayNumber);
  let offset = dayNumber - meta.startDay;
  let sequenceIndex = 0;
  while (offset >= meta.monthLengths[sequenceIndex]) {
    offset -= meta.monthLengths[sequenceIndex];
    sequenceIndex += 1;
  }
  const isLeapMonth = sequenceIndex === meta.leapIndex;
  const lunarMonth = isLeapMonth ? meta.leapMonth : monthNumberAt(sequenceIndex, meta.leapIndex);
  return {
    lunarYear: meta.lunarYear,
    lunarMonth,
    isLeapMonth,
    lunarDay: offset + 1,
    monthDays: meta.monthLengths[sequenceIndex],
    yearLeapMonth: meta.leapMonth,
    // 除夕是当年腊月的最后一天。
    isYearEnd: !isLeapMonth && lunarMonth === 12 && offset + 1 === meta.monthLengths[sequenceIndex],
    ...describeSolarDate(year, month, day),
  };
}

/** 农历日期转公历。 */
export function lunarToSolar(lunarYear, lunarMonth, isLeapMonth = false, lunarDay) {
  const meta = getLunarYearMeta(lunarYear);
  if (!Number.isInteger(lunarMonth) || lunarMonth < 1 || lunarMonth > 12) {
    fail("invalidLunarDate");
  }
  const sequenceIndex = sequenceIndexForMonth(meta, lunarMonth, Boolean(isLeapMonth));
  if (sequenceIndex < 0) {
    fail("leapMonthNotAvailable");
  }
  const monthDays = meta.monthLengths[sequenceIndex];
  if (!Number.isInteger(lunarDay) || lunarDay < 1 || lunarDay > monthDays) {
    fail("invalidLunarDate");
  }
  let dayNumber = meta.startDay + lunarDay - 1;
  for (let index = 0; index < sequenceIndex; index += 1) {
    dayNumber += meta.monthLengths[index];
  }
  const solar = solarFromDayNumber(dayNumber);
  return {
    ...solar,
    lunarYear: meta.lunarYear,
    lunarMonth,
    isLeapMonth: Boolean(isLeapMonth),
    lunarDay,
    monthDays,
    yearLeapMonth: meta.leapMonth,
    isYearEnd: !isLeapMonth && lunarMonth === 12 && lunarDay === monthDays,
    ...describeSolarDate(solar.year, solar.month, solar.day),
  };
}

function describeSolarDate(year, month, day) {
  const dayNumber = dayNumberFromSolar(year, month, day);
  // 1970 年之前的天数序号为负，取余后需要归一化到 0–6。
  const weekdayIndex = (((dayNumber + 4) % 7) + 7) % 7;
  return {
    year,
    month,
    day,
    weekday: weekdayIndex,
    dayGanZhiIndex: (((dayNumber - DAY_NUMBER_OF_JIAZI) % 60) + 60) % 60,
  };
}

export function getLunarFestival(lunarDate, language = "zh") {
  if (lunarDate.isLeapMonth) {
    return "";
  }
  if (lunarDate.isYearEnd) {
    return language === "en" ? "Chinese New Year's Eve" : "除夕";
  }
  const festival = LUNAR_FESTIVALS.find((item) => item.month === lunarDate.lunarMonth && item.day === lunarDate.lunarDay);
  return festival ? festival[language === "en" ? "en" : "zh"] : "";
}

export function getYearGanZhi(lunarYear) {
  const index = (((lunarYear - 4) % 60) + 60) % 60;
  return { index, stem: HEAVENLY_STEMS[index % 10], branch: EARTHLY_BRANCHES[index % 12], name: `${HEAVENLY_STEMS[index % 10]}${EARTHLY_BRANCHES[index % 12]}` };
}

export function getDayGanZhi(dayGanZhiIndex) {
  return `${HEAVENLY_STEMS[dayGanZhiIndex % 10]}${EARTHLY_BRANCHES[dayGanZhiIndex % 12]}`;
}

export function getZodiac(lunarYear, language = "zh") {
  const { branch } = getYearGanZhi(lunarYear);
  const branchIndex = EARTHLY_BRANCHES.indexOf(branch);
  const names = language === "en" ? CHINESE_ZODIAC_EN : CHINESE_ZODIAC;
  return names[branchIndex];
}

/** 组合展示所需的全部字段，公历或农历结果都可传入。 */
export function describeLunarDate(lunarDate, language = "zh") {
  const english = language === "en";
  const ganZhi = getYearGanZhi(lunarDate.lunarYear);
  const monthName = english ? LUNAR_MONTH_NAMES_EN[lunarDate.lunarMonth - 1] : LUNAR_MONTH_NAMES[lunarDate.lunarMonth - 1];
  const leapPrefix = english ? "Leap " : "闰";
  return {
    ...lunarDate,
    monthName: lunarDate.isLeapMonth ? `${leapPrefix}${monthName}` : monthName,
    dayName: english ? `Day ${lunarDate.lunarDay}` : LUNAR_DAY_NAMES[lunarDate.lunarDay - 1],
    yearGanZhi: ganZhi.name,
    yearStem: ganZhi.stem,
    yearBranch: ganZhi.branch,
    dayGanZhi: getDayGanZhi(lunarDate.dayGanZhiIndex),
    zodiac: getZodiac(lunarDate.lunarYear, language),
    weekdayName: english ? WEEKDAY_NAMES_EN[lunarDate.weekday] : WEEKDAY_NAMES[lunarDate.weekday],
    festival: getLunarFestival(lunarDate, language),
    solarText: `${lunarDate.year}-${String(lunarDate.month).padStart(2, "0")}-${String(lunarDate.day).padStart(2, "0")}`,
    // 中文大字：甲辰龙年 二月初二
    title: english
      ? `${ganZhi.name} Year of the ${getZodiac(lunarDate.lunarYear, "en")}`
      : `${ganZhi.name}${getZodiac(lunarDate.lunarYear)}年`,
  };
}

export function formatSolarDate(year, month, day, language = "zh") {
  const pad = (value) => String(value).padStart(2, "0");
  return language === "en"
    ? `${WEEKDAY_NAMES_EN[describeSolarDate(year, month, day).weekday]}, ${year}-${pad(month)}-${pad(day)}`
    : `${year}年${month}月${day}日 ${WEEKDAY_NAMES[describeSolarDate(year, month, day).weekday]}`;
}

/** 校验公历日期是否落在支持范围内，返回错误码，合法时返回空字符串。 */
export function validateSolarDate(year, month, day) {
  try {
    assertSolarDate(year, month, day);
    findLunarYearIndex(dayNumberFromSolar(year, month, day));
    return "";
  } catch (error) {
    return error instanceof LunarCalendarError ? error.code : "invalidSolarDate";
  }
}
