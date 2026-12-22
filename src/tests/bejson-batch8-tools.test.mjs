import test from "node:test";
import assert from "node:assert/strict";

import {
  batchConvertIpInt,
  convertIpOrInt,
  intToIpv4,
  intToIpv6Compressed,
  parseIpv4,
  parseIpv6,
} from "../src/lib/ip-int-converter.js";
import {
  convertBandwidth,
  estimateFileTransfer,
  estimateStreamBandwidth,
  estimateWebsiteBandwidth,
  formatDuration,
} from "../src/lib/bandwidth-calculator.js";
import {
  bytesToHex,
  createSampleTorrentBytes,
  decodeBencode,
  encodeBencode,
  parseTorrentBytes,
  sha1Bytes,
  sha256Bytes,
} from "../src/lib/torrent-magnet.js";
import {
  batchConvertDownloadUrls,
  convertAllDownloadUrls,
  decodeSpecialUrl,
  encodeFlashgetUrl,
  encodeQqdlUrl,
  encodeThunderUrl,
  parseEd2kInfo,
} from "../src/lib/thunder-url.js";
import {
  buildServerSnippets,
  generateHtpasswdEntry,
  hashApr1Md5,
  hashSha1Htpasswd,
  md5Bytes,
  verifyHtpasswdLine,
} from "../src/lib/htpasswd.js";
import {
  SAMPLE_JSON_FOR_PHP,
  SAMPLE_PHP_ARRAY,
  jsonToPhpArray,
  parsePhpArray,
  phpArrayToJson,
} from "../src/lib/json-php-array.js";
import {
  buildAsciiTable,
  buildHtmlTable,
  buildLatexTable,
  buildMarkdownTable,
  detectDelimiter,
  parseDelimitedText,
} from "../src/lib/csv-to-table.js";
import {
  SAMPLE_HTML_SNIPPET,
  convertHtmlToCode,
  convertJsToHtml,
} from "../src/lib/html-to-js.js";
import {
  computeLuhnDigit,
  exportSerialList,
  generateRandomCodes,
  generateSequentialSerials,
} from "../src/lib/serial-number.js";
import {
  EMOJI_LIST,
  applySkinTone,
  filterEmojis,
  inspectEmojiCode,
} from "../src/lib/emoji-picker.js";
import {
  MAGIC_SIGNATURES,
  detectFileSignature,
  filterMagicBytes,
  parseHexInput,
} from "../src/lib/file-magic-bytes.js";
import {
  calcActualDiskGiB,
  calcPartitionMB,
  planDiskPartitions,
} from "../src/lib/disk-partition.js";
import {
  calculateHealthMetrics,
  classifyBmi,
} from "../src/lib/health-calculator.js";
import {
  clampCornerRadii,
  computeCropRect,
  generateSquirclePoints,
} from "../src/lib/image-rounded-corners.js";
import {
  estimatePaperThreshold,
  extractSignaturePixels,
  findSignatureBounds,
} from "../src/lib/signature-extractor.js";
import { ALL_TOOLS, TOOL_BY_ID } from "../src/lib/catalog.js";

// 1. IP <-> Integer
test("IpIntConverter handles IPv4, IPv6, signed int32, hex, binary and batch mode", () => {
  assert.equal(parseIpv4("192.168.1.1").value, 3232235777n);
  assert.equal(intToIpv4(3232235777n), "192.168.1.1");

  const v4 = convertIpOrInt("192.168.1.1");
  assert.equal(v4.version, 4);
  assert.equal(v4.unsignedInt, "3232235777");
  assert.equal(v4.signedInt, "-1062731519");
  assert.equal(v4.hex, "0xC0A80101");
  assert.equal(v4.reversePtr, "1.1.168.192.in-addr.arpa");

  // Round-trip from negative signed int32 and hex
  assert.equal(convertIpOrInt("-1062731519").ip, "192.168.1.1");
  assert.equal(convertIpOrInt("0x7F000001").ip, "127.0.0.1");

  // IPv6
  const v6 = convertIpOrInt("2001:4860:4860::8888");
  assert.equal(v6.version, 6);
  assert.equal(v6.expanded, "2001:4860:4860:0000:0000:0000:0000:8888");
  assert.equal(intToIpv6Compressed(parseIpv6(v6.expanded).value), "2001:4860:4860::8888");
  assert.equal(convertIpOrInt(v6.unsignedInt).ip, "2001:4860:4860::8888");

  assert.throws(() => convertIpOrInt("999.999.999.999"), /INVALID_IP_OR_INT/);

  const batch = batchConvertIpInt("8.8.8.8\nbad-ip\n134744072");
  assert.equal(batch.length, 3);
  assert.equal(batch[0].unsignedInt, "134744072");
  assert.equal(batch[1].ok, false);
  assert.equal(batch[2].ip, "8.8.8.8");
});

