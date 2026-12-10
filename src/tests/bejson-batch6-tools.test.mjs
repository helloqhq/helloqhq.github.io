import test from "node:test";
import assert from "node:assert/strict";

import {
  UNIT_CATEGORIES,
  convertUnitValue,
  formatConvertedNumber,
} from "../src/lib/physical-unit-converter.js";
import { encodeGif, decodeGif } from "../src/lib/gif-codec.js";
import {
  classifyZipEntryKind,
  createZipArchive,
  formatZipBytes,
  inspectZipBuffer,
  readZipEntryPreview,
  sanitizeExtractFilename,
} from "../src/lib/zip-archive.js";
import {
  CHART_EXAMPLES,
  buildChartModel,
  parseChartInput,
  renderChartSvgString,
} from "../src/lib/json-chart-studio.js";
import {
  clampDurationParts,
  computeLapMetrics,
  exportLapsCsv,
  formatCountdownMs,
  formatStopwatchMs,
} from "../src/lib/timer-stopwatch.js";

// ---------------------------------------------------------------------------
// 1. Unit Converter tests
// ---------------------------------------------------------------------------

test("UnitConverter covers 10 categories and converts length, weight, area, speed accurately", () => {
  assert.equal(UNIT_CATEGORIES.length, 10);

  const len = convertUnitValue("length", "1000", "m", "km");
  assert.equal(len.targetValue, 1);

  const chi = convertUnitValue("length", "3", "chi", "m");
  assert(Math.abs(chi.targetValue - 1) < 1e-12);

  const jin = convertUnitValue("weight", "2", "jin", "kg");
  assert.equal(jin.targetValue, 1);

  const mu = convertUnitValue("area", "15", "mu", "ha");
  assert(Math.abs(mu.targetValue - 1) < 1e-12);

  const speed = convertUnitValue("speed", "36", "kmh", "ms");
  assert(Math.abs(speed.targetValue - 10) < 1e-12);

  const pressure = convertUnitValue("pressure", "1", "bar", "kpa");
  assert.equal(pressure.targetValue, 100);

  const angle = convertUnitValue("angle", "180", "deg", "rad");
  assert(Math.abs(angle.targetValue - Math.PI) < 1e-12);
});

test("UnitConverter handles nonlinear temperature scales and absolute zero boundary", () => {
  const boiling = convertUnitValue("temperature", "100", "c", "f");
  assert(Math.abs(boiling.targetValue - 212) < 1e-12);

  const freezingK = convertUnitValue("temperature", "0", "c", "k");
  assert(Math.abs(freezingK.targetValue - 273.15) < 1e-12);

  const backToC = convertUnitValue("temperature", "32", "f", "c");
  assert(Math.abs(backToC.targetValue - 0) < 1e-12);

  assert.throws(
    () => convertUnitValue("temperature", "-274", "c", "k"),
    /BELOW_ABSOLUTE_ZERO/,
  );
  assert.throws(
    () => convertUnitValue("temperature", "-1", "k", "c"),
    /BELOW_ABSOLUTE_ZERO/,
  );
  assert.throws(
    () => convertUnitValue("length", "abc", "m", "km"),
    /INVALID_NUMBER/,
  );
  assert.equal(formatConvertedNumber(0.0000001234, 6), "1.234e-7");
  assert.equal(formatConvertedNumber(-0, 6), "0");
});

// ---------------------------------------------------------------------------
// 2. GIF Maker & Splitter tests
// ---------------------------------------------------------------------------

