import assert from "node:assert/strict";
import iconv from "iconv-lite";
import JSZip from "jszip";
import {
  ENCODINGS,
  createTextDocument,
  updateTextDocument,
  readCompareFile,
  encodeTextDocument,
  buildCompareReport,
  serializeCompareSession,
  parseCompareSession,
} from "../src/lib/text-compare-files.js";

const fileOf = (bytes, name = "test.txt") => ({
  name,
  lastModified: 123,
  arrayBuffer: async () => Uint8Array.from(bytes).buffer,
});
const decoder = new TextDecoder();
let checks = 0;
function check(name, action) {
  return Promise.resolve()
    .then(action)
    .then(() => {
      checks += 1;
      console.log(`✓ ${name}`);
    });
}

await check(
  "mixed CRLF / CR / LF and terminal newline round trip without editing",
  async () => {
    const raw = "第一行\r\nsecond\r第三行\n\r\n";
    const bytes = new TextEncoder().encode(raw);
    const doc = await readCompareFile(fileOf(bytes));
    assert.equal(doc.text, "第一行\nsecond\n第三行\n\n");
    assert.deepEqual(doc.endings, ["\r\n", "\r", "\n", "\r\n"]);
    assert.deepEqual(await encodeTextDocument(doc), bytes);
  },
);
await check(
  "all offered encodings round trip representable characters and BOM",
  async () => {
    for (const { value: encoding } of ENCODINGS) {
      const text = ["gb18030", "gbk", "big5"].includes(encoding)
        ? "中文\r\nABC"
        : encoding.startsWith("utf")
          ? "中文 😀\r\nABC"
          : "café\r\nABC";
      const bom = encoding.startsWith("utf");
      const bytes = await encodeTextDocument(
        createTextDocument(text, { encoding, bom }),
      );
      const doc = await readCompareFile(fileOf(bytes), encoding);
      assert.equal(doc.text, text.replace(/\r\n/g, "\n"));
      assert.equal(doc.bom, bom);
      assert.deepEqual(await encodeTextDocument(doc), bytes);
    }
  },
);
await check(
  "auto decoding never silently substitutes malformed UTF-8",
  async () => {
    await assert.rejects(
      readCompareFile(fileOf([0xff, 0xfa])),
      /Invalid utf-8/,
    );
    const bytes = iconv.encode("你好", "gbk");
    const doc = await readCompareFile(fileOf(bytes), "gbk");
    assert.equal(doc.text, "你好");
    await assert.rejects(readCompareFile(fileOf([0x81]), "gbk"), /Invalid gbk/);
  },
);
await check(
  "encoding conversion blocks unmappable text and unpaired surrogates",
  async () => {
    await assert.rejects(
      encodeTextDocument(createTextDocument("😀 中文"), {
        encoding: "windows-1252",
      }),
      /cannot be represented/,
    );
    await assert.rejects(
      encodeTextDocument(createTextDocument("\ud800")),
      /cannot be represented/,
    );
    await assert.rejects(
      encodeTextDocument(createTextDocument("a"), {
        encoding: "gbk",
        bom: true,
      }),
      /BOM/,
    );
  },
);
await check(
  "editing preserves untouched mixed newline terminators",
  async () => {
    const original = createTextDocument("one\r\ntwo\rthree\nfour");
    const edited = updateTextDocument(original, "one\ntwo!\nthree\nfour", [
      { from: 7, to: 7, insert: "!" },
    ]);
    assert.deepEqual(edited.endings, ["\r\n", "\r", "\n"]);
    assert.equal(
      decoder.decode(await encodeTextDocument(edited)),
      "one\r\ntwo!\rthree\nfour",
    );
    const inserted = updateTextDocument(
      original,
      "one\nnew\ntwo\nthree\nfour",
      [{ from: 4, to: 4, insert: "new\n" }],
    );
    assert.equal(
      decoder.decode(await encodeTextDocument(inserted)),
      "one\r\nnew\r\ntwo\rthree\nfour",
    );
    const removed = updateTextDocument(original, "one\nthree\nfour", [
      { from: 4, to: 8, insert: "" },
    ]);
    assert.equal(
      decoder.decode(await encodeTextDocument(removed)),
      "one\r\nthree\nfour",
    );
    const multi = updateTextDocument(original, "1\ntwo\nthree\n4", [
      { from: 0, to: 3, insert: "1" },
      { from: 14, to: 18, insert: "4" },
    ]);
    assert.deepEqual(multi.endings, original.endings);
    assert.equal(
      decoder.decode(await encodeTextDocument(original, { ending: "CR" })),
      "one\rtwo\rthree\rfour",
    );
    assert.equal(
      decoder.decode(await encodeTextDocument(original, { ending: "crlf" })),
      "one\r\ntwo\r\nthree\r\nfour",
    );
    assert.throws(
      () =>
        updateTextDocument(original, "x", [{ from: 0, to: 1, insert: "x" }]),
      /do not produce/,
    );
  },
);
await check(
  "large newline insertion does not overflow the JavaScript argument stack",
  async () => {
    const old = createTextDocument("a\r\nb");
    const inserted = "x\n".repeat(100_001);
    const updated = updateTextDocument(old, `${inserted}${old.text}`, [
      { from: 0, to: 0, insert: inserted },
    ]);
    assert.equal(updated.endings.length, 100_002);
    assert.equal((await encodeTextDocument(updated)).length, 300_007);
  },
);
await check("binary and conflicting BOM inputs are rejected", async () => {
  await assert.rejects(
    readCompareFile(fileOf([1, 0, 2, 0, 0], "binary.dat")),
    /Binary|binary/,
  );
  await assert.rejects(
    readCompareFile(fileOf([0xff, 0xfe, 97, 0]), "utf-8"),
    /BOM/,
  );
  await assert.rejects(
    readCompareFile(fileOf([97], "old.doc")),
    /binary format/,
  );
});
await check("ZIP lists entries and opens selected entry locally", async () => {
  const zip = new JSZip();
  zip.file("folder/中文.txt", "甲\r\n乙");
  const file = fileOf(
    await zip.generateAsync({ type: "uint8array" }),
    "archive.zip",
  );
  const listing = await readCompareFile(file);
  assert.deepEqual(
    listing.entries.map((entry) => entry.name),
    ["folder/中文.txt"],
  );
  const doc = await readCompareFile(file, "auto", "folder/中文.txt");
  assert.equal(doc.text, "甲\n乙");
  assert.equal(doc.archiveName, "archive.zip");
  assert.equal(doc.endings[0], "\r\n");
  await assert.rejects(
    readCompareFile(file, "auto", "missing.txt"),
    /does not exist/,
  );
});
await check(
  "DOCX extracts text without treating document bytes as editable source",
  async () => {
    const zip = new JSZip();
    zip.file(
      "[Content_Types].xml",
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    );
    zip.file(
      "_rels/.rels",
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    );
    zip.file(
      "word/document.xml",
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>中文 document</w:t></w:r></w:p></w:body></w:document>',
    );
    const file = fileOf(
      await zip.generateAsync({ type: "uint8array" }),
      "sample.docx",
    );
    const doc = await readCompareFile(file);
    assert.equal(doc.extracted, true);
    assert.equal(doc.sourceFormat, "docx");
    assert(doc.text.includes("中文 document"));
    assert.equal(doc.originalBytes, undefined);
    assert.equal(decoder.decode(await encodeTextDocument(doc)), doc.text);
  },
);
await check(
  "session round trip preserves metadata, excludes native objects, and rejects corrupt data",
  async () => {
    const left = createTextDocument("甲\r\n乙", {
      name: "left.txt",
      format: "javascript",
      encoding: "utf-16le",
      bom: true,
      file: { not: "serialized" },
      handle: { not: "serialized" },
    });
    const right = createTextDocument("right\n", { name: "right.txt" });
    const json = serializeCompareSession({
      left,
      right,
      rules: { caseSensitive: false, futureRule: { mode: "valid" } },
      settings: { fontSize: 14, futureDisplay: true },
      formats: [{ name: "JS", mask: "*.js", syntax: "javascript", tabSize: 2 }],
      readOnly: { left: true, right: false },
      bookmarks: [{ side: "left", line: 1, number: 0 }],
      anchors: [{ left: 0, right: 0 }],
      isolated: [],
      ignored: [],
      name: "Session",
    });
    const session = parseCompareSession(json);
    assert.deepEqual(session.left.endings, ["\r\n"]);
    assert.equal(session.left.file, undefined);
    assert.equal(session.left.handle, undefined);
    assert.equal(session.left.encoding, "utf-16le");
    assert.equal(session.left.format, "javascript");
    assert.equal(session.formats[0].tabSize, 2);
    assert.equal(session.readOnly.left, true);
    assert.equal(session.rules.caseSensitive, false);
    assert.equal(session.rules.futureRule.mode, "valid");
    assert.equal(session.settings.futureDisplay, true);
    assert.throws(() => parseCompareSession("{"), /Invalid session JSON/);
    assert.throws(
      () => parseCompareSession(json.replace('"version":1', '"version":99')),
      /version/,
    );
    const corrupt = JSON.parse(json);
    corrupt.left.endings = [];
    assert.throws(() => parseCompareSession(corrupt), /line endings/);
    assert.throws(
      () =>
        parseCompareSession(
          json.replace('"rules":{', '"rules":{"__proto__":{},'),
        ),
      /Invalid session property/,
    );
  },
);
await check(
  "session import validates known fields and all nested list items before UI state changes",
  async () => {
    const base = JSON.parse(
      serializeCompareSession({
        left: createTextDocument("a\nb\nc"),
        right: createTextDocument("x\ny\nz"),
      }),
    );
    const badValues = [
      { formats: {} },
      { formats: [null] },
      { formats: [{ name: "X", mask: 42, syntax: "text", tabSize: 4 }] },
      {
        formats: [
          { name: "X", mask: "*.x", syntax: "unsupported", tabSize: 4 },
        ],
      },
      { formats: [{ name: "X", mask: "*.x", syntax: "text", tabSize: 0 }] },
      { readOnly: false },
      { readOnly: { left: true, right: "no" } },
      { rules: { algorithm: "fake" } },
      { rules: { caseSensitive: "false" } },
      { rules: { closeness: 1.1 } },
      { rules: { tabSize: 0 } },
      { rules: { skewTolerance: -1 } },
      { rules: { commentStyle: "other" } },
      { rules: { grammar: null } },
      { rules: { grammar: [null] } },
      { rules: { grammar: [{ pattern: "[" }] } },
      { rules: { grammar: [{ pattern: "x", flags: "gg" }] } },
      { rules: { grammar: [{ pattern: "x", important: 1 }] } },
      { rules: { unimportant: [{ pattern: true }] } },
      { rules: { unimportant: [{ pattern: "x", flags: "q" }] } },
      { rules: { replacements: [{ left: "x", right: null }] } },
      { rules: { replacements: [{ left: "x", right: "y", regex: "false" }] } },
      { rules: { replacements: [{ left: "[", right: "y", regex: true }] } },
      {
        rules: {
          replacements: [{ left: "x", right: "y", regex: false, flags: "q" }],
        },
      },
      { rules: { columns: [{ from: 0, to: 4 }] } },
      { rules: { columns: [{ from: 4, to: 2 }] } },
      { settings: { layout: "diagonal" } },
      { settings: { details: "binary" } },
      { settings: { filter: [] } },
      { settings: { wrap: 1 } },
      { settings: { tabSize: -1 } },
      { settings: { fontSize: 1000 } },
      { settings: { context: 0.5 } },
      { bookmarks: {} },
      { bookmarks: [null] },
      { bookmarks: [{ side: "center", line: 0, number: 0 }] },
      { bookmarks: [{ side: "left", line: 3, number: 0 }] },
      { bookmarks: [{ side: "left", line: 0, number: 10 }] },
      {
        bookmarks: [
          { side: "left", line: 0, number: 0 },
          { side: "right", line: 0, number: 0 },
        ],
      },
      { anchors: [{ left: 0, right: 3 }] },
      {
        anchors: [
          { left: 2, right: 0 },
          { left: 1, right: 1 },
        ],
      },
      {
        anchors: [
          { left: 0, right: 1 },
          { left: 1, right: 0 },
        ],
      },
      { isolated: [{ side: "left", from: 1, to: 0 }] },
      { ignored: [{ side: "right", from: 0, to: 3 }] },
      { isolated: "bad" },
      { ignored: [null] },
    ];
    for (const fields of badValues)
      assert.throws(
        () => parseCompareSession({ ...base, ...fields }),
        /Invalid session/,
        JSON.stringify(fields),
      );
    const empty = JSON.parse(
      serializeCompareSession({
        left: createTextDocument(""),
        right: createTextDocument(""),
      }),
    );
    assert.throws(
      () => parseCompareSession({ ...empty, anchors: [{ left: 0, right: 0 }] }),
      /Invalid session/,
    );
    assert.throws(
      () => parseCompareSession({ ...base, left: { ...base.left, format: 2 } }),
      /Invalid session/,
    );
    assert.throws(
      () =>
        serializeCompareSession({
          left: createTextDocument("a", { format: false }),
          right: createTextDocument("b"),
        }),
      /Invalid session/,
    );
    const valid = parseCompareSession({
      ...base,
      rules: {
        algorithm: "patience",
        grammar: [
          {
            name: "comments",
            pattern: "\\/\\/.*",
            flags: "gm",
            important: false,
          },
        ],
        unimportant: [{ pattern: " ", flags: "g" }],
        replacements: [{ left: "old", right: "new", regex: false, flags: "g" }],
        columns: [{ from: 1, to: 80, important: true }],
      },
      settings: { layout: "vertical", details: "hex", filter: "differences" },
      anchors: [
        { left: 0, right: 0 },
        { left: 2, right: 2 },
      ],
      bookmarks: [{ side: "right", line: 2, number: 9 }],
      ignored: [{ side: "left", from: 0, to: 2 }],
    });
    assert.equal(valid.anchors[1].left, 2);
    assert.equal(valid.bookmarks[0].line, 2);
  },
);
await check(
  "reports escape user HTML and patch keeps real ignored edits",
  async () => {
    const left = createTextDocument("<script>alert(1)</script>\nkeep", {
      name: "<img src=x>",
    });
    const right = createTextDocument("other\nkeep", {
      name: "right\nname.txt",
    });
    const result = {
      rows: [
        { left: 0, right: 0, status: "important" },
        { left: 1, right: 1, status: "same" },
      ],
    };
    const html = buildCompareReport({
      left,
      right,
      result,
      rules: { pattern: "</pre><script>x</script>" },
    });
    assert(!html.includes("<script>"));
    assert(!html.includes("<img src=x>"));
    assert(html.includes("&lt;script&gt;"));
    assert(html.includes("Content-Security-Policy"));
    assert(html.includes(".minor{background:#eaf2ff}"));
    const patch = buildCompareReport({ left, right, result }, "patch");
    assert(patch.includes("@@ -1,2 +1,2 @@"));
    assert(patch.includes("\\ No newline at end of file"));
    assert(patch.includes("+++ b/right name.txt"));
    const emptyPatch = buildCompareReport(
      {
        left: createTextDocument(""),
        right: createTextDocument("a\n"),
        result: { rows: [] },
      },
      "patch",
    );
    assert(emptyPatch.includes("@@ -0,0 +1,1 @@"));
    assert.equal(
      buildCompareReport({ left, right: left, result }, "patch"),
      "",
    );
  },
);
console.log(`\n${checks} file, encoding, session and report checks passed.`);