// 2. Bandwidth Calculator
test("BandwidthCalculator converts speeds and estimates transfer & server traffic", () => {
  const conv = convertBandwidth(100, "Mbps", "decimal");
  assert.equal(conv.find((u) => u.id === "MB/s").value, 12.5);
  assert.equal(conv.find((u) => u.id === "Gbps").value, 0.1);

  const transfer = estimateFileTransfer({
    fileSize: 1,
    fileUnit: "GB",
    bandwidth: 100,
    bandwidthUnit: "Mbps",
    efficiencyPercent: 100,
    standard: "decimal",
  });
  assert.equal(transfer.seconds, 80);
  assert.equal(formatDuration(3661, "en"), "1h 1m 1s");

  const site = estimateWebsiteBandwidth({ dailyPv: 86400, avgPageKB: 128, peakFactor: 5, redundancy: 1 });
  assert(site.avgMbps > 1);
  assert(Math.abs(site.peakMbps - site.avgMbps * 5) < 1e-9);

  const stream = estimateStreamBandwidth({ concurrentViewers: 200, bitrateMbps: 5, hoursPerDay: 10 });
  assert.equal(stream.totalMbps, 1000);
  assert.equal(stream.totalGbps, 1);
});

// 3. Torrent to Magnet
test("TorrentToMagnet computes exact SHA-1/SHA-256 vectors and parses sample torrent", () => {
  // RFC 3174 / FIPS 180-4 test vectors for "abc"
  const abc = new TextEncoder().encode("abc");
  assert.equal(bytesToHex(sha1Bytes(abc)), "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal(
    bytesToHex(sha256Bytes(abc)),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );

  // Bencode round-trip
  const encoded = encodeBencode({ a: 42, b: ["hello", -7] });
  const decoded = decodeBencode(encoded).root;
  assert.equal(decoded.a, 42);
  assert.equal(new TextDecoder().decode(decoded.b[0]), "hello");
  assert.equal(decoded.b[1], -7);

  // Sample torrent parsing
  const sampleBytes = createSampleTorrentBytes();
  const parsed = parseTorrentBytes(sampleBytes);
  assert.equal(parsed.name, "OpenSource-Linux-ISO-Demo");
  assert.equal(parsed.infoHashHex.length, 40);
  assert.equal(parsed.infoHashBase32.length, 32);
  assert.equal(parsed.files.length, 3);
  assert.equal(parsed.trackers.length, 2);
  assert(parsed.magnetShort.startsWith(`magnet:?xt=urn:btih:${parsed.infoHashHex}`));
  assert(parsed.magnetFull.includes("dn=OpenSource-Linux-ISO-Demo"));
  assert(parsed.magnetFull.includes("tr=udp%3A%2F%2F"));
});

// 4. Thunder / FlashGet / QQDL URL Codec
test("ThunderUrl encodes, decodes all 3 schemes, handles Unicode and parses ed2k", () => {
  const raw = "https://example.com/中文测试/archive.zip";
  const thunder = encodeThunderUrl(raw);
  const flashget = encodeFlashgetUrl(raw);
  const qqdl = encodeQqdlUrl(raw);

  assert(thunder.startsWith("thunder://"));
  assert(flashget.startsWith("Flashget://"));
  assert(qqdl.startsWith("qqdl://"));

  assert.equal(decodeSpecialUrl(thunder).originalUrl, raw);
  assert.equal(decodeSpecialUrl(flashget).originalUrl, raw);
  assert.equal(decodeSpecialUrl(qqdl).originalUrl, raw);

  const all = convertAllDownloadUrls(thunder);
  assert.equal(all.detectedScheme, "thunder");
  assert.equal(all.originalUrl, raw);

  const ed2k = parseEd2kInfo("ed2k://|file|Linux%20ISO.iso|1048576|0123456789abcdef0123456789abcdef|/");
  assert.equal(ed2k.filename, "Linux ISO.iso");
  assert.equal(ed2k.sizeBytes, 1048576);

  const batch = batchConvertDownloadUrls(`${thunder}\n${qqdl}`, "raw");
  assert.equal(batch.every((b) => b.ok && b.output === raw), true);
});

