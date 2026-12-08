import test from "node:test";
import assert from "node:assert/strict";
import {
  COUNTDOWN_PRESETS,
  MAX_COUNTDOWN_MS,
  accumulateElapsed,
  computeLaps,
  countdownMessage,
  formatClock,
  formatDuration,
  parseCountdown,
  remainingTime,
  summarizeLaps,
} from "../src/lib/stopwatch.js";

test("formatDuration renders mm:ss.SSS below one hour", () => {
  assert.equal(formatDuration(0), "00:00.000");
  assert.equal(formatDuration(1), "00:00.001");
  assert.equal(formatDuration(999), "00:00.999");
  assert.equal(formatDuration(1000), "00:01.000");
  assert.equal(formatDuration(59_999), "00:59.999");
  assert.equal(formatDuration(60_000), "01:00.000");
  assert.equal(formatDuration(3_599_999), "59:59.999");
  // 小数毫秒向下取整，避免显示跳到下一秒。
  assert.equal(formatDuration(1234.9), "00:01.234");
});

test("formatDuration switches to hh:mm:ss.SSS from one hour", () => {
  assert.equal(formatDuration(3_600_000), "01:00:00.000");
  assert.equal(formatDuration(3_661_001), "01:01:01.001");
  assert.equal(formatDuration(MAX_COUNTDOWN_MS), "100:00:00.000");
});

test("formatDuration tolerates invalid and negative input", () => {
  for (const invalid of [-1, -1000, Number.NaN, Number.POSITIVE_INFINITY, null, undefined, "1000", {}]) {
    assert.equal(formatDuration(invalid), "00:00.000", String(invalid));
  }
});

test("formatClock drops the millisecond part", () => {
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(90_000), "01:30");
  assert.equal(formatClock(1_500_000), "25:00");
  assert.equal(formatClock(3_661_000), "01:01:01");
  assert.equal(formatClock(-5), "00:00");
});

test("parseCountdown accepts mm:ss, hh:mm:ss and plain seconds", () => {
  assert.equal(parseCountdown("05:00").ms, 300_000);
  assert.equal(parseCountdown("5:00").ms, 300_000);
  assert.equal(parseCountdown("00:30").ms, 30_000);
  assert.equal(parseCountdown("01:02:03").ms, 3_723_000);
  assert.equal(parseCountdown("90:00").ms, 5_400_000);
  assert.equal(parseCountdown("90").ms, 90_000);
  assert.equal(parseCountdown("1.5").ms, 1_500);
  assert.equal(parseCountdown("12:30.5").ms, 750_500);
  assert.equal(parseCountdown(" 05:00 ").ms, 300_000);
  // 全角数字与全角冒号同样可用。
  assert.equal(parseCountdown("０５：００").ms, 300_000);
  assert.equal(parseCountdown("100:00:00").ms, MAX_COUNTDOWN_MS);
  for (const input of ["05:00", "90", "01:02:03"]) {
    assert.equal(parseCountdown(input).ok, true, input);
  }
});

test("parseCountdown reports error codes instead of guessing", () => {
  assert.equal(parseCountdown("").error, "EMPTY");
  assert.equal(parseCountdown("   ").error, "EMPTY");
  assert.equal(parseCountdown(null).error, "EMPTY");
  assert.equal(parseCountdown(undefined).error, "EMPTY");
  for (const invalid of ["abc", "1e3", "1:2:3:4", "1:", ":30", "1:ab", "0x10", "5:", "1..2", "+5"]) {
    assert.equal(parseCountdown(invalid).error, "INVALID", invalid);
  }
  assert.equal(parseCountdown("1:60").error, "RANGE");
  assert.equal(parseCountdown("01:60:00").error, "RANGE");
  assert.equal(parseCountdown("0").error, "NON_POSITIVE");
  assert.equal(parseCountdown("0:00").error, "NON_POSITIVE");
  assert.equal(parseCountdown("-5").error, "NON_POSITIVE");
  assert.equal(parseCountdown("-1:00").error, "NON_POSITIVE");
  assert.equal(parseCountdown("101:00:00").error, "TOO_LARGE");
  assert.equal(parseCountdown("400000").error, "TOO_LARGE");
  for (const input of ["", "abc", "1:60", "0", "-5", "400000"]) {
    assert.equal(parseCountdown(input).ok, false, input);
  }
});

test("countdown presets are the four required durations and round trip", () => {
  assert.deepEqual(
    COUNTDOWN_PRESETS.map((preset) => preset.minutes),
    [1, 5, 10, 25],
  );
  for (const preset of COUNTDOWN_PRESETS) {
    assert.equal(preset.ms, preset.minutes * 60_000, preset.id);
    assert.equal(parseCountdown(formatClock(preset.ms)).ms, preset.ms, preset.id);
  }
});