test("GifCodec encodes multi-frame GIF89a and decodes back accurately", () => {
  const width = 4;
  const height = 4;
  const makeSolid = (r, g, b) => {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = r;
      rgba[i * 4 + 1] = g;
      rgba[i * 4 + 2] = b;
      rgba[i * 4 + 3] = 255;
    }
    return rgba;
  };

  const gifBytes = encodeGif(
    [
      { rgba: makeSolid(255, 0, 0), delayMs: 200 },
      { rgba: makeSolid(0, 255, 0), delayMs: 350 },
      { rgba: makeSolid(0, 0, 255), delayMs: 500 },
    ],
    { width, height, loopCount: 0 },
  );

  assert.equal(String.fromCharCode(...gifBytes.subarray(0, 6)), "GIF89a");
  assert.equal(gifBytes[gifBytes.length - 1], 0x3b);

  const decoded = decodeGif(gifBytes);
  assert.equal(decoded.width, width);
  assert.equal(decoded.height, height);
  assert.equal(decoded.frames.length, 3);
  assert.equal(decoded.frames[0].delayMs, 200);
  assert.equal(decoded.frames[1].delayMs, 350);
  assert.equal(decoded.frames[2].delayMs, 500);

  // Frame 0 red, Frame 1 green, Frame 2 blue
  assert.deepEqual(Array.from(decoded.frames[0].rgba.subarray(0, 4)), [255, 0, 0, 255]);
  assert.deepEqual(Array.from(decoded.frames[1].rgba.subarray(0, 4)), [0, 255, 0, 255]);
  assert.deepEqual(Array.from(decoded.frames[2].rgba.subarray(0, 4)), [0, 0, 255, 255]);
});

test("GifCodec supports transparency and rejects invalid GIF streams", () => {
  const width = 2;
  const height = 2;
  const f1 = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 255, 255,
  ]);
  const f2 = new Uint8ClampedArray([
    0, 0, 0, 0, 0, 255, 0, 255,
    0, 0, 0, 0, 0, 0, 0, 0,
  ]);
  const gif = encodeGif(
    [
      { rgba: f1, delayMs: 100 },
      { rgba: f2, delayMs: 100 },
    ],
    { width, height, transparent: true },
  );
  const decoded = decodeGif(gif);
  assert.equal(decoded.frames.length, 2);
  // Pixel (0,0) in frame 1 is opaque red; pixel (1,0) is transparent (alpha 0)
  assert.equal(decoded.frames[0].rgba[3], 255);
  assert.equal(decoded.frames[0].rgba[7], 0);
  // Because disposal=2 restores background, frame 2 pixel (0,0) is transparent, (1,0) is green
  assert.equal(decoded.frames[1].rgba[3], 0);
  assert.deepEqual(Array.from(decoded.frames[1].rgba.subarray(4, 8)), [0, 255, 0, 255]);

  assert.throws(() => decodeGif(new Uint8Array([1, 2, 3])), /INVALID_GIF/);
  assert.throws(() => encodeGif([], { width: 4, height: 4 }), /NO_FRAMES/);
});

// ---------------------------------------------------------------------------
// 3. ZIP Explorer & Packager tests
// ---------------------------------------------------------------------------

test("ZipArchive creates, inspects, previews text/binary, and deduplicates filenames", async () => {
  const bytes = await createZipArchive(
    [
      { path: "readme.md", data: "Hello ZIP 中文" },
      { path: "readme.md", data: "Second copy" },
      { path: "assets/pixel.png", data: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]) },
      { path: "bin/raw.dat", data: new Uint8Array([0, 1, 2, 3, 255, 254]) },
    ],
    6,
  );

  const inspected = await inspectZipBuffer(bytes);
  assert.equal(inspected.stats.fileCount, 4);
  const paths = inspected.entries.filter((e) => !e.dir).map((e) => e.path);
  assert(paths.includes("readme.md"));
  assert(paths.includes("readme_2.md"));
  assert(paths.includes("assets/pixel.png"));
  assert(paths.includes("bin/raw.dat"));

  const readmeEntry = inspected.entries.find((e) => e.path === "readme.md");
  const textPreview = await readZipEntryPreview(inspected.zip, readmeEntry);
  assert.equal(textPreview.type, "text");
  assert.equal(textPreview.text, "Hello ZIP 中文");

  const imgEntry = inspected.entries.find((e) => e.path === "assets/pixel.png");
  const imgPreview = await readZipEntryPreview(inspected.zip, imgEntry);
  assert.equal(imgPreview.type, "image");
  assert.equal(imgPreview.mime, "image/png");

  const binEntry = inspected.entries.find((e) => e.path === "bin/raw.dat");
  const binPreview = await readZipEntryPreview(inspected.zip, binEntry);
  assert.equal(binPreview.type, "binary");

  assert.equal(classifyZipEntryKind("a/b/config.json", false), "text");
  assert.equal(classifyZipEntryKind("a/b/", true), "dir");
  assert.equal(sanitizeExtractFilename("dir/sub/bad:file?.txt"), "bad_file_.txt");
  assert.equal(formatZipBytes(1536), "1.5 KB");
  await assert.rejects(() => inspectZipBuffer(new Uint8Array(0)), /EMPTY_ARCHIVE/);
});