// 5. htpasswd Generator & Verifier
test("Htpasswd generates and verifies APR1-MD5, Bcrypt, SHA-1 and SSHA accurately", () => {
  // RFC 1321 MD5 test vector for "abc"
  assert.equal(bytesToHex(md5Bytes(new TextEncoder().encode("abc"))), "900150983cd24fb0d6963f7d28e17f72");

  // Cross-checked against `openssl passwd -apr1 -salt 12345678 myPassword`
  const apr1 = hashApr1Md5("myPassword", "12345678");
  assert.equal(apr1, "$apr1$12345678$4GdAkRFE4EJOZKwlclo3v1");

  for (const algorithm of ["apr1", "bcrypt-2y", "sha1", "ssha", "plain"]) {
    const entry = generateHtpasswdEntry("alice", "s3cr3t!", { algorithm, bcryptRounds: 4 });
    assert(entry.line.startsWith("alice:"));
    assert.equal(verifyHtpasswdLine(entry.line, "s3cr3t!").valid, true);
    assert.equal(verifyHtpasswdLine(entry.line, "wrong-pw").valid, false);
  }

  assert.equal(hashSha1Htpasswd("abc"), "{SHA}qZk+NkcGgWq6PiVxeFDCbJzQ2J0=");
  const snippets = buildServerSnippets("Admin", "/etc/nginx/.htpasswd");
  assert(snippets.nginx.includes("auth_basic_user_file /etc/nginx/.htpasswd;"));
  assert(snippets.apache.includes("AuthUserFile /etc/nginx/.htpasswd"));
});

// 6. JSON <-> PHP Array
test("JsonPhpArray converts JSON to PHP arrays and parses PHP literals back to JSON", () => {
  const phpShort = jsonToPhpArray(SAMPLE_JSON_FOR_PHP, { syntax: "short", varName: "$cfg" });
  assert(phpShort.startsWith("$cfg = ["));
  assert(phpShort.includes("'service' => 'utool-api'"));

  const phpLong = jsonToPhpArray(SAMPLE_JSON_FOR_PHP, { syntax: "long", quoteStyle: "double", varName: "" });
  assert(phpLong.startsWith("array("));
  assert(phpLong.includes('"service" => "utool-api"'));

  const parsed = parsePhpArray(SAMPLE_PHP_ARRAY);
  assert.equal(parsed.service, "utool-api");
  assert.equal(parsed.version, 2);
  assert.equal(parsed.enabled, true);
  assert.deepEqual(parsed.tags, ["json", "php", "converter"]);
  assert.equal(parsed.database.prefix, null);

  const roundTripJson = phpArrayToJson(phpShort);
  assert.deepEqual(JSON.parse(roundTripJson), JSON.parse(SAMPLE_JSON_FOR_PHP));
});

// 7. CSV / TSV to HTML & Markdown Table
test("CsvToTable auto-detects delimiters and outputs HTML, Markdown, ASCII and LaTeX tables", () => {
  const tsv = "Name\tRole\tCity\nAlice\tEngineer\tShanghai\nBob\tDesigner\tBeijing";
  assert.equal(detectDelimiter(tsv), "\t");
  const parsed = parseDelimitedText(tsv, "auto");
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.columnCount, 3);

  const html = buildHtmlTable(parsed.rows, { firstRowHeader: true, includeStyles: true });
  assert(html.includes("<style>"));
  assert(html.includes("<thead>"));
  assert(html.includes("<th>Name</th>"));
  assert(html.includes("<td>Shanghai</td>"));

  const md = buildMarkdownTable(parsed.rows, { align: "center" });
  assert(md.includes("| :---: | :---: | :---: |"));

  const ascii = buildAsciiTable(parsed.rows);
  assert(ascii.includes("+="));
  assert(ascii.includes("Alice"));

  const latex = buildLatexTable(parsed.rows);
  assert(latex.includes("\\begin{tabular}"));
  assert(latex.includes("\\textbf{Name}"));
});

// 8. HTML <-> JS & Multi-language String Builder
test("HtmlToJs converts HTML to JS/PHP/Python/Java/Go/SQL and restores HTML", () => {
  const writeln = convertHtmlToCode(SAMPLE_HTML_SNIPPET, "js-writeln");
  assert(writeln.includes('document.writeln("<div class=\\"notice-card\\">");'));
  assert.equal(convertJsToHtml(writeln), SAMPLE_HTML_SNIPPET);

  const tpl = convertHtmlToCode(SAMPLE_HTML_SNIPPET, "js-template", { varName: "tpl" });
  assert(tpl.startsWith("const tpl = `"));
  assert.equal(convertJsToHtml(tpl), SAMPLE_HTML_SNIPPET);

  const sqlIn = convertHtmlToCode("1001\n 1002 \n\nO'Reilly", "sql-in", { trimLines: true, skipEmpty: true });
  assert.equal(sqlIn, "IN ('1001', '1002', 'O''Reilly')");

  const javaCode = convertHtmlToCode("hello\nworld", "java-sb", { varName: "sb" });
  assert(javaCode.includes("StringBuilder sb = new StringBuilder();"));
});

