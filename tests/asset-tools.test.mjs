import test from "node:test";
import assert from "node:assert/strict";
import { BARCODE_EXAMPLES, barcodeValue, barcodeOptions, renderBarcode } from "../src/lib/barcode.js";
import { ICO_SIZES, createIco, iconLayout, rasterType } from "../src/lib/ico.js";
import { SVG_LIMIT, optimizeSvg, svgError } from "../src/lib/svg-optimize.js";
import { ALL_TOOLS } from "../src/lib/catalog.js";

const settings = { format: "CODE128", width: "2", height: "100", fontSize: "18", displayValue: true };
const svg = (body, attributes = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" ${attributes}>${body}</svg>`;

test("all barcode types generate nonempty binary encodings", () => {
  for (const [format, input] of Object.entries(BARCODE_EXAMPLES)) {
    const target = {};
    assert.equal(renderBarcode(target, input, { ...settings, format }), input);
    assert.ok(target.encodings.length);
    assert.ok(target.encodings.some((entry) => entry.data.includes("1")));
    for (const entry of target.encodings) assert.match(entry.data, /^[01]+$/);
  }
});

test("EAN and UPC complete checksums, validate full values and retain leading zeros", () => {
  for (const [input, format, output] of [
    ["690123456789", "EAN13", "6901234567892"],
    ["400638133393", "EAN13", "4006381333931"],
    ["01234567890", "UPC", "012345678905"],
    ["00000000000", "UPC", "000000000000"],
  ]) {
    assert.equal(barcodeValue(input, format), output);
    assert.equal(barcodeValue(output, format), output);
    assert.throws(() => barcodeValue(output.slice(0, -1) + ((+output.at(-1) + 1) % 10), format), /CHECKSUM/);
  }
});

test("barcode validation rejects invalid values and keeps meaningful whitespace", () => {
  for (const [input, format, code] of [
    ["", "CODE128", "EMPTY"], ["a".repeat(129), "CODE128", "LENGTH"],
    ["你好", "CODE128", "ASCII"], ["abc\n", "CODE128", "ASCII"],
    ["abc", "CODE39", "CODE39"], ["*ABC*", "CODE39", "CODE39"],
    ["123", "EAN13", "EAN13"], ["1234567890x", "UPC", "UPC"],
    ["x", "QR", "FORMAT"],
  ]) assert.throws(() => barcodeValue(input, format), new RegExp(code));
  assert.equal(barcodeValue("  A ", "CODE128"), "  A ");
  assert.equal(barcodeValue("ABC 123-.$/+%", "CODE39"), "ABC 123-.$/+%");
});

test("barcode dimensions are bounded integers and retain twelve-module quiet zones", () => {
  for (const [key, values] of Object.entries({ width: ["", 0, 5, 1.5], height: [29, 201, NaN], fontSize: [11, 29, Infinity] })) {
    for (const value of values) assert.throws(() => barcodeOptions({ ...settings, [key]: value }), /SIZE/);
  }
  assert.equal(barcodeOptions(settings).margin, 24);
  assert.equal(barcodeOptions({ ...settings, width: 4 }).margin, 48);
});

test("ICO image placement preserves aspect ratio for contain and cover", () => {
  assert.deepEqual(iconLayout(200, 100, 32, "contain"), { x: 0, y: 8, width: 32, height: 16 });
  assert.deepEqual(iconLayout(200, 100, 32, "cover"), { x: -16, y: 0, width: 64, height: 32 });
  assert.deepEqual(iconLayout(100, 200, 32, "cover"), { x: 0, y: -16, width: 32, height: 64 });
  for (const args of [[0, 10, 16, "contain"], [10, 10, 16, "stretch"], [Infinity, 1, 16, "cover"]]) assert.throws(() => iconLayout(...args), /INVALID_SIZE/);
});

test("raster detection checks file signatures, not filename extensions", () => {
  assert.equal(rasterType(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])), "image/png");
  assert.equal(rasterType(Uint8Array.from([255, 216, 255, 0])), "image/jpeg");
  assert.equal(rasterType(new TextEncoder().encode("RIFF1234WEBP")), "image/webp");
  for (const value of ["<svg/>", "GIF89a", "RIFF1234WAVE", ""]) assert.equal(rasterType(new TextEncoder().encode(value)), "");
});

test("ICO packs all dimensions with valid little-endian directory offsets", () => {
  const images = ICO_SIZES.map((size) => ({ size, png: Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, size & 255]) }));
  const output = createIco(images);
  const view = new DataView(output.buffer);
  assert.equal(view.getUint16(0, true), 0);
  assert.equal(view.getUint16(2, true), 1);
  assert.equal(view.getUint16(4, true), 6);
  let expectedOffset = 6 + 6 * 16;
  images.forEach(({ size, png }, i) => {
    const entry = 6 + i * 16;
    assert.equal(view.getUint8(entry), size === 256 ? 0 : size);
    assert.equal(view.getUint8(entry + 1), size === 256 ? 0 : size);
    assert.equal(view.getUint16(entry + 4, true), 1);
    assert.equal(view.getUint16(entry + 6, true), 32);
    assert.equal(view.getUint32(entry + 8, true), png.length);
    assert.equal(view.getUint32(entry + 12, true), expectedOffset);
    assert.deepEqual(output.slice(expectedOffset, expectedOffset + png.length), png);
    expectedOffset += png.length;
  });
  assert.equal(output.length, expectedOffset);
  for (const invalid of [[], [images[0], images[0]], [{ ...images[0], size: 24 }], [{ size: 16, png: new Uint8Array() }]]) assert.throws(() => createIco(invalid), /INVALID_IMAGES/);
});

