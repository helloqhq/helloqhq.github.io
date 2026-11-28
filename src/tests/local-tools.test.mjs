import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { formatSql } from "../src/lib/sql-format.js";
import {
  HASH_ALGORITHMS,
  compareDigest,
  hashFile,
} from "../src/lib/file-hash.js";
import {
  cronTemplate,
  describeCronField,
  previewCron,
} from "../src/lib/cron.js";

test("SQL preserves strings, comments, and statement boundaries in all dialects", () => {
  for (const dialect of ["mysql", "postgresql", "sqlite"]) {
    const result = formatSql(
      "-- keep this comment\nselect 'a; -- keep spaces  inside' as label, (select max(id) from orders) as last_id from users; select 2;",
      { dialect },
    );
    assert.match(result, /-- keep this comment/);
    assert.match(result, /'a; -- keep spaces  inside'/);
    assert.match(result, /SELECT/);
    assert.match(result, /FROM\s+users;/);
    assert.match(result, /SELECT\s+2;/);
    assert.equal(formatSql(result, { dialect }), result);
  }
});

test("SQL respects dialect-specific quoting, tabs and keyword case", () => {
  assert.match(
    formatSql('select "userName" from "Users";', {
      dialect: "postgresql",
      keywordCase: "lower",
      indent: "tabs",
    }),
    /select\n\t"userName"/,
  );
  assert.match(
    formatSql("select `userName` from `Users`;", {
      dialect: "mysql",
      indent: "4",
    }),
    /SELECT\n {4}`userName`/,
  );
  assert.throws(() => formatSql("  "), /EMPTY_INPUT/);
  assert.throws(() => formatSql("x".repeat(200001)), /INPUT_TOO_LARGE/);
  assert.throws(() => formatSql("select 'unclosed"));
});

test("file hashing matches independent Node digests for empty, UTF-8, and binary files across chunk boundaries", async () => {
  const algorithms = Object.keys(HASH_ALGORITHMS);
  for (const bytes of [
    Buffer.alloc(0),
    Buffer.from("你好\r\nhello\0"),
    Buffer.from(Array.from({ length: 4099 }, (_, i) => i % 256)),
  ]) {
    const progress = [];
    const actual = await hashFile(
      new Blob([bytes]),
      algorithms,
      (loaded) => progress.push(loaded),
      127,
    );
    for (const key of algorithms)
      assert.equal(
        actual[key],
        createHash(key.toLowerCase()).update(bytes).digest("hex"),
      );
    assert.equal(progress.at(-1), bytes.length);
    assert.ok(
      progress.every((value, i) => i === 0 || value >= progress[i - 1]),
    );
  }
});

test("digest comparison distinguishes case, whitespace, invalid hex, length and content", () => {
  assert.equal(compareDigest("abcdef", "  ABCDEF\n"), "match");
  assert.equal(compareDigest("abcdef", "abcdeg"), "invalid");
  assert.equal(compareDigest("abcdef", "abc"), "length");
  assert.equal(compareDigest("abcdef", "abcdee"), "different");
});

test("Unix and Quartz agree for weekday templates but use different numeric weekday rules", () => {
  const start = "2026-10-16T10:00:00Z";
  assert.deepEqual(
    previewCron(cronTemplate("weekdays", "unix"), "unix", "UTC", start),
    previewCron(cronTemplate("weekdays", "quartz"), "quartz", "UTC", start),
  );
  assert.equal(
    previewCron("0 9 * * 1", "unix", "UTC", start, 1)[0],
    "2026-10-19T09:00:00.000Z",
  );
  assert.equal(
    previewCron("0 0 9 ? * 1", "quartz", "UTC", start, 1)[0],
    "2026-10-18T09:00:00.000Z",
  );
  assert.equal(
    previewCron("0 9 1 * MON", "unix", "UTC", start, 1)[0],
    "2026-10-19T09:00:00.000Z",
  );
});

test("Cron rejects dialect confusion and invalid fields", () => {
  for (const [expression, mode] of [
    ["0 0 9 * * ?", "unix"],
    ["0 9 * * *", "quartz"],
    ["0 0 9 * * *", "quartz"],
    ["0 0 9 ? * ?", "quartz"],
    ["60 * * * *", "unix"],
    ["*/0 * * * *", "unix"],
    ["0 0 9 ? * 0", "quartz"],
    ["0 0 9 L-3 * ?", "quartz"],
    ["0 0 9 1 * ? 2200", "quartz"],
    ["0 0 9 1 * ? 2027-2026", "quartz"],
  ]) {
    assert.throws(
      () => previewCron(expression, mode, "UTC", "2026-10-01T00:00:00Z"),
      expression,
    );
  }
  assert.throws(() =>
    previewCron("* * * * *", "unix", "Invalid/Zone", "2026-10-01T00:00:00Z"),
  );
  assert.throws(
    () => previewCron("* * * * *", "unix", "UTC", "2026-10-01T00:00:00"),
    /START_DATE/,
  );
});

test("Quartz handles month ends, nearest weekdays, last weekdays, nth weekdays and years", () => {
  for (const [expression, expected] of [
    ["0 0 9 L * ?", "2026-10-31T09:00:00.000Z"],
    ["0 0 9 LW * ?", "2026-10-30T09:00:00.000Z"],
    ["0 0 9 1W * ?", "2026-11-02T09:00:00.000Z"],
    ["0 0 9 ? * 6L", "2026-10-30T09:00:00.000Z"],
    ["0 0 9 ? * MON#2", "2026-10-12T09:00:00.000Z"],
    ["0 0 9 29 FEB ?", "2028-02-29T09:00:00.000Z"],
    ["0 0 9 1 JAN ? 2027/2", "2027-01-01T09:00:00.000Z"],
  ])
    assert.equal(
      previewCron(expression, "quartz", "UTC", "2026-10-01T10:00:00Z", 1)[0],
      expected,
      expression,
    );
  assert.equal(
    previewCron(
      "0 0 9 1 JAN ? 2027/2",
      "quartz",
      "UTC",
      "2026-10-01T10:00:00Z",
      2,
    )[1],
    "2029-01-01T09:00:00.000Z",
  );
  assert.deepEqual(
    previewCron("0 0 0 1 JAN ? 2025", "quartz", "UTC", "2026-10-01T00:00:00Z"),
    [],
  );
});

test("Cron previews honor selected timezone and DST gap/overlap policy", () => {
  assert.equal(
    previewCron(
      "0 9 * * *",
      "unix",
      "Asia/Shanghai",
      "2026-10-01T00:00:00Z",
      1,
    )[0],
    "2026-10-01T01:00:00.000Z",
  );
  assert.deepEqual(
    previewCron(
      "30 2 * * *",
      "unix",
      "America/New_York",
      "2026-03-07T08:00:00Z",
      2,
    ),
    ["2026-03-09T06:30:00.000Z", "2026-03-10T06:30:00.000Z"],
  );
  assert.deepEqual(
    previewCron(
      "30 1 * * *",
      "unix",
      "America/New_York",
      "2026-11-01T00:00:00Z",
      2,
    ),
    ["2026-11-01T05:30:00.000Z", "2026-11-02T06:30:00.000Z"],
  );
});

test("field explanation uses the selected weekday numbering and calendar rules", () => {
  assert.equal(describeCronField("1", "weekday", "quartz", "zh"), "星期日");
  assert.equal(describeCronField("1", "weekday", "unix", "zh"), "星期一");
  assert.match(
    describeCronField("MON#2", "weekday", "quartz", "en"),
    /Occurrence 2 of MON/,
  );
});