// ---------------------------------------------------------------------------
// 4. Chart Generator tests
// ---------------------------------------------------------------------------

test("ChartGenerator parses CSV, TSV, and JSON arrays and renders valid SVG for all chart types", () => {
  const csvParsed = parseChartInput(CHART_EXAMPLES.bar.csv);
  assert.equal(csvParsed.categories.length, 4);
  assert.equal(csvParsed.series.length, 3);

  const tsvParsed = parseChartInput("Item\tA\tB\nX\t10\t20\nY\t30\t40");
  assert.deepEqual(tsvParsed.categories, ["X", "Y"]);
  assert.deepEqual(tsvParsed.series[1].values, [20, 40]);

  const jsonParsed = parseChartInput(
    JSON.stringify([
      { month: "Jan", revenue: 120, cost: 70 },
      { month: "Feb", revenue: 160, cost: 85 },
    ]),
  );
  assert.deepEqual(jsonParsed.categories, ["Jan", "Feb"]);
  assert.equal(jsonParsed.series[0].name, "revenue");

  for (const type of ["bar", "line", "pie", "donut", "radar", "scatter"]) {
    const data = type === "scatter" ? parseChartInput(CHART_EXAMPLES.scatter.csv) : csvParsed;
    const model = buildChartModel(data, {
      type,
      palette: "vibrant",
      title: `Test <${type}>`,
      showLegend: true,
      showGrid: true,
      showValues: true,
      smooth: true,
      area: true,
      stacked: type === "bar",
    });
    const svg = renderChartSvgString(model);
    assert(svg.startsWith("<svg "));
    assert(svg.endsWith("</svg>"));
    assert(svg.includes("Test &lt;" + type + "&gt;"));
  }

  assert.throws(() => parseChartInput(""), /EMPTY_DATA/);
  assert.throws(() => parseChartInput("onlyheader"), /NEED_HEADER_AND_ROW/);
  assert.throws(() => parseChartInput("a,b\nx,notanumber"), /INVALID_NUMERIC_CELL/);
  assert.throws(() => parseChartInput("[1,2,3]"), /INVALID_JSON_ARRAY/);
});

// ---------------------------------------------------------------------------
// 5. Timer & Stopwatch tests
// ---------------------------------------------------------------------------

test("TimerStopwatch clamps durations, formats timestamps, and computes lap fastest/slowest", () => {
  assert.deepEqual(clampDurationParts({ hours: 105, minutes: 75, seconds: -5 }), {
    hours: 99,
    minutes: 59,
    seconds: 0,
    totalMs: (99 * 3600 + 59 * 60) * 1000,
  });

  assert.equal(formatCountdownMs(0), "00:00:00");
  assert.equal(formatCountdownMs(1), "00:00:01");
  assert.equal(formatCountdownMs(65_000), "00:01:05");
  assert.equal(formatCountdownMs(3661_000), "01:01:01");

  assert.equal(formatStopwatchMs(0), "00:00.00");
  assert.equal(formatStopwatchMs(12_340), "00:12.34");
  assert.equal(formatStopwatchMs(3_661_500), "01:01:01.50");

  const metrics = computeLapMetrics([
    { id: "3", index: 3, splitMs: 1800, totalMs: 6000 },
    { id: "2", index: 2, splitMs: 1200, totalMs: 4200 },
    { id: "1", index: 1, splitMs: 3000, totalMs: 3000 },
  ]);
  assert.equal(metrics.fastestId, "2");
  assert.equal(metrics.slowestId, "1");

  const csv = exportLapsCsv(metrics.items);
  assert(csv.includes("Lap,Split,Total,Split(ms),Total(ms)"));
  assert(csv.includes("2,00:01.20,00:04.20,1200,4200"));
});