test("SVG optimization retains IDs, viewBox, accessibility text and local gradients", () => {
  const input = svg(`\n<title>图标</title><desc>Accessible description</desc><!-- remove -->
    <defs><linearGradient id="paint"><stop offset="0" stop-color="#ffffff"/></linearGradient></defs>
    <path id="shape" fill="url(#paint)" d="M 0.0000 0.0000 L 100.0000 100.0000"/>
    <use href="#shape"/>`);
  const result = optimizeSvg(input);
  for (const text of ['viewBox="0 0 100 100"', '<title>图标</title>', '<desc>Accessible description</desc>', 'id="shape"', 'id="paint"', 'url(#paint)', 'href="#shape"']) assert.ok(result.output.includes(text), text);
  assert.ok(!result.output.includes("<!--"));
  assert.ok(result.saved > 0);
  assert.equal(result.before, Buffer.byteLength(input));
  assert.equal(result.after, Buffer.byteLength(result.output));
  assert.equal(result.saved, result.before - result.after);
});

test("static SVG accepts local CSS, CDATA, XML declarations and escaped text", () => {
  const input = '<?xml version="1.0"?>' + svg('<style><![CDATA[.a { fill: url("#paint"); stroke: red }]]></style><text>&lt;script&gt;</text><rect style="fill: #ffffff" width="20" height="20"/>');
  assert.ok(optimizeSvg(input).output.includes("&lt;script&gt;"));
  const a = optimizeSvg(svg('<circle cx="1.123456" cy="2.234567" r="1.345678"/>'), 2);
  const b = optimizeSvg(svg('<circle cx="1.123456" cy="2.234567" r="1.345678"/>'), 6);
  assert.notEqual(a.output, b.output);
});

test("SVG rejects active content, external references and embedded resources", () => {
  const active = ['<script>alert(1)</script>', '<foreignObject/>', '<animate/>', '<animateTransform/>', '<set/>', '<rect onclick="alert(1)"/>', '<style>path{animation:spin 1s}</style>'];
  for (const body of active) assert.throws(() => optimizeSvg(svg(body)), /SVG_ACTIVE/);
  for (const body of [
    '<image href="https://example.invalid/a.png"/>', '<image href="data:image/png;base64,AA=="/>',
    '<use href="other.svg#x"/>', '<a href="javascript:alert(1)">x</a>',
    '<rect fill="url(https://example.invalid/a.svg#x)"/>',
    '<style>@import "https://example.invalid/a.css";</style>',
    '<style>rect{fill:u\\72l(https://example.invalid/a)}</style>',
    '<rect style="fill: url(/*x*/https://example.invalid/a)"/>',
    '<style>rect{background:image-set("https://example.invalid/a.png" 1x)}</style>',
  ]) assert.throws(() => optimizeSvg(svg(body)), /SVG_EXTERNAL/);
  assert.throws(() => optimizeSvg('<?xml-stylesheet href="other.css"?>' + svg("")), /SVG_ACTIVE/);
  assert.throws(() => optimizeSvg(svg("", 'xml:base="https://example.invalid/"')), /SVG_EXTERNAL/);
});

test("SVG rejects invalid documents and bounds work before output", () => {
  for (const input of ["", " \n"]) assert.throws(() => optimizeSvg(input), /EMPTY_INPUT/);
  assert.throws(() => optimizeSvg("x".repeat(SVG_LIMIT + 1)), /SVG_LIMIT/);
  assert.throws(() => optimizeSvg(svg('<g/>'.repeat(10000))), /SVG_COMPLEX/);
  for (const input of ['<svg/>', '<html/>', '<!DOCTYPE svg>' + svg(""), svg('<rect>')]) assert.throws(() => optimizeSvg(input));
  for (const precision of [1, 7, 3.5, NaN]) assert.throws(() => optimizeSvg(svg(""), precision), /SVG_PRECISION/);
  assert.equal(svgError(new Error("TIMEOUT"), "en"), "TIMEOUT");
  assert.match(svgError(new Error("secret source text"), "en"), /^Invalid SVG/);
});

test("three independent tools have bilingual SEO without FAQ schema or broken related links", () => {
  const ids = new Set(ALL_TOOLS.map((tool) => tool.id));
  for (const id of ["barcode-generator", "ico-generator", "svg-optimizer"]) {
    const tool = ALL_TOOLS.find((entry) => entry.id === id);
    assert.equal(tool.rendererId, id);
    for (const language of ["zh", "en"]) {
      assert.ok(tool.seo[language].metaTitle);
      assert.ok(tool.seo[language].intro.length);
      assert.equal(tool.seo[language].faqSchema, false);
      for (const related of tool.seo[language].relatedToolIds) assert.ok(ids.has(related), related);
    }
  }
});
