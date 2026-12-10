import test from "node:test";
import assert from "node:assert/strict";
import {
  CHART_LIMITS,
  CHART_TYPES,
  chartErrorMessage,
  formatChartNumber,
  parseChartData,
  renderChartSvg,
  validateChartModel,
} from "../src/lib/chart-generator.js";

test("parseChartData reads whitespace separated rows", () => {
  const model = parseChartData("苹果 30\n香蕉 20\n橙子 50");
  assert.equal(model.ok, true);
  assert.equal(model.hasHeader, false);
  assert.equal(model.seriesCount, 1);
  assert.deepEqual(model.rows, [
    { label: "苹果", values: [30] },
    { label: "香蕉", values: [20] },
    { label: "橙子", values: [50] },
  ]);
});

test("parseChartData detects a header row and multiple series", () => {
  const model = parseChartData("类别,销量,成本\n苹果,30,20\n香蕉,20,12");
  assert.equal(model.ok, true);
  assert.equal(model.hasHeader, true);
  assert.deepEqual(model.seriesNames, ["销量", "成本"]);
  assert.equal(model.seriesCount, 2);
  assert.deepEqual(model.rows[0].values, [30, 20]);
});

test("parseChartData supports tabs and scientific notation", () => {
  const model = parseChartData("a\t1.5e3\nb\t-2");
  assert.equal(model.ok, true);
  assert.deepEqual(model.rows[0].values, [1500]);
  assert.deepEqual(model.rows[1].values, [-2]);
});

test("parseChartData reports line level errors", () => {
  const single = parseChartData("苹果\n香蕉 20");
  assert.equal(single.ok, false);
  assert.deepEqual(single.errors, [{ code: "need-two-columns", line: 1 }]);

  const notNumber = parseChartData("苹果 30\n香蕉 abc");
  assert.equal(notNumber.ok, false);
  assert.deepEqual(notNumber.errors, [{ code: "value-not-number", line: 2 }]);

  const mismatch = parseChartData("苹果 30 20\n香蕉 20");
  assert.equal(mismatch.ok, false);
  assert.deepEqual(mismatch.errors, [{ code: "column-mismatch", line: 2 }]);

  assert.deepEqual(parseChartData("   ").errors, [{ code: "empty", line: 0 }]);
  assert.deepEqual(parseChartData("类别,销量").errors, [{ code: "header-only", line: 1 }]);
});

test("parseChartData enforces row and series limits", () => {
  const rows = Array.from({ length: CHART_LIMITS.maxRows + 1 }, (_, index) => `r${index} ${index}`);
  assert.equal(parseChartData(rows.join("\n")).errors[0].code, "too-many-rows");

  const columns = ["label", ...Array.from({ length: CHART_LIMITS.maxSeries + 1 }, () => "1")];
  assert.equal(parseChartData(columns.join(",")).errors[0].code, "too-many-series");
});

test("validateChartModel checks chart specific rules", () => {
  const single = parseChartData("a 1\nb 2");
  assert.deepEqual(validateChartModel(single, "bar"), []);
  assert.deepEqual(validateChartModel(single, "scatter"), [{ code: "scatter-needs-two-columns", line: 0 }]);
  assert.deepEqual(validateChartModel(single, "radar"), [{ code: "radar-needs-three-rows", line: 0 }]);
  assert.deepEqual(validateChartModel(parseChartData("a -1\nb 2"), "pie"), [{ code: "pie-negative", line: 0 }]);
  assert.deepEqual(validateChartModel(parseChartData("a 0\nb 0"), "pie"), [{ code: "pie-zero-sum", line: 0 }]);
  assert.deepEqual(validateChartModel({ rows: [], seriesCount: 0 }, "bar"), [{ code: "empty", line: 0 }]);
});

test("renderChartSvg draws each chart type", () => {
  const model = parseChartData("类别,销量,成本\n苹果,30,20\n香蕉,20,12\n橙子,50,35");
  const options = { showLegend: true, showValues: true, title: "测试" };

  const bar = renderChartSvg(model, { ...options, type: "bar" });
  assert.match(bar, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.equal(bar.includes("<rect"), true);
  assert.equal(bar.endsWith("</svg>"), true);

  assert.equal(renderChartSvg(model, { ...options, type: "line" }).includes("<polyline"), true);
  assert.equal(renderChartSvg(model, { ...options, type: "pie" }).includes("<path"), true);
  assert.equal(renderChartSvg(model, { ...options, type: "radar" }).includes("<polygon"), true);
  assert.equal(renderChartSvg(model, { ...options, type: "scatter" }).includes("<circle"), true);
});

test("renderChartSvg escapes user provided text", () => {
  const model = parseChartData("a 1\nb 2");
  const svg = renderChartSvg(model, {
    type: "bar",
    title: '"><script>alert(1)</script>',
    xLabel: "a & b",
    yLabel: "<y>",
  });
  assert.equal(svg.includes("<script>"), false);
  assert.equal(svg.includes("&lt;script&gt;"), true);
  assert.equal(svg.includes("a &amp; b"), true);
  assert.equal(svg.includes("&lt;y&gt;"), true);
});

test("renderChartSvg returns an empty string without data", () => {
  assert.equal(renderChartSvg(null, { type: "bar" }), "");
  assert.equal(renderChartSvg({ rows: [], seriesCount: 0 }, { type: "bar" }), "");
});

test("formatChartNumber keeps values readable", () => {
  assert.equal(formatChartNumber(12), "12");
  assert.equal(formatChartNumber(12.34567), "12.3457");
  assert.equal(formatChartNumber(1e8), "1.00e+8");
  assert.equal(formatChartNumber(Number.NaN), "");
});

test("chartErrorMessage describes errors in both languages", () => {
  assert.equal(chartErrorMessage({ code: "empty", line: 0 }, "zh"), "请输入数据，每行一条记录。");
  assert.equal(chartErrorMessage({ code: "empty", line: 0 }, "en"), "Enter data, one record per line.");
  assert.match(chartErrorMessage({ code: "value-not-number", line: 3 }, "zh"), /第 3 行/);
  assert.match(chartErrorMessage({ code: "value-not-number", line: 3 }, "en"), /Line 3/);
});

test("every chart type has a label in both languages", () => {
  for (const type of CHART_TYPES) {
    assert.ok(type.zh);
    assert.ok(type.en);
  }
});
