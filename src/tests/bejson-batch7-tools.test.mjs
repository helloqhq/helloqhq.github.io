import test from "node:test";
import assert from "node:assert/strict";

import {
  CSS_UNITS,
  buildQuickScaleTable,
  convertAllCssUnits,
  convertCssCodeUnits,
  fromPx,
  toPx,
} from "../src/lib/css-unit-converter.js";
import {
  SVG_TEMPLATES,
  buildSvgDataUris,
  convertSvgToReactJsx,
  extractSvgColors,
  formatSvgCode,
  inspectSvg,
  replaceSvgColor,
  sanitizeSvgCode,
  updateSvgDimensions,
} from "../src/lib/svg-editor.js";
import {
  CHINESE_COLORS,
  CURATED_SCHEMES,
  JAPANESE_COLORS,
  WEB_SAFE_COLORS,
  calculateWcagContrast,
  exportSchemeCssVariables,
  filterPaletteColors,
  findNearestColors,
} from "../src/lib/color-palettes.js";
import {
  HTTP_HEADERS,
  MIME_TYPES,
  detectMimeByFilename,
  filterHttpHeaders,
  filterMimeTypes,
} from "../src/lib/mime-type-lookup.js";
import {
  ROBOTS_PRESETS,
  evaluateRobotsUrl,
  generateRobotsTxt,
  parseRobotsTxt,
} from "../src/lib/robots-txt.js";
import { ALL_TOOLS, TOOL_BY_ID } from "../src/lib/catalog.js";

// ---------------------------------------------------------------------------
// 1. CSS Unit Converter tests
// ---------------------------------------------------------------------------

test("CssUnitConverter converts px/rem/em/vw/vh/rpx/pt accurately", () => {
  assert.equal(CSS_UNITS.length, 10);
  const ctx = { rootFontSize: 16, parentFontSize: 20, viewportWidth: 375, viewportHeight: 812, dpi: 96 };

  assert.equal(fromPx(32, "rem", ctx), 2);
  assert.equal(fromPx(30, "em", ctx), 1.5);
  assert.equal(toPx(2, "rem", ctx), 32);
  assert(Math.abs(fromPx(375, "vw", ctx) - 100) < 1e-12);
  assert(Math.abs(fromPx(375, "rpx", ctx) - 750) < 1e-12);
  assert(Math.abs(fromPx(96, "pt", ctx) - 72) < 1e-12);

  const all = convertAllCssUnits("16", "px", ctx, 4);
  assert.equal(all.empty, false);
  assert.equal(all.values.find((v) => v.id === "rem").cssText, "1rem");
  assert.equal(all.values.find((v) => v.id === "pt").cssText, "12pt");

  assert.throws(() => convertAllCssUnits("not-a-number", "px", ctx), /INVALID_NUMBER/);

  const scale = buildQuickScaleTable(ctx, 4);
  assert(scale.length >= 10);
  assert.equal(scale.find((r) => r.px === "16px").rem, "1rem");
});

test("CssUnitConverter batch CSS converter respects threshold, comments, strings and @media", () => {
  const sample = `/* 16px inside comment */
.box {
  width: 32px;
  border: 1px solid #ccc;
  margin: 0px 16px;
  content: "24px";
}
@media (min-width: 768px) {
  .box { padding: 48px; }
}`;

  const res = convertCssCodeUnits(sample, {
    fromUnit: "px",
    toUnit: "rem",
    precision: 4,
    ignoreThreshold: 1,
    skipMediaQueries: true,
    context: { rootFontSize: 16, viewportWidth: 375, viewportHeight: 812 },
  });

  assert.equal(res.replacedCount, 3); // 32px, 16px, 48px
  assert(res.output.includes("/* 16px inside comment */"));
  assert(res.output.includes('content: "24px";'));
  assert(res.output.includes("border: 1px solid #ccc;"));
  assert(res.output.includes("@media (min-width: 768px)"));
  assert(res.output.includes("width: 2rem;"));
  assert(res.output.includes("padding: 3rem;"));
});

// ---------------------------------------------------------------------------
// 2. SVG Editor & Preview tests
// ---------------------------------------------------------------------------