// 9. Serial Number & Promo Code Generator
test("SerialNumberGenerator builds sequential dated serials with Luhn and unique promo codes", () => {
  const fixedDate = new Date(2026, 11, 22, 9, 5);
  const seq = generateSequentialSerials({
    prefix: "ORD-{YYYY}{MM}{DD}-",
    start: 1,
    step: 2,
    padWidth: 4,
    count: 3,
    appendLuhn: true,
    date: fixedDate,
  });
  assert.equal(seq.length, 3);
  assert(seq[0].startsWith("ORD-20261222-0001"));
  assert.equal(seq[0].at(-1), computeLuhnDigit("ORD-20261222-0001"));

  const codes = generateRandomCodes({
    pattern: "XXXX-####",
    prefix: "VIP-",
    charsetId: "safeUpper",
    count: 50,
    unique: true,
  });
  assert.equal(codes.length, 50);
  assert.equal(new Set(codes).size, 50);
  assert(codes.every((c) => /^VIP-[2-9A-HJ-NP-Z]{4}-\d{4}$/.test(c)));

  const csv = exportSerialList(codes.slice(0, 2), "csv");
  assert(csv.startsWith("index,code\n1,"));
});

// 10. Emoji Picker
test("EmojiPicker filters by Chinese/English keywords, applies skin tones and inspects Unicode", () => {
  assert(EMOJI_LIST.length >= 200);
  const rockets = filterEmojis({ query: "火箭" });
  assert(rockets.some((e) => e.char === "🚀"));

  const thumbs = EMOJI_LIST.find((e) => e.char === "👍");
  const toned = applySkinTone(thumbs, "\u{1F3FD}");
  assert.equal(toned, "👍🏽");

  const info = inspectEmojiCode("🚀");
  assert.equal(info.unicode, "U+1F680");
  assert.equal(info.htmlHex, "&#x1F680;");
  assert.equal(info.jsEscape, "\\u{1F680}");
  assert.equal(info.utf8Hex, "F0 9F 9A 80");
});

// 11. File Magic Bytes Detector
test("FileMagicBytes detects real signatures, flags extension spoofing and searches database", () => {
  assert(MAGIC_SIGNATURES.length >= 45);
  const pngBytes = parseHexInput("89 50 4E 47 0D 0A 1A 0A 00 00 00 0D 49 48 44 52");
  const okPng = detectFileSignature(pngBytes, "photo.png");
  assert.equal(okPng.matched, true);
  assert.equal(okPng.primary.id, "png");
  assert.equal(okPng.extensionMismatch, false);

  const spoofed = detectFileSignature(pngBytes, "invoice.pdf");
  assert.equal(spoofed.primary.id, "png");
  assert.equal(spoofed.extensionMismatch, true);

  const wasm = detectFileSignature(parseHexInput("00 61 73 6D 01 00 00 00"), "mod.wasm");
  assert.equal(wasm.primary.id, "wasm");

  const hits = filterMagicBytes({ query: "sqlite" });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, "sqlite");
});

// 12. Disk Partition Calculator
test("DiskPartitionCalculator computes NTFS/FAT32 integer MB and plans multi-partition layouts", () => {
  // Known Windows integer partition standard values
  assert.equal(calcPartitionMB(100, "ntfs"), 102407);
  assert.equal(calcPartitionMB(100, "fat32"), 102796);
  assert.equal(calcPartitionMB(100, "exact"), 102400);

  const disk1TB = calcActualDiskGiB(1, "TB");
  assert(Math.abs(disk1TB.usableGiB - 931.32) < 0.05);

  const plan = planDiskPartitions({
    diskCapacity: 1,
    diskUnit: "TB",
    fsType: "ntfs",
    partitions: [
      { label: "C:", gb: 200 },
      { label: "D:", gb: 300 },
    ],
  });
  assert.equal(plan.exceeded, false);
  assert(plan.remainingGiB > 400);
});

