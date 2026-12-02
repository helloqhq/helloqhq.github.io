import assert from "node:assert/strict";
import JSZip from "jszip";
import {
  createFolderSource,
  createSampleSources,
  createSubSource,
  createVirtualEntry,
  expandZipEntry,
  loadFromZipFile,
} from "../src/lib/folder-compare-model.js";
import {
  buildComparisonTree,
  collectFilePairNodes,
  DEFAULT_COMPARE_SETTINGS,
  flattenVisibleRows,
} from "../src/lib/folder-compare-engine.js";
import {
  compareContentPair,
  computeBytesCrc32,
} from "../src/lib/folder-compare-content.js";
import {
  buildSyncPlan,
  executeSyncPlan,
  exportSourceAsZip,
} from "../src/lib/folder-compare-sync.js";
import {
  buildFolderCompareReport,
  parseFolderSnapshot,
  serializeFolderSnapshot,
} from "../src/lib/folder-compare-io.js";

function makeTextFileEntry(relPath, content, lastModified = 1700000000000) {
  const bytes = new TextEncoder().encode(content);
  return createVirtualEntry({
    relPath,
    kind: "file",
    size: bytes.byteLength,
    lastModified,
    getBytes: async () => bytes,
  });
}

function makeSource(rootName, entriesList) {
  const entries = new Map();
  for (const e of entriesList) {
    entries.set(e.relPath, e);
  }
  return createFolderSource({
    label: rootName,
    rootName,
    sourceType: "sample",
    writable: false,
    entries,
  });
}

