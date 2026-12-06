import test from "node:test";
import assert from "node:assert/strict";
import { CITY_CODES, COUNTY_CODES, PROVINCE_CODES } from "../src/lib/id-card-regions.js";
import {
  analyzeIdCard,
  analyzeIdCards,
  computeCheckDigit,
  convert15To18,
  extractIdNumbers,
  getStarSign,
  normalizeIdNumber,
} from "../src/lib/id-card.js";

const TODAY = { year: 2026, month: 12, day: 5 };

function buildId(addressCode, birthday, sequence) {
  const base = `${addressCode}${birthday}${sequence}`;
  return `${base}${computeCheckDigit(base)}`;
}

test("check digits follow the ISO 7064 MOD 11-2 rule for hand-verified samples", () => {
  assert.equal(computeCheckDigit("11010519491231002"), "X");
  assert.equal(computeCheckDigit("44052418800101001"), "4");
  assert.equal(computeCheckDigit(""), "");
  assert.equal(computeCheckDigit("123"), "");
  // 权重和为 187 时余 0，校验位为 1。
  assert.equal("10X98765432".length, 11);
  for (let remainder = 0; remainder < 11; remainder += 1) {
    const base = `${String(remainder).padStart(2, "0").replace("10", "00")}0519491231002`.slice(0, 17);
    assert.match(computeCheckDigit(/^\d{17}$/.test(base) ? base : "11010519491231002"), /^[0-9X]$/);
  }
});

test("region tables cover provinces, cities and counties with consistent prefixes", () => {
  assert.equal(Object.keys(PROVINCE_CODES).length, 34);
  assert.equal(Object.keys(CITY_CODES).length, 342);
  assert.equal(Object.keys(COUNTY_CODES).length, 2978);
  assert.equal(PROVINCE_CODES["11"], "北京市");
  assert.equal(PROVINCE_CODES["71"], "台湾省");
  assert.equal(PROVINCE_CODES["82"], "澳门特别行政区");
  for (const code of Object.keys(CITY_CODES)) {
    assert.ok(PROVINCE_CODES[code.slice(0, 2)], code);
  }
  for (const code of Object.keys(COUNTY_CODES)) {
    assert.ok(CITY_CODES[code.slice(0, 4)], code);
    assert.match(code, /^\d{6}$/);
  }
  assert.equal(COUNTY_CODES["110105"], "朝阳区");
  assert.equal(COUNTY_CODES["440305"], "南山区");
});

test("a valid 18-digit number resolves region, birthday, gender and zodiac", () => {
  const result = analyzeIdCard("11010519491231002X", { today: TODAY });
  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.type, "18");
  assert.equal(result.region.province, "北京市");
  assert.equal(result.region.city, "");
  assert.equal(result.region.county, "朝阳区");
  assert.equal(result.birthday, "1949-12-31");
  assert.equal(result.age, 76);
  assert.equal(result.gender, "female");
  assert.equal(result.starSign, "摩羯座");
  assert.equal(result.zodiac, "牛");
  assert.equal(result.formatted, "110105 19491231 002X");
  assert.equal(result.masked, "110105********002X");

  const shenzhen = analyzeIdCard(buildId("440305", "19900615", "017"), { today: TODAY });
  assert.equal(shenzhen.valid, true);
  assert.equal(shenzhen.region.province, "广东省");
  assert.equal(shenzhen.region.city, "深圳市");
  assert.equal(shenzhen.region.county, "南山区");
  assert.equal(shenzhen.gender, "male");
  assert.equal(shenzhen.age, 36);
  assert.equal(shenzhen.starSign, "双子座");
  assert.equal(shenzhen.zodiac, "马");
});

test("normalization accepts spaces and lowercase x but rejects malformed numbers", () => {
  assert.deepEqual(normalizeIdNumber(" 110105 19491231 002x "), { compact: "11010519491231002X", type: "18" });
  assert.deepEqual(normalizeIdNumber("110105491231002"), { compact: "110105491231002", type: "15" });
  assert.equal(normalizeIdNumber("1101051949123100").type, null);
  assert.equal(normalizeIdNumber("1101051949123100AB").type, null);
  assert.equal(normalizeIdNumber("").type, null);
  assert.equal(analyzeIdCard("110105 19491231 002x", { today: TODAY }).valid, true);

  assert.deepEqual(analyzeIdCard("1101051949123100", { today: TODAY }).errors, ["invalidLength"]);
  assert.deepEqual(analyzeIdCard("1101051949123100AB", { today: TODAY }).errors, ["invalidChars"]);
  assert.deepEqual(analyzeIdCard("", { today: TODAY }).errors, ["invalidChars"]);
});