test("SvgEditor sanitizes XSS payloads and inspects dimensions/colors", () => {
  const dirty = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80" onload="alert(1)"><script>alert(2)</script><a xlink:href="javascript:alert(3)"><rect width="120" height="80" fill="#2563eb" onclick="evil()" /></a></svg>`;
  const clean = sanitizeSvgCode(dirty);
  assert(!/<script/i.test(clean));
  assert(!/onload=/i.test(clean));
  assert(!/onclick=/i.test(clean));
  assert(!/javascript:/i.test(clean));

  const info = inspectSvg(clean);
  assert.equal(info.valid, true);
  assert.equal(info.width, 120);
  assert.equal(info.height, 80);
  assert.equal(info.viewBox, "0 0 120 80");
  assert.deepEqual(info.colors, ["#2563EB"]);
});

test("SvgEditor replaces colors, updates dimensions, formats, builds Data URIs and React JSX", () => {
  const base = SVG_TEMPLATES[1].code;
  const colors = extractSvgColors(base);
  assert(colors.includes("#2563EB"));

  const recolored = replaceSvgColor(base, "#2563EB", "#EF4444");
  assert(recolored.includes("#EF4444"));
  assert(!recolored.includes("#2563EB"));

  const resized = updateSvgDimensions(recolored, { width: 64, height: 64 });
  assert.equal(inspectSvg(resized).width, 64);

  const formatted = formatSvgCode("<svg><g><rect width='10' height='10'/></g></svg>");
  assert(formatted.includes("  <g>"));
  assert(formatted.includes("    <rect"));

  const uris = buildSvgDataUris(resized);
  assert(uris.utf8.startsWith("data:image/svg+xml;charset=utf-8,"));
  assert(uris.base64.startsWith("data:image/svg+xml;base64,"));
  assert(uris.cssBackground.includes("background-image: url("));

  const jsx = convertSvgToReactJsx(base, "MonitorIcon");
  assert(jsx.includes("export function MonitorIcon(props)"));
  assert(jsx.includes("strokeWidth="));
  assert(jsx.includes("strokeLinecap="));
  assert(jsx.includes("{...props}"));
});

// ---------------------------------------------------------------------------
// 3. Traditional & Web Color Palettes + WCAG tests
// ---------------------------------------------------------------------------

test("ColorPalettes provides complete datasets, filtering, nearest matching and WCAG contrast", () => {
  assert(CHINESE_COLORS.length >= 90);
  assert(JAPANESE_COLORS.length >= 55);
  assert.equal(WEB_SAFE_COLORS.length, 216);
  assert(CURATED_SCHEMES.length >= 8);

  const filtered = filterPaletteColors(CHINESE_COLORS, { query: "朱砂" });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].hex, "#FF461F");

  const nearest = findNearestColors("#FF461F", CHINESE_COLORS, 3);
  assert.equal(nearest[0].name, "朱砂");
  assert.equal(nearest[0].distance, 0);

  const bw = calculateWcagContrast("#000000", "#FFFFFF");
  assert.equal(bw.ratio, 21);
  assert.equal(bw.normalAAA, true);

  const low = calculateWcagContrast("#777777", "#888888");
  assert.equal(low.normalAA, false);
  assert.equal(low.largeAA, false);

  const cssVars = exportSchemeCssVariables(CURATED_SCHEMES[0]);
  assert(cssVars.startsWith(":root {"));
  assert(cssVars.includes("--ocean-saas-1:"));
});

// ---------------------------------------------------------------------------
// 4. MIME Type & HTTP Headers Lookup tests
// ---------------------------------------------------------------------------

