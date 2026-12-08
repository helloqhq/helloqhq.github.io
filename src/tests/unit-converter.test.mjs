import test from "node:test";
import assert from "node:assert/strict";
import {
  UNIT_CATEGORIES,
  convertCategoryUnits,
  convertUnitValue,
  findUnit,
  formatUnitValue,
  getUnitCategory,
  parseUnitInput,
} from "../src/lib/unit-converter.js";

test("every category has bilingual names and complete units", () => {
  assert.equal(UNIT_CATEGORIES.length, 9);
  const ids = new Set();
  for (const category of UNIT_CATEGORIES) {
    assert.ok(category.zh && category.en, `${category.id} names`);
    assert.ok(category.units.length >= 5, `${category.id} unit count`);
    for (const unit of category.units) {
      assert.ok(unit.id && unit.zh && unit.en && unit.symbol, `${category.id}/${unit.id} text`);
      assert.ok(
        typeof unit.factor === "number" || typeof unit.toBase === "function",
        `${category.id}/${unit.id} conversion`,
      );
      const identity = `${category.id}/${unit.id}`;
      assert.ok(!ids.has(identity), `duplicate ${identity}`);
      ids.add(identity);
    }
  }
});

test("category and unit lookup fall back to null", () => {
  assert.equal(getUnitCategory("length").zh, "长度");
  assert.equal(getUnitCategory("nope"), null);
  assert.equal(findUnit("length", "km").symbol, "km");
  assert.equal(findUnit("length", "kg"), null);
  assert.equal(findUnit("nope", "km"), null);
});

test("parseUnitInput accepts decimals, signs and scientific notation", () => {
  assert.equal(parseUnitInput("12"), 12);
  assert.equal(parseUnitInput(" 12.5 "), 12.5);
  assert.equal(parseUnitInput(".5"), 0.5);
  assert.equal(parseUnitInput("-3.25"), -3.25);
  assert.equal(parseUnitInput("+7"), 7);
  assert.equal(parseUnitInput("1e3"), 1000);
  assert.equal(parseUnitInput("2.5E-2"), 0.025);
  assert.equal(parseUnitInput("1 000"), 1000);
  for (const invalid of ["", "   ", "abc", "1.2.3", "1e", "12px", "--1", "1,5", null, undefined]) {
    assert.equal(parseUnitInput(invalid), null, `${String(invalid)} should be rejected`);
  }
});

test("length conversion uses international definitions", () => {
  assert.equal(convertUnitValue("length", 1, "in", "cm"), 2.54);
  assert.equal(convertUnitValue("length", 1, "mi", "m"), 1609.344);
  assert.equal(convertUnitValue("length", 1, "ft", "m"), 0.3048);
  assert.equal(convertUnitValue("length", 3, "chi", "m"), 1);
  assert.equal(convertUnitValue("length", 1, "li", "m"), 500);
  assert.equal(convertUnitValue("length", 1, "m", "m"), 1);
  assert.equal(convertUnitValue("length", 1, "m", "nope"), null);
  assert.equal(convertUnitValue("nope", 1, "m", "cm"), null);
  assert.equal(convertUnitValue("length", Number.NaN, "m", "cm"), null);
});

test("weight, area, volume, speed, pressure, power and angle factors are correct", () => {
  assert.equal(convertUnitValue("weight", 1, "lb", "kg"), 0.45359237);
  assert.equal(convertUnitValue("weight", 1, "jin", "kg"), 0.5);
  assert.equal(convertUnitValue("area", 1, "acre", "m2"), 4046.8564224);
  assert.ok(Math.abs(convertUnitValue("area", 1, "mu", "m2") - 666.6666666666666) < 1e-9);
  assert.equal(convertUnitValue("volume", 1, "gal-us", "l"), 3.785411784);
  assert.equal(convertUnitValue("volume", 1, "gal-uk", "l"), 4.54609);
  assert.ok(Math.abs(convertUnitValue("speed", 1, "kmh", "mps") - 1 / 3.6) < 1e-12);
  assert.equal(convertUnitValue("speed", 1, "kn", "mps"), 1852 / 3600);
  assert.equal(convertUnitValue("pressure", 1, "atm", "pa"), 101325);
  assert.equal(convertUnitValue("power", 1, "hp", "w"), 745.6998715822702);
  assert.ok(Math.abs(convertUnitValue("angle", 180, "deg", "rad") - Math.PI) < 1e-12);
  assert.equal(convertUnitValue("angle", 1, "turn", "deg"), 360);
});

test("temperature uses offset conversion", () => {
  assert.equal(convertUnitValue("temperature", 0, "c", "f"), 32);
  assert.equal(convertUnitValue("temperature", 100, "c", "f"), 212);
  assert.equal(convertUnitValue("temperature", -40, "c", "f"), -40);
  assert.equal(convertUnitValue("temperature", 0, "c", "k"), 273.15);
  assert.ok(Math.abs(convertUnitValue("temperature", 100, "c", "re") - 80) < 1e-12);
  assert.ok(Math.abs(convertUnitValue("temperature", 80, "re", "c") - 100) < 1e-12);
  assert.ok(Math.abs(convertUnitValue("temperature", 0, "c", "ra") - 491.67) < 1e-9);
  assert.ok(Math.abs(convertUnitValue("temperature", 491.67, "ra", "c")) < 1e-9);
});

test("convertCategoryUnits returns every unit in category order", () => {
  const rows = convertCategoryUnits("length", 1, "m");
  assert.equal(rows.length, getUnitCategory("length").units.length);
  assert.deepEqual(rows.map((row) => row.unit.id)[0], "mm");
  assert.equal(rows.find((row) => row.unit.id === "m").value, 1);
  assert.equal(rows.find((row) => row.unit.id === "cm").value, 100);
  assert.deepEqual(convertCategoryUnits("length", Number.NaN, "m"), []);
  assert.deepEqual(convertCategoryUnits("length", 1, "nope"), []);
  assert.deepEqual(convertCategoryUnits("nope", 1, "m"), []);
});

test("formatUnitValue rounds to significant digits and handles edge cases", () => {
  assert.equal(formatUnitValue(0), "0");
  assert.equal(formatUnitValue(-0), "0");
  assert.equal(formatUnitValue(null), "");
  assert.equal(formatUnitValue(Number.NaN), "");
  assert.equal(formatUnitValue(Number.POSITIVE_INFINITY), "");
  assert.equal(formatUnitValue(100), "100");
  assert.equal(formatUnitValue(2.54), "2.54");
  assert.equal(formatUnitValue(0.000621371192237334, 6), "0.000621371");
  assert.equal(formatUnitValue(1 / 3, 4), "0.3333");
  assert.equal(formatUnitValue(1234.5678, 3), "1230");
  assert.equal(formatUnitValue(1e21, 6), "1e+21");
  // 有效数字被限制在 1 到 15 之间。
  assert.equal(formatUnitValue(1 / 3, 0), "0.333333");
  assert.equal(formatUnitValue(1 / 3, 99), "0.333333333333333");
});