// 13. Health Calculator (BMI / BMR / TDEE)
test("HealthCalculator computes China & WHO BMI, Mifflin/Harris BMR, TDEE and WHR", () => {
  assert.equal(classifyBmi(24.5, "china").code, "overweight");
  assert.equal(classifyBmi(24.5, "who").code, "normal");

  const metrics = calculateHealthMetrics({
    gender: "male",
    age: 30,
    heightCm: 175,
    weightKg: 70,
    activityId: "moderate",
    standard: "china",
    waistCm: 80,
    hipCm: 96,
  });
  assert.equal(metrics.bmi, 22.9);
  assert.equal(metrics.category.code, "normal");
  // Mifflin-St Jeor: 10*70 + 6.25*175 - 5*30 + 5 = 1648.75 -> 1649
  assert.equal(metrics.bmrMifflin, 1649);
  assert.equal(metrics.tdee, Math.round(1648.75 * 1.55));
  assert.equal(metrics.whr.highRisk, false);
});

// 14. Image Rounded Corners geometry
test("ImageRoundedCorners clamps overlapping radii, crops squares and builds squircle paths", () => {
  const clamped = clampCornerRadii(100, 100, { tl: 80, tr: 80, br: 80, bl: 80 });
  assert.deepEqual(clamped, { tl: 50, tr: 50, br: 50, bl: 50 });

  const crop = computeCropRect(800, 600, true);
  assert.deepEqual(crop, { sx: 100, sy: 0, sw: 600, sh: 600, outW: 600, outH: 600 });

  const pts = generateSquirclePoints(200, 200, 4.2, 64);
  assert.equal(pts.length, 64);
  assert(pts.every(([x, y]) => x >= -0.01 && x <= 200.01 && y >= -0.01 && y <= 200.01));
});

// 15. Signature Extractor
test("SignatureExtractor strips white paper background, recolors ink and auto-crops bounds", () => {
  const w = 10;
  const h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4);
  // Fill pure white paper
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 245;
    rgba[i + 1] = 244;
    rgba[i + 2] = 240;
    rgba[i + 3] = 255;
  }
  // Draw dark ink stroke at (4,4) and (5,5)
  for (const [x, y] of [[4, 4], [5, 5]]) {
    const idx = (y * w + x) * 4;
    rgba[idx] = 20;
    rgba[idx + 1] = 25;
    rgba[idx + 2] = 30;
    rgba[idx + 3] = 255;
  }

  const autoT = estimatePaperThreshold(rgba, w, h);
  assert(autoT >= 190 && autoT <= 230);

  const res = extractSignaturePixels(rgba, w, h, {
    threshold: 180,
    feather: 20,
    inkHex: "#1D4ED8",
    keepOriginalColor: false,
  });
  // Corner paper pixel should be fully transparent
  assert.equal(res.rgba[3], 0);
  // Ink pixel should be opaque and recolored to #1D4ED8 (29, 78, 216)
  const inkIdx = (4 * w + 4) * 4;
  assert.equal(res.rgba[inkIdx], 0x1d);
  assert.equal(res.rgba[inkIdx + 1], 0x4e);
  assert.equal(res.rgba[inkIdx + 2], 0xd8);
  assert.equal(res.rgba[inkIdx + 3], 255);

  const bounds = findSignatureBounds(res.rgba, w, h, 1);
  assert.equal(bounds.empty, false);
  assert.deepEqual({ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height }, { x: 3, y: 3, width: 4, height: 4 });
});

// 16. Catalog & Bilingual SEO Integration
test("All 15 batch-8 tools are registered in catalog with complete bilingual SEO and no FAQ schema", () => {
  const expectedIds = [
    "ip-int-converter",
    "bandwidth-calculator",
    "torrent-to-magnet",
    "thunder-url",
    "htpasswd-generator",
    "json-php-array",
    "csv-to-table",
    "html-to-js",
    "serial-number-generator",
    "emoji-picker",
    "file-magic-bytes",
    "disk-partition-calculator",
    "health-calculator",
    "image-rounded-corners",
    "signature-extractor",
  ];

  assert.equal(expectedIds.length, 15);
  for (const id of expectedIds) {
    const tool = TOOL_BY_ID[id];
    assert(tool, `Missing tool in catalog: ${id}`);
    assert(tool.seo?.zh?.metaTitle, `Missing zh metaTitle: ${id}`);
    assert(tool.seo?.en?.metaTitle, `Missing en metaTitle: ${id}`);
    assert.equal(tool.seo.zh.faqSchema, false, `Unexpected zh faqSchema: ${id}`);
    assert.equal(tool.seo.en.faqSchema, false, `Unexpected en faqSchema: ${id}`);
    for (const rel of tool.seo.zh.relatedToolIds) {
      assert(TOOL_BY_ID[rel], `Unknown relatedToolId ${rel} on ${id}`);
    }
    for (const rel of tool.seo.en.relatedToolIds) {
      assert(TOOL_BY_ID[rel], `Unknown relatedToolId ${rel} on ${id}`);
    }
  }
  assert.equal(ALL_TOOLS.length, 184);
});
