import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import * as XLSX from "xlsx";
import {
  parseDelimited,
  readWorkbook,
  rowsToJson,
} from "../src/lib/table-json.js";
import { transformJavaScript } from "../src/lib/javascript-format.js";
import { loadWatermarkImage } from "../src/lib/image-watermark.js";

test("CSV preserves quoted separators, escaped quotes, newlines and Unicode", () => {
  const rows = parseDelimited(
    '\uFEFFid,name,note\r\n00123,"王,明","line 1\nline ""2"""\r\n',
  );
  assert.deepEqual(JSON.parse(rowsToJson(rows).output), [
    { id: "00123", name: "王,明", note: 'line 1\nline "2"' },
  ]);
  assert.deepEqual(parseDelimited("only\none\ntwo"), [
    ["only"],
    ["one"],
    ["two"],
  ]);
  assert.deepEqual(parseDelimited("id\tname\n1\tAlice"), [
    ["id", "name"],
    ["1", "Alice"],
  ]);
  assert.throws(() => parseDelimited('id,name\n1,"unfinished'), /INVALID_CSV/);
});

test("selected headers, missing cells, blank rows and unusual keys retain meaning", () => {
  const rows = [
    ["Report"],
    [" __proto__ ", "name"],
    ["safe", "Alice"],
    ["", ""],
    ["missing"],
  ];
  const result = rowsToJson(rows, { headerRow: 2 });
  assert.equal(result.count, 2);
  const records = JSON.parse(result.output);
  assert.equal(records[0].__proto__, "safe");
  assert.equal(records[1].name, "");
  assert.equal({}.safe, undefined);
  assert.throws(
    () =>
      rowsToJson([
        ["id", "id"],
        ["1", "2"],
      ]),
    /DUPLICATE_HEADER/,
  );
  assert.throws(
    () =>
      rowsToJson([
        ["id", ""],
        ["1", "2"],
      ]),
    /EMPTY_HEADER/,
  );
  assert.throws(() => rowsToJson([["id"], ["1", "extra"]]), /EXTRA_COLUMNS/);
  assert.throws(() => rowsToJson(rows, { headerRow: 0 }), /INVALID_HEADER/);
});

test("optional coercion keeps leading zeros, long identifiers and decimal precision", () => {
  const values = [
    "00123",
    "9007199254740993",
    "1.0000000000000001",
    "42",
    "1.25",
    "true",
    "false",
    "null",
    "",
    "-0",
    "1e3",
  ];
  const rows = [["value"], ...values.map((value) => [value])];
  const records = JSON.parse(rowsToJson(rows, { infer: true }).output);
  // The empty data row is skipped.
  assert.deepEqual(
    records.map((record) => record.value),
    [
      "00123",
      "9007199254740993",
      "1.0000000000000001",
      42,
      1.25,
      true,
      false,
      null,
      "-0",
      "1e3",
    ],
  );
  assert.equal(
    JSON.parse(rowsToJson([["value"], ["42"]]).output)[0].value,
    "42",
  );
});

test("XLSX sheets use displayed values and cached formulas without recalculation", () => {
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([
    ["id", "amount", "date"],
    [123, 2, 45292],
  ]);
  sheet.A2.z = "00000";
  sheet.B2 = { t: "n", v: 2, f: "1+1" };
  sheet.C2.z = "yyyy-mm-dd";
  XLSX.utils.book_append_sheet(workbook, sheet, "First");
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet([["name"], ["Second"]]),
    "Second",
  );
  const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
  const first = readWorkbook(buffer);
  assert.deepEqual(first.sheetNames, ["First", "Second"]);
  assert.deepEqual(first.rows[1], ["00123", "2", "2024-01-01"]);
  assert.equal(readWorkbook(buffer, "Second").rows[1][0], "Second");
});

test("oversized tables and sparse workbook dimensions fail without silent truncation", () => {
  assert.throws(
    () => rowsToJson(Array.from({ length: 10001 }, () => ["value"])),
    /TOO_LARGE/,
  );
  assert.throws(() => rowsToJson([Array(201).fill("header")]), /TOO_LARGE/);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    { A1: { t: "s", v: "id" }, A10001: { t: "n", v: 1 }, "!ref": "A1:A10001" },
    "Large",
  );
  const buffer = XLSX.write(workbook, { type: "array", bookType: "xlsx" });
  assert.throws(() => readWorkbook(buffer), /TOO_LARGE/);
});

test("JavaScript formatting and minification retain strings, templates, regex and ASI behavior", async () => {
  const input =
    'function run(name){const url="https://a.test/x//y";const match=/a\\/b/.test("a/b");return `${name}:${url}:${match}`}\nresult=run("王明");';
  for (const action of ["format", "minify"]) {
    const output = await transformJavaScript(input, { action, mangle: true });
    const original = {},
      transformed = {};
    vm.runInNewContext(input, original);
    vm.runInNewContext(output, transformed);
    assert.equal(transformed.result, original.result);
  }
  const asi = "function f(){return\n{value:1}} result=f();";
  const output = await transformJavaScript(asi, { action: "minify" });
  const context = {};
  vm.runInNewContext(output, context);
  assert.equal(context.result, undefined);
});

test("JavaScript handling supports modules, tabs and license comments but never executes input", async () => {
  const moduleInput =
    "/*! License */\nexport function double(value){return value*2}";
  const formatted = await transformJavaScript(moduleInput, { indent: "tab" });
  assert.match(formatted, /\n\treturn/);
  const minified = await transformJavaScript(moduleInput, {
    action: "minify",
    module: true,
  });
  assert.match(minified, /License/);
  assert.match(minified, /export/);
  globalThis.__utoolMustNotRun = false;
  await transformJavaScript("globalThis.__utoolMustNotRun=true", {
    action: "minify",
  });
  assert.equal(globalThis.__utoolMustNotRun, false);
  delete globalThis.__utoolMustNotRun;
  await assert.rejects(transformJavaScript("const = ;"));
  await assert.rejects(transformJavaScript(""), /EMPTY_INPUT/);
  await assert.rejects(transformJavaScript("x".repeat(200001)), /JS_TOO_LARGE/);
});

test("watermark loader rejects disguised files and animated PNG/WebP before decoding", async () => {
  const fake = (bytes) => ({
    size: bytes.length,
    arrayBuffer: async () => new Uint8Array(bytes).buffer,
  });
  await assert.rejects(
    loadWatermarkImage(fake([71, 73, 70, 56])),
    /IMAGE_FORMAT/,
  );
  const png = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 97, 99, 84, 76];
  await assert.rejects(loadWatermarkImage(fake(png)), /IMAGE_ANIMATED/);
  const webp = [
    ...Buffer.from("RIFF"),
    12,
    0,
    0,
    0,
    ...Buffer.from("WEBPANIM"),
    0,
    0,
    0,
    0,
  ];
  await assert.rejects(loadWatermarkImage(fake(webp)), /IMAGE_ANIMATED/);
  await assert.rejects(
    loadWatermarkImage({ size: 20 * 1024 * 1024 + 1 }),
    /IMAGE_SIZE/,
  );
});