test("MimeTypeLookup detects filenames and filters MIME types and HTTP headers", () => {
  assert(MIME_TYPES.length >= 90);
  assert(HTTP_HEADERS.length >= 40);

  const wasm = detectMimeByFilename("assets/engine.wasm?v=2");
  assert.equal(wasm.matched, true);
  assert.equal(wasm.mime, "application/wasm");
  assert.equal(wasm.nginxLine, "application/wasm  wasm;");

  const json = detectMimeByFilename("config.json");
  assert.equal(json.contentTypeHeader, "Content-Type: application/json; charset=utf-8");

  const unknown = detectMimeByFilename("mystery.zzcustom");
  assert.equal(unknown.matched, false);
  assert.equal(unknown.mime, "application/octet-stream");

  const xlsxHits = filterMimeTypes({ query: ".xlsx" });
  assert.equal(xlsxHits.length, 1);
  assert(xlsxHits[0].mime.includes("spreadsheetml"));

  const corsHeaders = filterHttpHeaders({ group: "cors", direction: "response" });
  assert(corsHeaders.length >= 5);
  assert(corsHeaders.some((h) => h.name === "Access-Control-Allow-Origin"));
});

// ---------------------------------------------------------------------------
// 5. Robots.txt Generator & RFC 9309 Evaluator tests
// ---------------------------------------------------------------------------

test("RobotsTxt generates, parses with warnings, and evaluates RFC 9309 rules accurately", () => {
  const aiPresetText = generateRobotsTxt(ROBOTS_PRESETS.find((p) => p.id === "block-ai").config);
  assert(aiPresetText.includes("User-agent: GPTBot"));
  assert(aiPresetText.includes("Sitemap: https://example.com/sitemap.xml"));

  const gptCheck = evaluateRobotsUrl(aiPresetText, "GPTBot", "https://example.com/articles/1");
  assert.equal(gptCheck.allowed, false);

  const googlePublic = evaluateRobotsUrl(aiPresetText, "Googlebot", "https://example.com/articles/1");
  assert.equal(googlePublic.allowed, true);

  const googleAdmin = evaluateRobotsUrl(aiPresetText, "Googlebot", "https://example.com/admin/users");
  assert.equal(googleAdmin.allowed, false);

  // Longest-match & tie-break Allow > Disallow + wildcard & $ anchor
  const customRules = `
User-agent: *
Disallow: /private/
Allow: /private/public-page
Disallow: /*.pdf$
Allow: /docs/
Disallow: /docs/
`;
  assert.equal(evaluateRobotsUrl(customRules, "Bingbot", "/private/secret").allowed, false);
  assert.equal(evaluateRobotsUrl(customRules, "Bingbot", "/private/public-page").allowed, true);
  assert.equal(evaluateRobotsUrl(customRules, "Bingbot", "/files/manual.pdf").allowed, false);
  assert.equal(evaluateRobotsUrl(customRules, "Bingbot", "/files/manual.pdf.html").allowed, true);
  // Equal length tie: Allow: /docs/ beats Disallow: /docs/
  assert.equal(evaluateRobotsUrl(customRules, "Bingbot", "/docs/intro").allowed, true);

  // Parser warnings
  const bad = parseRobotsTxt("Disallow: /oops\nUser-agent: *\nSitemap: /relative.xml\nFoo: bar");
  assert(bad.warnings.some((w) => w.code === "RULE_BEFORE_USER_AGENT"));
  assert(bad.warnings.some((w) => w.code === "INVALID_SITEMAP_URL"));
  assert(bad.warnings.some((w) => w.code === "UNKNOWN_DIRECTIVE"));
});

// ---------------------------------------------------------------------------
// 6. Catalog integration check
// ---------------------------------------------------------------------------

test("All 5 batch-7 tools are registered in catalog with bilingual SEO metadata", () => {
  const expectedIds = [
    "css-unit-converter",
    "svg-editor",
    "color-palettes",
    "mime-type-lookup",
    "robots-txt-generator",
  ];
  for (const id of expectedIds) {
    const tool = TOOL_BY_ID[id];
    assert(tool, `Missing tool in catalog: ${id}`);
    assert(tool.seo?.zh?.metaTitle, `Missing zh metaTitle for ${id}`);
    assert(tool.seo?.en?.metaTitle, `Missing en metaTitle for ${id}`);
    for (const relId of tool.seo.zh.relatedToolIds) {
      assert(TOOL_BY_ID[relId], `Unknown relatedToolId ${relId} on ${id}`);
    }
  }
  assert.equal(ALL_TOOLS.length, 169);
});
