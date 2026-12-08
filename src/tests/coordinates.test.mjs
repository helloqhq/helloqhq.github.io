import test from "node:test";
import assert from "node:assert/strict";
import {
  COORDINATE_KINDS,
  decimalToDms,
  dmsToDecimal,
  formatDmsParts,
  isValidCoordinate,
  parseCoordinateNumber,
} from "../src/lib/coordinates.js";

test("coordinate kinds describe range and hemispheres", () => {
  assert.equal(COORDINATE_KINDS.longitude.max, 180);
  assert.equal(COORDINATE_KINDS.longitude.positive, "E");
  assert.equal(COORDINATE_KINDS.longitude.negative, "W");
  assert.equal(COORDINATE_KINDS.latitude.max, 90);
  assert.equal(COORDINATE_KINDS.latitude.positive, "N");
  assert.equal(COORDINATE_KINDS.latitude.negative, "S");
});

test("parseCoordinateNumber trims, strips spaces and a trailing degree sign", () => {
  assert.equal(parseCoordinateNumber("116.397128"), 116.397128);
  assert.equal(parseCoordinateNumber(" -39.9 "), -39.9);
  assert.equal(parseCoordinateNumber("116.397128°"), 116.397128);
  assert.equal(parseCoordinateNumber(" 116 . 39 "), 116.39);
  assert.equal(parseCoordinateNumber(".5"), 0.5);
  for (const invalid of ["", "   ", "abc", "1e3", "1.2.3", "12′", null, undefined]) {
    assert.equal(parseCoordinateNumber(invalid), null, `${String(invalid)} should be rejected`);
  }
});

test("isValidCoordinate enforces longitude and latitude ranges", () => {
  assert.equal(isValidCoordinate(180, "longitude"), true);
  assert.equal(isValidCoordinate(-180, "longitude"), true);
  assert.equal(isValidCoordinate(180.0001, "longitude"), false);
  assert.equal(isValidCoordinate(90, "latitude"), true);
  assert.equal(isValidCoordinate(-90, "latitude"), true);
  assert.equal(isValidCoordinate(91, "latitude"), false);
  assert.equal(isValidCoordinate(Number.NaN, "latitude"), false);
  assert.equal(isValidCoordinate(10, "unknown"), false);
});

test("formatDmsParts renders sign and hemisphere", () => {
  assert.equal(formatDmsParts({ degrees: 116, minutes: 23, seconds: 49.66 }), "116°23′49.66″");
  assert.equal(
    formatDmsParts({ degrees: 116, minutes: 23, seconds: 49.66, sign: -1 }),
    "-116°23′49.66″",
  );
  assert.equal(
    formatDmsParts({ degrees: 116, minutes: 23, seconds: 49.66, sign: -1, hemisphere: "W" }),
    "116°23′49.66″ W",
  );
  assert.equal(
    formatDmsParts({ degrees: 39, minutes: 54, seconds: 59, precision: 0, hemisphere: "N" }),
    "39°54′59″ N",
  );
});

test("decimalToDms converts known coordinates", () => {
  const beijing = decimalToDms(116.397128, { kind: "longitude", precision: 2 });
  assert.equal(beijing.ok, true);
  assert.equal(beijing.degrees, 116);
  assert.equal(beijing.minutes, 23);
  assert.equal(beijing.seconds, 49.66);
  assert.equal(beijing.sign, 1);
  assert.equal(beijing.hemisphere, "E");
  assert.equal(beijing.text, "116°23′49.66″");
  assert.equal(beijing.hemisphereText, "116°23′49.66″ E");

  const west = decimalToDms(-74.006, { kind: "longitude", precision: 2 });
  assert.equal(west.text, "-74°0′21.60″");
  assert.equal(west.hemisphereText, "74°0′21.60″ W");

  const south = decimalToDms(-33.8688, { kind: "latitude", precision: 1 });
  assert.equal(south.hemisphere, "S");
  assert.equal(south.hemisphereText, "33°52′7.7″ S");

  assert.equal(decimalToDms(0, { kind: "latitude", precision: 2 }).text, "0°0′0.00″");
});