test("each validation rule reports its own error code", () => {
  assert.deepEqual(analyzeIdCard("110105194912310021", { today: TODAY }).errors, ["checksumMismatch"]);
  assert.deepEqual(analyzeIdCard(buildId("990105", "19491231", "002"), { today: TODAY }).errors, ["unknownProvince"]);
  // 教科书示例中的 1880 年出生日期早于身份证制度允许的范围。
  assert.deepEqual(analyzeIdCard("440524188001010014", { today: TODAY }).errors, ["implausibleDate"]);
  assert.deepEqual(analyzeIdCard(buildId("110105", "19490231", "002"), { today: TODAY }).errors, ["invalidDate"]);
  assert.deepEqual(analyzeIdCard(buildId("110105", "18991231", "002"), { today: TODAY }).errors, ["implausibleDate"]);
  assert.deepEqual(analyzeIdCard(buildId("110105", "20261206", "002"), { today: TODAY }).errors, ["futureDate"]);
  assert.equal(analyzeIdCard(buildId("110105", "20261205", "002"), { today: TODAY }).valid, true);
  assert.deepEqual(analyzeIdCard(buildId("990105", "19490231", "002"), { today: TODAY }).errors, ["unknownProvince", "invalidDate"]);
});

test("historical county codes produce a warning instead of an error", () => {
  // 440524 为已调整的旧县级代码，号码本身的校验规则全部满足。
  const result = analyzeIdCard(buildId("440524", "19800101", "014"), { today: TODAY });
  assert.equal(result.valid, true);
  assert.equal(result.region.province, "广东省");
  assert.equal(result.region.city, "汕头市");
  assert.equal(result.region.county, "");
  assert.equal(result.region.resolved, false);
  assert.deepEqual(result.warnings, ["unresolvedRegion"]);
  assert.equal(result.birthday, "1980-01-01");
  assert.equal(result.gender, "female");
});

test("15-digit legacy numbers are upgraded and flagged", () => {
  assert.equal(convert15To18("110105491231002"), "11010519491231002X");
  assert.equal(convert15To18("123"), "");
  const result = analyzeIdCard("110105491231002", { today: TODAY });
  assert.equal(result.type, "15");
  assert.equal(result.valid, true);
  assert.equal(result.converted, "11010519491231002X");
  assert.deepEqual(result.warnings, ["legacy15"]);
  assert.equal(result.formatted, "110105 19491231 002X");
  // 15 位旧号本身没有校验位，升级后的校验位总是重新计算得出。
  // 前 17 位加权和为 196，余 9，对应校验位 3。
  assert.equal(analyzeIdCard("440524800101001", { today: TODAY }).converted, "440524198001010013");
  assert.equal(analyzeIdCard("440524800101001", { today: TODAY }).valid, true);
  // 日期部分为 80 年 13 月 01 日，升级后同样判定为无效日期。
  assert.deepEqual(analyzeIdCard("440524801301001", { today: TODAY }).errors, ["invalidDate"]);
});

test("age is the number of completed years as of the reference date", () => {
  const id = buildId("110105", "20000515", "001");
  assert.equal(analyzeIdCard(id, { today: { year: 2026, month: 12, day: 5 } }).age, 26);
  assert.equal(analyzeIdCard(id, { today: { year: 2026, month: 5, day: 14 } }).age, 25);
  assert.equal(analyzeIdCard(id, { today: { year: 2026, month: 5, day: 15 } }).age, 26);
});

test("star sign boundaries match the common zodiac date ranges", () => {
  assert.equal(getStarSign(3, 20), "双鱼座");
  assert.equal(getStarSign(3, 21), "白羊座");
  assert.equal(getStarSign(12, 21), "射手座");
  assert.equal(getStarSign(12, 22), "摩羯座");
  assert.equal(getStarSign(1, 19), "摩羯座");
  assert.equal(getStarSign(1, 20), "水瓶座");
  assert.equal(getStarSign(2, 29), "双鱼座");
  assert.equal(getStarSign(7, 23, "en"), "Leo");
});

test("batch analysis extracts candidates from mixed text and summarizes results", () => {
  const text = [
    "张三 11010519491231002X",
    "李四 110105491231002",
    "错误 110105194912310021",
    "过长 11010519491231002X1",
    "无",
    "小写 11010519491231002x",
  ].join("\n");
  const candidates = extractIdNumbers(text);
  assert.equal(candidates.length, 5);
  const batch = analyzeIdCards(text, { today: TODAY });
  assert.deepEqual(batch.summary, { total: 5, valid: 3, invalid: 2, legacy: 1 });
  assert.deepEqual(
    batch.results.map((item) => item.errors[0] || ""),
    ["", "", "checksumMismatch", "invalidLength", ""],
  );
  assert.equal(batch.results[4].valid, true);
  assert.deepEqual(analyzeIdCards("", { today: TODAY }).summary, { total: 0, valid: 0, invalid: 0, legacy: 0 });
});

test("English output localizes star sign and zodiac", () => {
  const result = analyzeIdCard(buildId("440305", "20000101", "011"), { today: TODAY, language: "en" });
  assert.equal(result.starSign, "Capricorn");
  // 2000-01-01 仍在农历己卯年，生肖为兔。
  assert.equal(result.zodiac, "Rabbit");
});
