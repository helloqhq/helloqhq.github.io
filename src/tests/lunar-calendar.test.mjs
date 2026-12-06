import test from "node:test";
import assert from "node:assert/strict";
import {
  LUNAR_RANGE,
  LunarCalendarError,
  dayNumberFromSolar,
  describeLunarDate,
  getLunarYearMeta,
  listLunarMonths,
  lunarToSolar,
  solarToLunar,
  validateSolarDate,
} from "../src/lib/lunar-calendar.js";

// 独立参照：Node 自带 ICU 的中国历（东八区）。
const icuFormatter = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "long",
  day: "numeric",
});
const ICU_MONTHS = { 正月: 1, 二月: 2, 三月: 3, 四月: 4, 五月: 5, 六月: 6, 七月: 7, 八月: 8, 九月: 9, 十月: 10, 十一月: 11, 冬月: 11, 腊月: 12 };

function icuLunar(dayNumber) {
  // 取东八区正午，避免日期边界受时区影响。
  const parts = Object.fromEntries(
    icuFormatter
      .formatToParts(new Date((dayNumber * 86400 + 4 * 3600) * 1000))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  const isLeapMonth = parts.month.startsWith("闰");
  const monthName = isLeapMonth ? parts.month.slice(1) : parts.month;
  return { lunarYear: Number(parts.relatedYear), lunarMonth: ICU_MONTHS[monthName], isLeapMonth, lunarDay: Number(parts.day) };
}

function hasIcuChineseCalendar() {
  try {
    return icuLunar(dayNumberFromSolar(2024, 2, 10)).lunarYear === 2024;
  } catch {
    return false;
  }
}

const icuAvailable = hasIcuChineseCalendar();
const icuTest = icuAvailable ? test : test.skip;

test("lunar calendar table covers lunar years 1900-2100 and matches the documented range", () => {
  assert.equal(LUNAR_RANGE.firstLunarYear, 1900);
  assert.equal(LUNAR_RANGE.lastLunarYear, 2100);
  assert.deepEqual(LUNAR_RANGE.min, { year: 1900, month: 1, day: 31 });
  // 农历 2100 年腊月结束于 2101-01-28，次日为 2101 年正月初一。
  assert.deepEqual(LUNAR_RANGE.max, { year: 2101, month: 1, day: 28 });
  const lastYear = getLunarYearMeta(2100);
  assert.equal(lastYear.monthLengths.length, 12);
  assert.equal(lastYear.totalDays, 354);
});

icuTest("every lunar month start and length from 1900 to 2100 matches ICU's Chinese calendar", () => {
  let monthsChecked = 0;
  for (let lunarYear = 1900; lunarYear <= 2100; lunarYear += 1) {
    const meta = getLunarYearMeta(lunarYear);
    let cursor = meta.startDay;
    meta.monthLengths.forEach((length, index) => {
      const first = icuLunar(cursor);
      assert.equal(first.lunarDay, 1, `${lunarYear} month #${index + 1} should start on day ${cursor}`);
      assert.equal(first.lunarYear, lunarYear, `${lunarYear} month #${index + 1} year`);
      const expectedLeap = index === meta.leapIndex;
      assert.equal(first.isLeapMonth, expectedLeap, `${lunarYear} month #${index + 1} leap flag`);
      const expectedMonth = expectedLeap ? meta.leapMonth : index + 1 - (meta.leapIndex >= 0 && index > meta.leapIndex ? 1 : 0);
      assert.equal(first.lunarMonth, expectedMonth, `${lunarYear} month #${index + 1} number`);
      // 月末最后一天的日号等于月长，次日必为下个月初一。
      assert.equal(icuLunar(cursor + length - 1).lunarDay, length, `${lunarYear} month #${index + 1} length`);
      assert.equal(icuLunar(cursor + length).lunarDay, 1, `${lunarYear} month #${index + 1} next month start`);
      monthsChecked += 1;
      cursor += length;
    });
    // 全年天数走完后应是下一个农历年正月初一。
    assert.deepEqual(icuLunar(cursor), { lunarYear: lunarYear + 1, lunarMonth: 1, isLeapMonth: false, lunarDay: 1 });
  }
  assert.equal(monthsChecked, 2486);
});

icuTest("selected years match ICU day by day", () => {
  for (const lunarYear of [1900, 1901, 1949, 1984, 2000, 2023, 2033, 2034, 2057, 2100]) {
    const meta = getLunarYearMeta(lunarYear);
    for (let offset = 0; offset < meta.totalDays; offset += 1) {
      const dayNumber = meta.startDay + offset;
      const date = new Date(dayNumber * 86400000);
      const actual = solarToLunar(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
      const expected = icuLunar(dayNumber);
      assert.deepEqual(
        { lunarYear: actual.lunarYear, lunarMonth: actual.lunarMonth, isLeapMonth: actual.isLeapMonth, lunarDay: actual.lunarDay },
        expected,
        `${date.toISOString().slice(0, 10)}`,
      );
    }
  }
});

test("solarToLunar returns well-known dates", () => {
  const cases = [
    [1900, 1, 31, 1900, 1, false, 1],
    [1900, 1, 30, null],
    [1949, 10, 1, 1949, 8, false, 10],
    [2000, 2, 5, 2000, 1, false, 1],
    [2008, 8, 8, 2008, 7, false, 8],
    [2020, 5, 23, 2020, 4, true, 1],
    [2023, 3, 22, 2023, 2, true, 1],
    [2024, 2, 9, 2023, 12, false, 30],
    [2024, 2, 10, 2024, 1, false, 1],
    [2025, 1, 28, 2024, 12, false, 29],
    [2025, 1, 29, 2025, 1, false, 1],
    [2033, 12, 22, 2033, 11, true, 1],
    [2034, 1, 19, 2033, 11, true, 29],
    [2034, 1, 20, 2033, 12, false, 1],
  ];
  for (const [year, month, day, lunarYear, lunarMonth, isLeapMonth, lunarDay] of cases) {
    if (lunarYear === null) {
      assert.throws(() => solarToLunar(year, month, day), LunarCalendarError);
      continue;
    }
    const result = solarToLunar(year, month, day);
    assert.deepEqual(
      [result.lunarYear, result.lunarMonth, result.isLeapMonth, result.lunarDay],
      [lunarYear, lunarMonth, isLeapMonth, lunarDay],
      `${year}-${month}-${day}`,
    );
  }
});

test("lunarToSolar and solarToLunar round trip for every lunar date", () => {
  let dates = 0;
  for (let lunarYear = 1900; lunarYear <= 2100; lunarYear += 1) {
    for (const month of listLunarMonths(lunarYear)) {
      for (let lunarDay = 1; lunarDay <= month.days; lunarDay += 1) {
        const solar = lunarToSolar(lunarYear, month.lunarMonth, month.isLeapMonth, lunarDay);
        const back = solarToLunar(solar.year, solar.month, solar.day);
        assert.deepEqual(
          [back.lunarYear, back.lunarMonth, back.isLeapMonth, back.lunarDay],
          [lunarYear, month.lunarMonth, month.isLeapMonth, lunarDay],
        );
        dates += 1;
      }
    }
  }
  assert.equal(dates, 73412);
});

test("lunarToSolar rejects unavailable leap months and invalid days with stable error codes", () => {
  assert.throws(() => lunarToSolar(2024, 2, true, 1), (error) => error.code === "leapMonthNotAvailable");
  assert.throws(() => lunarToSolar(2023, 2, true, 30), (error) => error.code === "invalidLunarDate");
  assert.deepEqual(
    (() => {
      const { year, month, day } = lunarToSolar(2023, 2, true, 29);
      return [year, month, day];
    })(),
    [2023, 4, 19],
  );
  assert.throws(() => lunarToSolar(2024, 13, false, 1), (error) => error.code === "invalidLunarDate");
  assert.throws(() => lunarToSolar(2024, 1, false, 0), (error) => error.code === "invalidLunarDate");
  assert.throws(() => lunarToSolar(2024, 1, false, 31), (error) => error.code === "invalidLunarDate");
  assert.throws(() => lunarToSolar(2024, 1, false, 1.5), (error) => error.code === "invalidLunarDate");
  assert.throws(() => lunarToSolar(1899, 1, false, 1), (error) => error.code === "lunarYearOutOfRange");
  assert.throws(() => lunarToSolar(2101, 1, false, 1), (error) => error.code === "lunarYearOutOfRange");
});

test("leap month listings expose leap options only in years that have them", () => {
  const months2023 = listLunarMonths(2023);
  assert.equal(months2023.length, 13);
  const leap = months2023.filter((month) => month.isLeapMonth);
  assert.deepEqual(leap.map((month) => [month.lunarMonth, month.days]), [[2, 29]]);
  assert.equal(listLunarMonths(2024).length, 12);
  assert.equal(listLunarMonths(2024).some((month) => month.isLeapMonth), false);
  // 2033 年闰十一月，当年共 13 个月。
  const months2033 = listLunarMonths(2033);
  assert.equal(months2033.length, 13);
  assert.deepEqual(
    months2033.filter((month) => month.isLeapMonth).map((month) => [month.lunarMonth, month.days]),
    [[11, 29]],
  );
});

test("validation reports out-of-range and impossible Gregorian dates", () => {
  assert.equal(validateSolarDate(2024, 2, 29), "");
  assert.equal(validateSolarDate(1900, 1, 31), "");
  assert.equal(validateSolarDate(2101, 1, 28), "");
  assert.equal(validateSolarDate(1900, 1, 30), "solarDateOutOfRange");
  assert.equal(validateSolarDate(2101, 1, 29), "solarDateOutOfRange");
  assert.equal(validateSolarDate(2023, 2, 29), "invalidSolarDate");
  assert.equal(validateSolarDate(2024, 4, 31), "invalidSolarDate");
  assert.equal(validateSolarDate(2024, 13, 1), "invalidSolarDate");
  assert.equal(validateSolarDate(2024, 0, 1), "invalidSolarDate");
  assert.equal(validateSolarDate(2024, 1, ""), "invalidSolarDate");
  assert.throws(() => solarToLunar(2024, 2, 30), (error) => error.code === "invalidSolarDate");
});

test("lunar festivals fall on the expected dates and are skipped in leap months", () => {
  const festivalDates = [
    [2024, 2, 10, "春节"],
    [2024, 2, 24, "元宵节"],
    [2024, 3, 11, "龙抬头"],
    [2024, 6, 10, "端午节"],
    [2024, 8, 10, "七夕节"],
    [2024, 8, 18, "中元节"],
    [2024, 9, 17, "中秋节"],
    [2024, 10, 11, "重阳节"],
    [2025, 1, 7, "腊八节"],
    [2024, 2, 9, "除夕"],
    [2025, 1, 28, "除夕"],
  ];
  for (const [year, month, day, festival] of festivalDates) {
    const result = describeLunarDate(solarToLunar(year, month, day));
    assert.equal(result.festival, festival, `${year}-${month}-${day}`);
  }
  // 2023-03-22 为闰二月初一，闰月不重复庆祝二月二龙抬头。
  assert.equal(describeLunarDate(solarToLunar(2023, 3, 22)).festival, "");
  assert.equal(describeLunarDate(solarToLunar(2023, 3, 22)).isLeapMonth, true);
  assert.equal(describeLunarDate(solarToLunar(2023, 3, 22)).lunarDay, 1);
  assert.equal(describeLunarDate(solarToLunar(2023, 4, 19)).lunarDay, 29);
  assert.equal(describeLunarDate(solarToLunar(2026, 2, 16)).festival, "除夕");
});

test("ganzhi years, zodiac animals and day pillars match known values", () => {
  const expectations = [
    [1900, "庚子", "鼠"],
    [1984, "甲子", "鼠"],
    [2000, "庚辰", "龙"],
    [2024, "甲辰", "龙"],
    [2025, "乙巳", "蛇"],
  ];
  for (const [lunarYear, ganZhi, zodiac] of expectations) {
    const result = describeLunarDate(lunarToSolar(lunarYear, 6, false, 1));
    assert.equal(result.yearGanZhi, ganZhi);
    assert.equal(result.zodiac, zodiac);
  }
  // 生肖与干支以春节为界，而不是公历 1 月 1 日。
  assert.equal(describeLunarDate(solarToLunar(2024, 1, 1)).zodiac, "兔");
  assert.equal(describeLunarDate(solarToLunar(2024, 2, 10)).zodiac, "龙");
  assert.equal(describeLunarDate(solarToLunar(1949, 10, 1)).dayGanZhi, "甲子");
  assert.equal(describeLunarDate(solarToLunar(2000, 1, 1)).dayGanZhi, "戊午");
  // 1970 年之前的日期同样需要正确的星期。
  assert.equal(describeLunarDate(solarToLunar(1900, 1, 31)).weekdayName, "星期三");
  assert.equal(describeLunarDate(solarToLunar(1949, 10, 1)).weekday, 6);
  assert.equal(describeLunarDate(solarToLunar(2101, 1, 28), "en").weekdayName, "Friday");
});

test("describeLunarDate formats month, day and weekday names in both languages", () => {
  const zh = describeLunarDate(solarToLunar(2024, 3, 11));
  assert.equal(zh.monthName, "二月");
  assert.equal(zh.dayName, "初二");
  assert.equal(zh.weekday, 1);
  assert.equal(zh.weekdayName, "星期一");
  assert.equal(zh.solarText, "2024-03-11");
  assert.equal(zh.title, "甲辰龙年");
  const en = describeLunarDate(solarToLunar(2023, 3, 22), "en");
  assert.equal(en.monthName, "Leap 2nd lunar month");
  assert.equal(en.dayName, "Day 1");
  assert.equal(en.title, "癸卯 Year of the Rabbit");
  assert.equal(describeLunarDate(solarToLunar(2024, 1, 25)).dayName, "十五");
  assert.equal(describeLunarDate(solarToLunar(2024, 1, 1)).dayName, "二十");
  assert.equal(describeLunarDate(solarToLunar(2024, 1, 6)).dayName, "廿五");
  assert.equal(describeLunarDate(solarToLunar(2023, 12, 31)).dayName, "十九");
});