test("countdownMessage always returns bilingual text", () => {
  for (const code of ["EMPTY", "INVALID", "RANGE", "NON_POSITIVE", "TOO_LARGE", "UNKNOWN"]) {
    const zh = countdownMessage(code, "zh");
    const en = countdownMessage(code, "en");
    assert.ok(zh.length > 0, `${code} zh`);
    assert.ok(en.length > 0, `${code} en`);
    assert.notEqual(zh, en, code);
  }
  assert.equal(countdownMessage("TOO_LARGE", "en"), countdownMessage("TOO_LARGE", "en"));
});

test("computeLaps derives lap times and marks fastest and slowest", () => {
  assert.deepEqual(computeLaps([]), []);
  assert.deepEqual(computeLaps(null), []);
  assert.deepEqual(computeLaps("1000"), []);

  const single = computeLaps([1000]);
  assert.deepEqual(single, [{ index: 1, lapMs: 1000, totalMs: 1000, isFastest: false, isSlowest: false }]);

  const laps = computeLaps([1000, 3000, 6000]);
  assert.deepEqual(
    laps.map((lap) => lap.lapMs),
    [1000, 2000, 3000],
  );
  assert.deepEqual(
    laps.map((lap) => lap.totalMs),
    [1000, 3000, 6000],
  );
  assert.deepEqual(
    laps.map((lap) => lap.index),
    [1, 2, 3],
  );
  assert.deepEqual(
    laps.map((lap) => lap.isFastest),
    [true, false, false],
  );
  assert.deepEqual(
    laps.map((lap) => lap.isSlowest),
    [false, false, true],
  );
});

test("computeLaps keeps lap times non-negative for messy input", () => {
  const clamped = computeLaps([1000, 500, 2500]);
  assert.deepEqual(
    clamped.map((lap) => lap.lapMs),
    [1000, 0, 1500],
  );
  const invalid = computeLaps([Number.NaN, 1000, "x", null, 2000]);
  assert.deepEqual(
    invalid.map((lap) => lap.totalMs),
    [0, 1000, 1000, 1000, 2000],
  );
  for (const lap of invalid) {
    assert.ok(lap.lapMs >= 0);
  }
});

test("computeLaps marks the first fastest and the last slowest when all laps tie", () => {
  const laps = computeLaps([1000, 2000, 3000]);
  assert.ok(laps.every((lap) => lap.lapMs === 1000));
  assert.equal(laps.filter((lap) => lap.isFastest).length, 1);
  assert.equal(laps.filter((lap) => lap.isSlowest).length, 1);
  assert.equal(laps[0].isFastest, true);
  assert.equal(laps[2].isSlowest, true);
  assert.equal(laps[1].isFastest, false);
  assert.equal(laps[1].isSlowest, false);
});

test("summarizeLaps aggregates totals, average, fastest and slowest", () => {
  assert.deepEqual(summarizeLaps([]), {
    count: 0,
    totalMs: 0,
    averageMs: 0,
    fastestMs: 0,
    slowestMs: 0,
  });
  assert.deepEqual(summarizeLaps(null).count, 0);
  const summary = summarizeLaps(computeLaps([1000, 3000, 6000]));
  assert.equal(summary.count, 3);
  assert.equal(summary.totalMs, 6000);
  assert.equal(summary.averageMs, 2000);
  assert.equal(summary.fastestMs, 1000);
  assert.equal(summary.slowestMs, 3000);
});

test("remainingTime clamps at zero and ignores non-finite input", () => {
  assert.equal(remainingTime(60_000, 0), 60_000);
  assert.equal(remainingTime(60_000, 15_000), 45_000);
  assert.equal(remainingTime(60_000, 60_000), 0);
  assert.equal(remainingTime(60_000, 70_000), 0);
  assert.equal(remainingTime(Number.NaN, 10), 0);
  assert.equal(remainingTime(60_000, Number.NaN), 60_000);
  assert.equal(remainingTime(60_000, null), 60_000);
  assert.equal(remainingTime(60_000, undefined), 60_000);
});

test("accumulateElapsed keeps precision across pause and resume", () => {
  assert.equal(accumulateElapsed(0, 1000, 1500), 500);
  assert.equal(accumulateElapsed(1000, 2000, 2500), 1500);
  assert.equal(accumulateElapsed(1234.5, 2000, 2000.25), 1234.75);
  // 暂停状态（未提供开始时刻）只返回已累计时长。
  assert.equal(accumulateElapsed(1000, null, 5000), 1000);
  assert.equal(accumulateElapsed(1000, undefined, 5000), 1000);
  assert.equal(accumulateElapsed(1000, Number.NaN, 5000), 1000);
  // 时钟回退不会扣掉已累计时长。
  assert.equal(accumulateElapsed(0, 2000, 1000), 0);
  assert.equal(accumulateElapsed(Number.NaN, 0, 100), 100);
});