async function runTests() {
  // 1. Quick metadata comparison: timestamp tolerance, DST, timezone, case, Unicode NFC/NFD
  {
    const base = 1700000000000;
    const nfcName = "测试文档.txt".normalize("NFC");
    const nfdName = "测试文档.txt".normalize("NFD");

    const left = makeSource("L", [
      makeTextFileEntry("tol.txt", "abc", base),
      makeTextFileEntry("dst.txt", "abc", base),
      makeTextFileEntry("tz.txt", "abc", base),
      makeTextFileEntry("Case.txt", "abc", base),
      makeTextFileEntry(nfcName, "abc", base),
    ]);
    const right = makeSource("R", [
      makeTextFileEntry("tol.txt", "abc", base + 1500), // 1.5s <= 2s tolerance
      makeTextFileEntry("dst.txt", "abc", base + 3600 * 1000), // 1h DST diff
      makeTextFileEntry("tz.txt", "abc", base + 8 * 3600 * 1000), // 8h TZ diff
      makeTextFileEntry("case.txt", "abc", base),
      makeTextFileEntry(nfdName, "abc", base),
    ]);

    const res1 = buildComparisonTree(left, right, {
      ...DEFAULT_COMPARE_SETTINGS,
      ignoreDst: true,
      ignoreTimezone: true,
      compareCase: true,
      unicodeNormalize: true,
    });

    const byPath = new Map(res1.roots.map((n) => [n.displayName, n]));
    assert.equal(byPath.get("tol.txt").status, "same");
    assert.equal(byPath.get("dst.txt").status, "same");
    assert.equal(byPath.get("tz.txt").status, "same");
    assert.equal(byPath.get("Case.txt").status, "different");
    assert.ok(byPath.get("Case.txt").reasons.includes("case"));
    assert.equal(byPath.get(nfcName).status, "same");
  }

  // 2. Name filters, attribute filters, suppressFilters, and flatten view
  {
    const base = 1700000000000;
    const left = makeSource("L", [
      createVirtualEntry({ relPath: "src", kind: "dir" }),
      createVirtualEntry({ relPath: "node_modules", kind: "dir" }),
      makeTextFileEntry("src/index.ts", "console.log(1)", base),
      makeTextFileEntry("src/debug.log", "log", base),
      makeTextFileEntry("node_modules/pkg.js", "module", base),
      makeTextFileEntry(".DS_Store", "mac", base),
    ]);
    const right = makeSource("R", [
      createVirtualEntry({ relPath: "src", kind: "dir" }),
      createVirtualEntry({ relPath: "node_modules", kind: "dir" }),
      makeTextFileEntry("src/index.ts", "console.log(2)", base + 5000),
      makeTextFileEntry("src/debug.log", "log", base),
      makeTextFileEntry("node_modules/pkg.js", "module", base),
    ]);

    const filtered = buildComparisonTree(left, right, {
      ...DEFAULT_COMPARE_SETTINGS,
      nameFilterText: "-node_modules/;-*.log",
      excludeSystemFiles: true,
      viewMode: "flatten",
    });

    assert.equal(filtered.roots.length, 1);
    assert.equal(filtered.roots[0].relPath, "src/index.ts");
    assert.equal(filtered.roots[0].status, "different");

    // Suppress filters should bring back hidden items flagged as suppressed
    const suppressed = buildComparisonTree(left, right, {
      ...DEFAULT_COMPARE_SETTINGS,
      nameFilterText: "-node_modules/;-*.log",
      excludeSystemFiles: true,
      suppressFilters: true,
      viewMode: "flatten",
    });
    assert.equal(suppressed.roots.length, 4);
    assert.ok(suppressed.roots.some((n) => n.relPath === ".DS_Store" && n.suppressed));
    assert.ok(suppressed.roots.some((n) => n.relPath === "node_modules/pkg.js" && n.suppressed));
  }

  // 3. Content comparison: CRC32, binary, rule-based text compare & overrideQuickTests
  {
    const aBytes = new TextEncoder().encode("line1\n  line2\n");
    const bBytes = new TextEncoder().encode("line1\r\nline2\r\n");
    const cBytes = new TextEncoder().encode("line1\nline3\n");

    const crcA = computeBytesCrc32(aBytes);
    const crcB = computeBytesCrc32(bBytes);
    assert.notEqual(crcA, crcB);

    const crcSame = await compareContentPair({
      leftInput: aBytes,
      rightInput: aBytes,
      method: "crc32",
    });
    assert.equal(crcSame.status, "same");
    assert.equal(crcSame.leftCrc, crcA);

    const binDiff = await compareContentPair({
      leftInput: new Uint8Array([1, 2, 3, 4]),
      rightInput: new Uint8Array([1, 2, 9, 4]),
      method: "binary",
    });
    assert.equal(binDiff.status, "different");
    assert.equal(binDiff.firstDiffOffset, 2);

    const rulesMinor = await compareContentPair({
      leftInput: aBytes,
      rightInput: bBytes,
      method: "rules",
      textRules: { ignoreWhitespace: true, ignoreLineEndings: true },
    });
    assert.equal(rulesMinor.status, "minor");

    const rulesDiff = await compareContentPair({
      leftInput: aBytes,
      rightInput: cBytes,
      method: "rules",
      textRules: { ignoreWhitespace: true, ignoreLineEndings: true },
    });
    assert.equal(rulesDiff.status, "different");

    // Override quick timestamp diff when content matches
    const base = 1700000000000;
    const left = makeSource("L", [makeTextFileEntry("a.txt", "hello", base)]);
    const right = makeSource("R", [makeTextFileEntry("a.txt", "hello", base + 99999)]);
    const tree1 = buildComparisonTree(left, right, DEFAULT_COMPARE_SETTINGS, null);
    assert.equal(tree1.roots[0].status, "different");

    const contentMap = new Map([[tree1.roots[0].key, { method: "crc32", status: "same", leftCrc: "3610A686", rightCrc: "3610A686" }]]);
    const tree2 = buildComparisonTree(
      left,
      right,
      { ...DEFAULT_COMPARE_SETTINGS, overrideQuickTests: true },
      contentMap,
    );
    assert.equal(tree2.roots[0].status, "same");
  }

  // 4. Manual alignment override & cross-extension alignment
  {
    const base = 1700000000000;
    const left = makeSource("L", [
      makeTextFileEntry("config.dev.json", '{"a":1}', base),
      makeTextFileEntry("logo.png", "png", base),
    ]);
    const right = makeSource("R", [
      makeTextFileEntry("config.prod.json", '{"a":1}', base),
      makeTextFileEntry("logo.webp", "webp", base),
    ]);
    const tree = buildComparisonTree(left, right, {
      ...DEFAULT_COMPARE_SETTINGS,
      ignoreExtensionAlign: true,
      alignmentOverrides: [
        { leftPath: "config.dev.json", rightPath: "config.prod.json" },
      ],
    });
    const manualNode = tree.roots.find((n) => n.manualAligned);
    assert.ok(manualNode);
    assert.equal(manualNode.left.relPath, "config.dev.json");
    assert.equal(manualNode.right.relPath, "config.prod.json");
    assert.equal(manualNode.status, "same");

    const extNode = tree.roots.find((n) => n.left?.relPath === "logo.png");
    assert.ok(extNode);
    assert.equal(extNode.right.relPath, "logo.webp");
  }

  // 5. Sync planning & virtual execution + ZIP round-trip
  {
    const { left, right } = createSampleSources("en");
    const tree = buildComparisonTree(left, right, DEFAULT_COMPARE_SETTINGS);

    const updateRightPlan = buildSyncPlan(tree.roots, null, "update-right");
    assert.ok(updateRightPlan.copyCount > 0);
    assert.equal(updateRightPlan.deleteCount, 0);

    const mirrorRightPlan = buildSyncPlan(tree.roots, null, "mirror-right");
    assert.ok(mirrorRightPlan.deleteCount > 0); // docs/changelog.md on right

    const res = await executeSyncPlan(mirrorRightPlan, left, right);
    assert.equal(res.failures.length, 0);
    assert.equal(res.rightSource.dirtyVirtual, true);

    const postTree = buildComparisonTree(
      res.leftSource,
      res.rightSource,
      DEFAULT_COMPARE_SETTINGS,
    );
    assert.equal(postTree.stats.diffCount, 0);
    assert.equal(postTree.stats.leftOrphanCount, 0);
    assert.equal(postTree.stats.rightOrphanCount, 0);

    // Export virtual right side to ZIP and reload via loadFromZipFile
    const zipBlob = await exportSourceAsZip(res.rightSource);
    const loadedZipSource = await loadFromZipFile(
      new File([zipBlob], "synced.zip"),
    );
    assert.ok(loadedZipSource.entries.has("src/app.js"));
    assert.equal(loadedZipSource.entries.has("docs/changelog.md"), false);
  }

  // 6. Nested ZIP expansion & createSubSource
  {
    const innerZip = new JSZip();
    innerZip.file("nested/hello.txt", "world");
    const innerBytes = await innerZip.generateAsync({ type: "uint8array" });

    const left = makeSource("L", [
      createVirtualEntry({ relPath: "sub", kind: "dir" }),
      makeTextFileEntry("sub/file.txt", "123"),
      createVirtualEntry({
        relPath: "bundle.zip",
        kind: "file",
        size: innerBytes.byteLength,
        getBytes: async () => innerBytes,
      }),
    ]);

    const expanded = await expandZipEntry(left, "bundle.zip");
    assert.equal(expanded.entries.get("bundle.zip").kind, "dir");
    assert.ok(expanded.entries.has("bundle.zip/nested/hello.txt"));

    const sub = createSubSource(left, "sub");
    assert.ok(sub.entries.has("file.txt"));
    assert.equal(sub.entries.has("bundle.zip"), false);
  }

  // 7. Snapshot round-trip & malformed rejection + Report generation (XSS & CSV safety)
  {
    const left = makeSource("L", [
      makeTextFileEntry('bad<script>alert(1)<script>.txt', "hello"),
      makeTextFileEntry("=SUM(A1).csv", "1,2"),
    ]);
    const right = makeSource("R", []);
    const crcMap = new Map([["=SUM(A1).csv", "DEADBEEF"]]);
    const snapJson = serializeFolderSnapshot(left, crcMap);
    const parsed = parseFolderSnapshot(snapJson);
    assert.equal(parsed.entries.get("=SUM(A1).csv").crc32, "DEADBEEF");
    assert.equal(parsed.entries.get("=SUM(A1).csv").snapshotOnly, true);

    assert.throws(() => parseFolderSnapshot("{broken"), /malformed JSON/i);
    assert.throws(
      () => parseFolderSnapshot(JSON.stringify({ format: "other", entries: [] })),
      /Unsupported snapshot/i,
    );
    assert.throws(
      () =>
        parseFolderSnapshot(
          JSON.stringify({
            format: "utool-folder-snapshot",
            entries: [{ relPath: "../escape.txt", kind: "file" }],
          }),
        ),
      /Invalid entry path/i,
    );

    const tree = buildComparisonTree(left, right, DEFAULT_COMPARE_SETTINGS);
    const { rows } = flattenVisibleRows(tree.roots, new Set());
    const htmlReport = buildFolderCompareReport(rows, tree.stats, {
      format: "html",
      language: "en",
    });
    assert.ok(!htmlReport.includes("<script>alert(1)"));
    assert.ok(htmlReport.includes("&lt;script&gt;alert(1)&lt;script&gt;"));

    const csvReport = buildFolderCompareReport(rows, tree.stats, {
      format: "csv",
      language: "en",
    });
    assert.ok(csvReport.startsWith("\uFEFF"));
    assert.ok(csvReport.includes("'=SUM(A1).csv"));
  }

  console.log("All folder-compare tests passed.");
}

runTests().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