test("decimalToDms carries rounding into minutes and degrees", () => {
  const carryMinutes = decimalToDms(0.9999999, { kind: "longitude", precision: 2 });
  assert.equal(carryMinutes.minutes, 0);
  assert.equal(carryMinutes.seconds, 0);
  assert.equal(carryMinutes.degrees, 1);

  const carrySeconds = decimalToDms(1 / 60 - 0.000001, { kind: "longitude", precision: 2 });
  assert.equal(carrySeconds.degrees, 0);
  assert.equal(carrySeconds.minutes, 1);
  assert.equal(carrySeconds.seconds, 0);

  // 精度被限制在 0 到 6 位之间。
  assert.equal(decimalToDms(1.5, { precision: 9 }).text, "1°30′0.000000″");
  assert.equal(decimalToDms(1.5, { precision: -3 }).text, "1°30′0″");
});

test("decimalToDms rejects invalid input and out of range values", () => {
  assert.deepEqual(decimalToDms(Number.NaN), { ok: false, error: "invalid-number" });
  assert.deepEqual(decimalToDms(Number.POSITIVE_INFINITY), { ok: false, error: "invalid-number" });
  assert.deepEqual(decimalToDms(180.5, { kind: "longitude" }), { ok: false, error: "out-of-range" });
  assert.deepEqual(decimalToDms(-91, { kind: "latitude" }), { ok: false, error: "out-of-range" });
  assert.equal(decimalToDms(180, { kind: "longitude" }).ok, true);
});

test("dmsToDecimal converts back to decimal degrees", () => {
  const result = dmsToDecimal({ degrees: 116, minutes: 23, seconds: 49.66, kind: "longitude" });
  assert.equal(result.ok, true);
  assert.ok(Math.abs(result.value - 116.397128) < 1e-6);

  const west = dmsToDecimal({ degrees: 116, minutes: 23, seconds: 49.66, hemisphere: "W", kind: "longitude" });
  assert.ok(Math.abs(west.value + 116.397128) < 1e-6);

  const negative = dmsToDecimal({ degrees: -74, minutes: 0, seconds: 21.6, kind: "longitude" });
  assert.ok(Math.abs(negative.value + 74.006) < 1e-9);

  const south = dmsToDecimal({ degrees: 33, minutes: 52, seconds: 7.7, hemisphere: "s", kind: "latitude" });
  assert.ok(Math.abs(south.value + 33.8688) < 1e-5);
});

test("dmsToDecimal validates each part", () => {
  assert.deepEqual(dmsToDecimal({ degrees: "116.5", minutes: 0, seconds: 0 }), {
    ok: false,
    error: "invalid-degrees",
  });
  assert.deepEqual(dmsToDecimal({ degrees: "abc", minutes: 0, seconds: 0 }), {
    ok: false,
    error: "invalid-degrees",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: 60, seconds: 0 }), {
    ok: false,
    error: "invalid-minutes",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: -1, seconds: 0 }), {
    ok: false,
    error: "invalid-minutes",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: 0, seconds: 60 }), {
    ok: false,
    error: "invalid-seconds",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: 0, seconds: "x" }), {
    ok: false,
    error: "invalid-seconds",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: 0, seconds: 0, hemisphere: "N", kind: "longitude" }), {
    ok: false,
    error: "invalid-hemisphere",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 10, minutes: 0, seconds: 0, hemisphere: "X", kind: "longitude" }), {
    ok: false,
    error: "invalid-hemisphere",
  });
  assert.deepEqual(dmsToDecimal({ degrees: -10, minutes: 0, seconds: 0, hemisphere: "W", kind: "longitude" }), {
    ok: false,
    error: "invalid-degrees",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 180, minutes: 0, seconds: 1, kind: "longitude" }), {
    ok: false,
    error: "out-of-range",
  });
  assert.deepEqual(dmsToDecimal({ degrees: 90, minutes: 0, seconds: 1, kind: "latitude" }), {
    ok: false,
    error: "out-of-range",
  });
});

test("decimal and DMS round-trip within rounding tolerance", () => {
  const samples = [116.397128, -74.006, 39.916527, -33.8688, 0, 179.999999, -89.999999];
  for (const value of samples) {
    const kind = Math.abs(value) <= 90 ? "latitude" : "longitude";
    const dms = decimalToDms(value, { kind, precision: 6 });
    assert.equal(dms.ok, true, `${value} converts`);
    const back = dmsToDecimal({
      degrees: dms.degrees,
      minutes: dms.minutes,
      seconds: dms.seconds,
      hemisphere: dms.hemisphere,
      kind,
    });
    assert.equal(back.ok, true, `${value} converts back`);
    assert.ok(Math.abs(back.value - value) < 1e-6, `${value} round-trip`);
  }
});
